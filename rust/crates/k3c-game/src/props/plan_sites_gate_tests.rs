//! Tests zum Reittier-Gatter (RU62.9, B-1000): Gatter mit Tier, leer wenn alle Monarchen das Tier haben.

use k3c_sim::state::mount_view::MountGate;
use k3c_sim::state::{Player, World};

use super::plan::{Planner, Shape};
use super::plan_sites_gate::gate_open;
use super::testutil::{StubSheets, camera};

fn gate() -> MountGate {
    MountGate {
        x: 20.0,
        range: 2.0,
        price: 30,
        mount: "camel".to_string(),
        sprite: "camel".to_string(),
        ..MountGate::default()
    }
}

fn player(mount: &str) -> Player {
    Player {
        mount: mount.to_string(),
        ..Default::default()
    }
}

fn world(mounts: &[&str]) -> World {
    World {
        mount_gate: Some(gate()),
        players: mounts.iter().map(|m| player(m)).collect(),
        ..Default::default()
    }
}

fn plan(w: &World) -> Planner {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.mount_gate(w, &camera(20.0));
    p.hang_boards();
    p
}

#[test]
fn ohne_gatter_im_zustand_wird_nichts_gezeichnet() {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.mount_gate(&World::default(), &camera(20.0));
    assert!(p.body.is_empty() && p.top.is_empty());
}

#[test]
fn fehlt_einem_monarchen_das_tier_steht_es_am_gatter() {
    for mounts in [vec![""], vec!["camel", ""], vec!["sengokuHorse", "camel"]] {
        let p = plan(&world(&mounts));
        assert_eq!(p.body.len(), 2, "Gatter und Tier bei {mounts:?}");
        assert!(p.top.is_empty(), "den Preis nennt das Schild (B-1433)");
    }
}

#[test]
fn haben_alle_das_tier_bleibt_das_gatter_leer() {
    let p = plan(&world(&["camel", "camel"]));
    assert_eq!(p.body.len(), 1, "nur das Gatter");
    assert!(!gate_open(&world(&["camel"]), "camel"));
}

#[test]
fn ausserhalb_des_bilds_wird_nichts_gezeichnet() {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.mount_gate(&world(&[""]), &camera(200.0));
    assert!(p.body.is_empty());
}

/// B-1325/AC-02: Das Gatter zeichnet das Reittier der Welt als Bild (Sheet des Reittiers).
#[test]
fn das_gatter_zeichnet_das_reittier_der_welt() {
    let p = plan(&world(&[""]));
    let sprites: Vec<&str> = p
        .body
        .iter()
        .filter(|it| it.shape == Shape::Sprite)
        .map(|it| it.look.asset)
        .collect();
    assert_eq!(sprites, ["objekte/gatter", "reittiere/kamel"]);
    assert_eq!(p.body.len(), 2);
}

/// B-1579: Wer getauscht hat, sieht sein altes Tier, der andere König weiter das der Welt.
#[test]
fn das_alte_tier_steht_im_gatter() {
    let mut w = world(&["camel", "camel"]);
    if let Some(g) = &mut w.mount_gate {
        g.left.insert(0, String::new());
    }
    w.players[1].index = 1;
    let seen = |viewer: usize| {
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.viewer = Some(viewer);
        p.mount_gate(&w, &camera(20.0));
        p.body.iter().map(|i| i.look.asset).collect::<Vec<_>>()
    };
    assert_eq!(seen(0)[1..], ["reittiere/pferd"]);
    assert_eq!(seen(1).len(), 1, "der zweite hat das Tier von anderswo: leer");
}
