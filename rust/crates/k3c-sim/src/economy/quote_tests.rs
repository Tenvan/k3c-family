//! B-1472 AC-02: `hidden_quote` nennt den Preis an Baum, Stein und Gast der Taverne, für beide Spieler.

use super::quote::{Quote, QuoteKind, hidden_quote};
use crate::enemies::testutil::{add_player, build_site, quiet_world};
use crate::state::{ResourceNode, World};
use crate::unit::hammer::spawn_vagrant_with;
use crate::world::values_room::values;

/// Leere Welt ohne Bauplätze mit zwei Monarchen an x = 100 und x = 200.
fn two() -> World {
    let mut w = quiet_world();
    assert!(values(&w).native_rules);
    for x in [100.0, 200.0] {
        let pi = add_player(&mut w);
        w.players[pi].x = x;
    }
    w.troops.clear();
    w.nodes.clear();
    w
}

fn quotes(w: &World) -> [Option<Quote>; 2] {
    let v = values(w);
    [0, 1].map(|pi| hidden_quote(w, &v, None, &w.players[pi]))
}

#[test]
fn baum_und_stein_zeigen_ihren_preis() {
    let mut w = two();
    w.sites.clear();
    w.hub_site = None;
    let v = values(&w);
    for (kind, x) in [("tree", 100.5), ("rock", 200.5)] {
        let id = w.new_id();
        w.nodes.push(ResourceNode {
            id,
            kind: kind.into(),
            x,
            ..ResourceNode::default()
        });
    }
    for (q, (kind, x)) in quotes(&w).into_iter().zip([("tree", 100.5), ("rock", 200.5)]) {
        let price = crate::world::vein::gather_of(&v, kind).expect("Ressource").mark_cost;
        let want = Quote {
            x,
            price,
            paid: 0,
            what: QuoteKind::Gather,
        };
        assert!(price > 0);
        assert_eq!(q, Some(want), "{kind}");
    }
}

#[test]
fn der_gast_der_taverne_zeigt_seinen_preis() {
    let mut w = two();
    let v = values(&w);
    let tavern = build_site(&mut w, "tavern");
    let at = w.sites[tavern].x;
    w.sites.retain(|s| s.kind == "tavern");
    w.hub_site = None;
    let ti = spawn_vagrant_with(&mut w, &v, at, at + 0.5);
    w.troops[ti].paid_gold = 1;
    w.players.iter_mut().for_each(|p| p.x = at);
    let want = Quote {
        x: at + 0.5,
        price: v.buildings["tavern"].vagrants.cost,
        paid: 1,
        what: QuoteKind::Gather,
    };
    assert!(want.price > 0);
    assert_eq!(quotes(&w), [Some(want.clone()), Some(want)]);
}
