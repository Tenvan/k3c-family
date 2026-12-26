//! B-1391: Lager je Seite über Speichern und Laden, der Hub mit nativen Regeln (`with_storages`) und der unveränderte Hub
//! ohne sie.

use super::storage_place_tests::*;
use super::*;
use crate::island::create_island_in;
use crate::island::testutil::*;
use crate::state::{Job, WorldValues};

/// B-1391/AC-02: Speichern und Laden, auch zwischen Mauerbau und Umzug und während jemand am Lager baut: Der Ort folgt aus
/// den Mauern, Stufe, HP und Zahlstand bleiben je Seite.
#[test]
fn speichern_und_laden_mitten_im_umzug() {
    let data = test_data();
    let mut isl = island();
    let w = &mut isl.stages[1];
    let mut ids = Vec::new();
    for (side, level, hp) in [(-1.0, 2, 111.0), (1.0, 4, 222.0)] {
        let (ws, si) = (walls(w, side), storage_on(w, side).expect("Lager"));
        build(w, si);
        (w.sites[si].level, w.sites[si].hp, w.sites[si].max_hp) = (level, hp, 700.0);
        build(w, ws[0]);
        ids.push((si, ws));
    }
    settle(w);
    let (si, ws) = (ids[1].0, ids[1].1.clone());
    let (x, id, before) = (w.sites[si].x, w.sites[si].id, at(w, 1.0));
    let repair = Job {
        r#type: "repair".into(),
        site_id: id,
        ..Job::default()
    };
    worker(w, x, repair);
    build(w, *ws.last().expect("Mauern"));
    settle(w);
    assert_eq!(at(w, 1.0), before, "Umzug wartet");
    let loaded = load_island(&data, &save_json(&isl, "2026-01-01T00:00:00Z"));
    let (a, b) = (&isl.stages[1], &loaded.stages[1]);
    assert_eq!(at(b, -1.0), at(a, -1.0), "links unverändert");
    assert!(at(b, 1.0) > before + 20.0, "rechts am neuen Ort");
    for (side, level, hp) in [(-1.0, 2, 111.0), (1.0, 4, 222.0)] {
        let s = &b.sites[storage_on(b, side).expect("Lager")];
        assert_eq!((s.state.as_str(), s.level, s.hp), ("built", level, hp), "Seite {side}");
    }
    let again = load_island(&data, &save_json(&loaded, "2026-01-01T00:00:00Z"));
    assert_eq!(at(&again.stages[1], 1.0), at(b, 1.0));
}

/// Ein Stand aus der Zeit mit einem Lager bei −24 behält es links; rechts steht der leere Bauplatz, der Heilplatz bleibt
/// gebaut.
#[test]
fn alter_stand_mit_einem_lager_behaelt_es_links() {
    let data = test_data();
    let mut isl = island();
    let w = &mut isl.stages[0];
    let healer = w.sites.iter().position(|s| s.kind == "healer").expect("Heilplatz");
    build(w, healer);
    w.sites[healer].x = w.hub_x - 40.0;
    let left = storage_on(w, -1.0).expect("Lager");
    build(w, left);
    w.sites[left].x = w.hub_x - 24.0;
    let right = storage_on(w, 1.0).expect("Lager");
    w.sites.remove(right);
    let loaded = load_island(&data, &save_json(&isl, "2026-01-01T00:00:00Z"));
    let w = &loaded.stages[0];
    let state = |side| w.sites[storage_on(w, side).expect("Lager")].state.as_str();
    assert_eq!((state(-1.0), state(1.0)), ("built", "unpaid"));
    assert_eq!(
        (at(w, -1.0) * 100.0).round(),
        4785.0,
        "hinter der innersten Mauer statt bei 24"
    );
    let healer = w.sites.iter().find(|s| s.kind == "healer").expect("Heilplatz");
    assert_eq!(
        (healer.state.as_str(), ((healer.x - w.hub_x) * 100.0).round()),
        ("built", -2420.0),
        "der Heilplatz tauscht den Platz"
    );
}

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

/// AC-04: Ohne native Regeln bleibt es bei dem einen Lager aus data/hub.json, auch wenn Mauern stehen; Preis und Hub-Stufe
/// sind mit und ohne gleich.
#[test]
fn ohne_native_regeln_bleibt_ein_lager_bei_24() {
    let data = test_data();
    let mut world = standard_world(&data);
    let mut v: WorldValues = (*crate::state::links::values_of(&world).expect("Werte")).clone();
    v.native_rules = false;
    world.values = Some(std::sync::Arc::new(v));
    let mut isl = create_island_in(&data, &world, "lager", &[0, 1], 1.0, Default::default()).expect("Insel");
    let w = &mut isl.stages[1];
    let wall = *walls(w, -1.0).last().expect("Mauern");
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
    let cm = |x: Option<f64>| x.map(|x| (x * 100.0).round());
    let native = island();
    let top = &native.stages[0];
    assert_eq!(
        (cm(offset(top, "healer")), cm(offset(top, "armory"))),
        (Some(-2420.0), Some(4070.0)),
        "machen dem Lager Platz"
    );
    for side in SIDES {
        let w = &native.stages[1];
        let s = &w.sites[storage_on(w, side).expect("Lager")];
        assert_eq!(crate::hub::level::site_hub_level(w, s), 2, "Hub-Stufe bleibt");
    }
}
