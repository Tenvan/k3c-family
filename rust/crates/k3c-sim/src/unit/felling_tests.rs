//! B-1255: Nach dem Markieren kommt ein Handwerker und fällt den Baum, auch wenn er den Gürtel erst in der Werkstatt
//! holen muss. Jeder Test läuft mit 2 Spielern.

use super::hammer::place_product;
use crate::enemies::testutil::*;
use crate::state::{ResourceNode, World};

/// Ein markierter Baum bei `hub_x + dx`; liefert seine Id.
fn marked_tree(w: &mut World, dx: f64) -> i64 {
    w.nodes.clear();
    let id = w.new_id();
    let x = w.hub_x + dx;
    w.nodes.push(ResourceNode {
        id,
        kind: "tree".into(),
        x,
        marked: true,
        ..ResourceNode::default()
    });
    id
}

fn felled(id: i64) -> impl Fn(&World) -> bool {
    move |w: &World| w.nodes.iter().find(|n| n.id == id).is_none_or(|n| n.gone)
}

/// Ein Handwerker (Bürger mit Gürtel) fällt den markierten Baum.
#[test]
fn handwerker_faellt_markierten_baum() {
    let mut w = quiet_world();
    w.cycle_speed = 1e-6;
    let _players = [add_player(&mut w), add_player(&mut w)];
    let tree = marked_tree(&mut w, 12.0);
    let hub = w.hub_x;
    let ti = add_peasant(&mut w, hub, "");
    w.troops[ti].hammer = true;
    assert!(
        run_until(&mut w, 120.0, &felled(tree)) >= 0.0,
        "Handwerker fällt den Baum nicht"
    );
}

/// Ein Bürger ohne Gürtel holt ihn in der Werkstatt und fällt danach den Baum.
#[test]
fn buerger_holt_guertel_und_faellt_baum() {
    let mut w = quiet_world();
    w.cycle_speed = 1e-6;
    let players = [add_player(&mut w), add_player(&mut w)];
    let shop = build_site(&mut w, "workshop");
    let cost = w
        .vals
        .as_ref()
        .map(|v| place_product(v, &w.sites[shop]).cost)
        .unwrap_or_default();
    w.stock = k3c_data::hub::Stock {
        wood: cost.wood,
        stone: cost.stone,
        copper: cost.copper,
        iron: cost.iron,
        crystal: cost.crystal,
    };
    let sx = w.sites[shop].x;
    let paid = |w: &World| w.sites[shop].bow_paid_gold >= cost.gold || w.sites[shop].craft_done > 0.0;
    assert!(pay_at(&mut w, &players, sx, 10.0, &paid), "Gürtel nicht bezahlt");
    let tree = marked_tree(&mut w, 12.0);
    let ti = add_peasant(&mut w, sx + 6.0, "");
    assert!(!w.troops[ti].hammer);
    assert!(
        run_until(&mut w, 400.0, &felled(tree)) >= 0.0,
        "kein Handwerker fällt den Baum"
    );
    assert!(w.troops[ti].hammer, "der Bürger trägt den Gürtel");
}

/// Der ganze Weg: Spieler zahlen am Baum die Markier-Münzen, ein Handwerker kommt und fällt ihn.
#[test]
fn bezahlter_baum_wird_gefaellt() {
    let mut w = day_world();
    w.cycle_speed = 1e-6;
    let players = [add_player(&mut w), add_player(&mut w)];
    // B-1455: in einem großen Waldstück nehmen nur die Randbäume eine Münze
    let free = |n: &crate::state::ResourceNode| n.kind == "tree" && crate::state::node_mark::node_markable(&w, n);
    let tree = w.nodes.iter().position(free).expect("markierbarer Baum");
    let (id, tx) = (w.nodes[tree].id, w.nodes[tree].x);
    let marked = |w: &World| w.nodes.iter().find(|n| n.id == id).is_some_and(|n| n.marked);
    assert!(pay_at(&mut w, &players, tx, 30.0, &marked), "Baum wird nicht markiert");
    let hub = w.hub_x;
    let ti = add_peasant(&mut w, hub, "");
    w.troops[ti].hammer = true;
    assert!(
        run_until(&mut w, 240.0, &felled(id)) >= 0.0,
        "markierter Baum wird nicht gefällt"
    );
}
