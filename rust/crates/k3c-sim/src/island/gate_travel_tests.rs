//! B-1545: Reisen über die Inselkarte: Preis nach Entfernung, Ebenen nur mit Treppe, zwei Spieler unabhängig.

use super::super::testutil::*;
use super::super::{Island, add_island_player, step_island};
use super::*;
use crate::state::{PlayerCommand, Troop, World};

fn stairs_down(w: &mut World) {
    for s in w.sites.iter_mut().filter(|s| s.kind == "stairsDown") {
        s.state = "built".into();
    }
}

fn island() -> Island {
    let data = test_data();
    let mut isl = new_island(&data, "reise", &[0, 1]);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    for w in &mut isl.stages {
        w.unfounded = false;
        w.cycle_speed = 0.0;
        w.enemies.clear();
        w.troops.clear();
        w.gates = vec![w.hub_x - 80.0, w.hub_x + 80.0];
    }
    isl
}

fn step(isl: &mut Island) {
    let cmds = vec![PlayerCommand::default(); 2];
    step_island(isl, &cmds, &test_data().difficulty, DT);
}

/// Stellt Spieler 0 mit `gold` Münzen ans Portal der Stadt oben.
fn at_town(isl: &mut Island, gold: i64) -> f64 {
    let w = &mut isl.stages[0];
    let town = w.hub_x + values(w).economy.combat.gate_offset_units;
    let p = &mut w.players[0];
    (p.x, p.gold) = (town, gold);
    town
}

fn prices(map: &GateMap, depth: i64) -> Vec<i64> {
    map.stops.iter().filter(|s| s.depth == depth).map(|s| s.price).collect()
}

#[test]
fn preise_nach_entfernung_und_ebenen_nur_mit_treppe() {
    let mut isl = island();
    at_town(&mut isl, 50);
    let map = gate_map(&isl, 0).expect("am Portal");
    assert_eq!(map.stops.len(), 3, "ohne Treppe nur die eigene Ebene");
    assert_eq!(prices(&map, 0), [2, 0, 10], "vom Stadtportal ist der Westen näher");

    stairs_down(&mut isl.stages[0]);
    let map = gate_map(&isl, 0).expect("am Portal");
    assert_eq!(map.stops.len(), 6);
    let mut all: Vec<i64> = map.stops.iter().filter(|s| !s.here).map(|s| s.price).collect();
    all.sort_unstable();
    assert_eq!(all, [2, 4, 6, 8, 10]);
    assert!(prices(&map, 1).iter().all(|p| *p > 4), "eine Ebene tiefer ist weiter");
}

#[test]
fn reise_kostet_und_der_mitspieler_bleibt() {
    let mut isl = island();
    stairs_down(&mut isl.stages[0]);
    at_town(&mut isl, 12);
    let other = isl.stages[0].players[1].x;
    let map = gate_map(&isl, 0).expect("am Portal");
    let far = map.stops.iter().max_by_key(|s| s.price).expect("Ziel").clone();
    assert_eq!((far.depth, far.price), (1, 10));
    request_travel(&mut isl, 0, far.depth, far.x).expect("bezahlbar");
    step(&mut isl);
    assert_eq!((isl.stage_of(0), isl.stage_of(1)), (Some(1), Some(0)));
    let p = isl.stages[1].players.iter().find(|p| p.index == 0).expect("Spieler");
    assert!((p.x - far.x).abs() < 1.0);
    assert_eq!(p.gold, 2);
    assert!((isl.stages[0].players[0].x - other).abs() < 0.01);
}

#[test]
fn ohne_muenzen_oder_portal_keine_reise() {
    let mut isl = island();
    at_town(&mut isl, 1);
    let map = gate_map(&isl, 0).expect("am Portal");
    let near = map.stops.iter().find(|s| s.price == 2).expect("Ziel").clone();
    assert!(request_travel(&mut isl, 0, near.depth, near.x).is_err());
    isl.stages[0].players[0].x += 30.0;
    assert_eq!(gate_map(&isl, 0), None);
}

#[test]
fn gefolge_springt_mit_auf_die_andere_seite() {
    let mut isl = island();
    let town = at_town(&mut isl, 20);
    let w = &mut isl.stages[0];
    let lord = w.players[0].id;
    (w.players[0].banner, w.players[0].banner_out) = (1, true);
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "archer".into(),
        x: town,
        group: lord,
        hp: 10.0,
        max_hp: 10.0,
        anchor_x: town,
        target_x: town,
        ..Troop::default()
    });
    let x = w.hub_x + 80.0;
    request_travel(&mut isl, 0, 0, x).expect("bezahlbar");
    step(&mut isl);
    step(&mut isl);
    let t = isl.stages[0].troops.iter().find(|t| t.id == id).expect("Schütze");
    assert_eq!(t.group, lord);
    assert!((t.x - x).abs() < 3.0);
}
