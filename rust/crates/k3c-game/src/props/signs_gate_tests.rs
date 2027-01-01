//! Das Schild am Gatter: überall ein passendes Bild, der Preis aus den Daten, je König sein eigener Stand.

use super::*;
use crate::props::testutil::{StubSheets, camera};
use k3c_sim::state::Player;
use k3c_sim::state::mount_view::MountGate;

fn world(mounts: &[&str]) -> World {
    let mut w = World {
        mount_gate: Some(MountGate {
            x: 40.0,
            range: 2.5,
            price: 80,
            mount: "hellhound".into(),
            sprite: "hellhound".into(),
            ..MountGate::default()
        }),
        players: mounts
            .iter()
            .map(|m| Player {
                mount: (*m).into(),
                ..Player::default()
            })
            .collect(),
        ..World::default()
    };
    w.biome.id = "ironhold".into();
    w
}

fn drawn(w: &World, viewer: usize, reading: Option<i64>) -> Vec<(&'static str, &'static str)> {
    let mut p = Planner::new(Some(StubSheets::rc()));
    (p.viewer, p.reading) = (Some(viewer), reading);
    p.gate_sign(w, &camera(38.0));
    p.body.iter().map(|i| (i.look.asset, i.look.anim)).collect()
}

const IRON: &str = "objekte/gatterschild-eisen";

#[test]
fn jeder_koenig_sieht_seinen_stand() {
    let w = world(&["", "hellhound"]);
    assert_eq!(
        drawn(&w, 0, None),
        [(IRON, "idle"), (IRON, "muenze"), (IRON, "8"), (IRON, "0")]
    );
    assert_eq!(drawn(&w, 1, Some(GATE)), [(IRON, "offen"), (IRON, "hufeisen")]);
}

#[test]
fn ohne_gatter_kein_schild() {
    let mut w = world(&[""]);
    w.mount_gate = None;
    assert!(gate_sign_of(&w).is_none() && drawn(&w, 0, None).is_empty());
}

#[test]
fn der_preis_steht_mittig_und_ohne_ueberlappung() {
    for price in [5, 40, 80] {
        let m = price_marks(price);
        assert_eq!(m.len(), 1 + price.to_string().len());
        let (left, right) = (m[0].1 - COIN, m[m.len() - 1].1 + DIGIT / 2.0);
        assert!((left + right).abs() < 1e-9, "{price}: {left} {right}");
        assert!(right < 0.8, "{price} ragt über das Brett");
        assert!(m.windows(2).all(|p| p[1].1 - p[0].1 >= DIGIT - 1e-9), "{price}");
    }
}

/// B-1579: Wer sein Tier zurücktauschen kann, sieht das Hufeisen, der andere König weiter den Preis.
#[test]
fn nach_dem_tausch_steht_das_hufeisen() {
    let mut w = world(&["", ""]);
    w.players[1].index = 1;
    if let Some(g) = &mut w.mount_gate {
        g.left.insert(0, "hellhound".into());
    }
    assert_eq!(drawn(&w, 0, None), [(IRON, "idle"), (IRON, "hufeisen")]);
    assert_eq!(drawn(&w, 1, None).len(), 4, "Brett, Münze und zwei Ziffern");
}
