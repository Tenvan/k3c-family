//! B-1391: die hub.json der nativen Regeln (`with_storages`) und der unveränderte Hub ohne sie.

use super::*;
use crate::island::create_island_in;
use crate::island::house_move::settle;
use crate::island::house_testutil::{build, plots};
use crate::island::testutil::*;
use crate::state::{World, WorldValues};

/// Dem Lager machen nur Heilplatz und Rüstkammer Platz; alle Zahlziele halten ihren Abstand (Treppen 8, sonst 4), und am
/// Rand des Hubs sind dieselben Stellen belegt wie in data/hub.json: Der Generator setzt Mauern und Türme wie bisher.
#[test]
fn heilplatz_und_ruestkammer_machen_platz() {
    let data = test_data();
    let rules = test_rules(&data);
    let new = with_storages(&data.hub, &rules);
    let list = |h: &HubData| -> Vec<(String, f64)> {
        let mut v: Vec<_> = h
            .sites
            .iter()
            .chain(&h.island_sites)
            .map(|s| (s.kind.clone(), s.offset_units))
            .collect();
        v.sort_by(|a, b| a.1.total_cmp(&b.1));
        v
    };
    let (old, new) = (list(&data.hub), list(&new));
    let moved: Vec<_> = new
        .iter()
        .filter(|s| !old.contains(s))
        .map(|(k, x)| (k.as_str(), *x))
        .collect();
    assert_eq!(
        moved,
        [
            ("storage", -40.0),
            ("healer", -24.0),
            ("armory", 32.0),
            ("storage", 40.0)
        ]
    );
    for pair in new.windows(2) {
        let need = if pair.iter().any(|s| s.0.starts_with("stairs")) {
            8.0
        } else {
            4.0
        };
        assert!(pair[1].1 - pair[0].1 >= need, "{pair:?}");
    }
    let edge = |v: &[(String, f64)]| v.iter().map(|s| s.1).filter(|x| x.abs() > 36.0).collect::<Vec<_>>();
    assert_eq!(edge(&old), edge(&new));
}

/// AC-04: Ohne native Regeln bleibt es bei dem einen Lager aus data/hub.json, auch wenn Mauern stehen.
#[test]
fn ohne_native_regeln_bleibt_ein_lager_bei_24() {
    let data = test_data();
    let mut world = standard_world(&data);
    let mut v: WorldValues = (*crate::state::links::values_of(&world).expect("Werte")).clone();
    v.native_rules = false;
    world.values = Some(std::sync::Arc::new(v));
    let mut isl = create_island_in(&data, &world, "lager", &[0, 1], 1.0, Default::default()).expect("Insel");
    let w = &mut isl.stages[1];
    let wall = *plots(w, "wall", -1.0).last().expect("Mauern");
    build(w, wall);
    settle(w);
    let all: Vec<f64> = w
        .sites
        .iter()
        .filter(|s| s.kind == KIND)
        .map(|s| s.x - w.hub_x)
        .collect();
    assert_eq!(all, [-24.0]);
    let offset = |w: &World, kind: &str| {
        w.sites
            .iter()
            .find(|s| s.kind == kind && !s.ruin)
            .map(|s| s.x - w.hub_x)
    };
    assert_eq!(
        (offset(w, "healer"), offset(&isl.stages[0], "armory")),
        (Some(-40.0), Some(40.0))
    );
}
