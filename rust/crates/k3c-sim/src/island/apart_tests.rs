//! Zwei Monarchen in verschiedenen Stufen (Frage von Ralf, 2026-12-25), nur native Regeln. Hier stehen die gemeinsamen
//! Hilfen; die Fälle liegen nach Thema in den Dateien `apart_*_tests.rs`.

use k3c_data::Data;

use crate::enemies::testutil::build_site;
use crate::island::testutil::{DT, new_island, test_data};
use crate::island::{Island, add_island_player, step_island};
use crate::state::{Event, Player, PlayerCommand, Troop, World};

#[path = "apart_castle_tests.rs"]
mod castle;
#[path = "apart_crown_tests.rs"]
mod crown;
#[path = "apart_fight_tests.rs"]
mod fight;
#[path = "apart_repair_tests.rs"]
mod repair;
#[path = "apart_save_tests.rs"]
mod save;
#[path = "apart_ship_tests.rs"]
mod ship;
#[path = "apart_stress_tests.rs"]
mod stress;
#[path = "apart_switch_tests.rs"]
mod switch;
#[path = "apart_trade_tests.rs"]
mod trade;

const DOWN: &str = "stairsDown";
const UP: &str = "stairsUp";

/// Insel mit zwei Monarchen in Stufe 0, allen Treppen gebaut und stehendem Vormittag (kein Zyklus, keine Welle).
fn apart(seed: &str, depths: &[i64]) -> (Data, Island) {
    let data = test_data();
    let mut isl = new_island(&data, seed, depths);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    for w in &mut isl.stages {
        w.cycle_speed = 0.0;
        for kind in [DOWN, UP] {
            if w.sites.iter().any(|s| s.kind == kind) {
                build_site(w, kind);
            }
        }
    }
    (data, isl)
}

/// Dasselbe mit Monarch 1 in Stufe 1 und Monarch 0 oben.
fn split(seed: &str, depths: &[i64]) -> (Data, Island) {
    let (data, mut isl) = apart(seed, depths);
    take_stairs(&mut isl, &data, 1, DOWN);
    assert_eq!(stages(&isl), (Some(0), Some(1)));
    (data, isl)
}

fn stages(isl: &Island) -> (Option<usize>, Option<usize>) {
    (isl.stage_of(0), isl.stage_of(1))
}

fn king(isl: &Island, index: i64) -> &Player {
    let found = isl.players().into_iter().find(|p| p.index == index);
    found.expect("Monarch")
}

fn king_mut(isl: &mut Island, index: i64) -> &mut Player {
    let mut all = isl.stages.iter_mut().flat_map(|w| w.players.iter_mut());
    all.find(|p| p.index == index).expect("Monarch")
}

fn put(isl: &mut Island, index: i64, x: f64) {
    let p = king_mut(isl, index);
    (p.x, p.vx) = (x, 0.0);
}

fn site_x(w: &World, kind: &str) -> f64 {
    w.sites.iter().find(|s| s.kind == kind).expect("Platz").x
}

/// Stellt den Monarchen an die Treppe `kind` seiner Stufe.
fn to_stairs(isl: &mut Island, index: i64, kind: &str) {
    let stage = isl.stage_of(index).expect("Stufe");
    let x = site_x(&isl.stages[stage], kind);
    put(isl, index, x);
}

/// Ein Takt, in dem die Monarchen `pays` die Aktionstaste halten.
fn tick(isl: &mut Island, data: &Data, pays: &[i64]) {
    let mut cmds = vec![PlayerCommand::default(); 2];
    pays.iter().for_each(|&i| cmds[i as usize].pay = true);
    step_island(isl, &cmds, &data.difficulty, DT);
}

/// Monarch `index` nimmt mit einem neuen Druck die Treppe `kind`.
fn take_stairs(isl: &mut Island, data: &Data, index: i64, kind: &str) {
    let from = isl.stage_of(index);
    tick(isl, data, &[]); // loslassen
    to_stairs(isl, index, kind);
    tick(isl, data, &[index]);
    assert_ne!(isl.stage_of(index), from, "Monarch {index} nimmt {kind}");
    tick(isl, data, &[]);
}

/// Rechnet `seconds` ohne Eingaben und sammelt die Ereignisse je Stufe.
fn run(isl: &mut Island, data: &Data, seconds: f64) -> Vec<Vec<Event>> {
    crate::island::testutil::run_island(isl, data, &[], seconds)
}

fn count(events: &[Event], kind: &str) -> usize {
    events.iter().filter(|e| e["type"] == kind).count()
}

/// Ein Bürger mit Werkzeug an der Burg.
fn builder(w: &mut World) -> i64 {
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "citizen".into(),
        x: w.hub_x,
        hp: 10.0,
        max_hp: 10.0,
        anchor_x: w.hub_x,
        target_x: w.hub_x,
        hammer: true,
        ..Troop::default()
    });
    id
}

/// Setzt alle Stufen auf dieselbe Zeit kurz vor die Phase `phase` (Index in `cycle_phases`); der Zyklus läuft in Echtzeit.
fn before_phase(isl: &mut Island, phase: usize) {
    let night = &crate::world::base::base().expect("Daten").day_night;
    let start = crate::world::cycle::cycle_phases(night).0[phase].start;
    for w in &mut isl.stages {
        (w.time, w.cycle_speed) = (start - 1.5 * DT, 1.0);
        w.cycle = crate::world::cycle::cycle_at(night, w.time);
    }
}
