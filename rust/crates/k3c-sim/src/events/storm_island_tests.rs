//! Nachweise zu Überfall, Sandsturm und Nebel (B-991/AC-02, AC-03, B-992/AC-03): Lohn, keine Portale, Überlagerung mit
//! dem Vollmond, gleicher Seed.

use std::sync::Arc;

use super::moon::night_events_end;
use super::storm::{queue_raid, update};
use super::storm_tests::with_event;
use super::testutil::moon_island;
use super::values::night;
use crate::island::Island;
use crate::island::testutil::{island_state, run_island};
use crate::state::{CycleInfo, Player, World};
use crate::world::state_mirror::mirror_state;

const REWARD: i64 = 9;

/// Setzt je Stufe Abstand und Lohn der genannten Events, wie eine Welt über `welt-events` (Basis: aus, Lohn 0).
fn enable(w: &mut World, ids: &[&str], every: i64) {
    let mut v = (*crate::state::links::values(w)).clone();
    for ev in v.events.iter_mut().filter(|e| ids.contains(&e.id.as_str())) {
        ev.every_nights = every;
        if ev.id == "raid" {
            ev.reward_gold = REWARD;
        }
    }
    w.vals = Some(Arc::new(v));
}

/// Münzen, die der Tagesanbruch nach der Nacht `n` in der Stufe streut.
fn dawn_coins(w: &mut World, n: i64) -> usize {
    w.cycle = CycleInfo {
        phase: "dawn".into(),
        day: n + 1,
        ..Default::default()
    };
    let before = w.coins.len();
    night_events_end(w);
    w.coins.len() - before
}

/// Eine bespielte Stufe mit Überfall in Nacht 5.
fn raid_stage() -> World {
    let mut w = with_event("raid", 5);
    enable(&mut w, &["raid"], 0);
    w.players.push(Player::default());
    w
}

#[test]
fn ueberfall_lohn_nur_bei_gehaltener_burg_in_bespielter_stufe() {
    assert_eq!(dawn_coins(&mut raid_stage(), 5), REWARD as usize);
    assert_eq!(dawn_coins(&mut raid_stage(), 6), 0, "keine Überfall-Nacht");
    let mut gefallen = raid_stage();
    gefallen.castle_fell_night = 5;
    assert_eq!(dawn_coins(&mut gefallen, 5), 0, "Burg gefallen");
    let mut leer = raid_stage();
    leer.players.clear();
    assert_eq!(dawn_coins(&mut leer, 5), 0, "unbespielt");
}

#[test]
fn ohne_portale_kein_ueberfall_und_kein_lohn() {
    let mut w = raid_stage();
    w.portals.clear();
    queue_raid(&mut w, 10, 1.0, 1.0);
    assert!(w.spawn_queue.is_empty());
    assert_eq!(dawn_coins(&mut w, 5), 0);
}

#[test]
fn sandsturm_nebel_und_ueberfall_gelten_in_derselben_nacht() {
    let mut w = with_event("sandstorm", 5);
    let nights = &mut w.island_events.as_mut().expect("Insel").nights;
    nights.insert("fog".into(), 5);
    nights.insert("raid".into(), 5);
    update(&mut w);
    queue_raid(&mut w, 4, 1.0, 1.0);
    mirror_state(&mut w, 0, None);
    assert_eq!((w.weather_speed, w.weather_range, w.weather_range_def), (0.7, 0.7, 0.6));
    assert_eq!(w.spawn_queue.len(), 2);
    assert_eq!(w.night_events.len(), 3);
}

/// Insel kurz vor Nacht 7 (Vollmond) mit den Welt-Events `ids` in derselben Nacht, zehn Sekunden getickt.
fn night_seven(ids: &[&str]) -> Island {
    let (data, mut isl) = moon_island(7);
    for w in &mut isl.stages {
        enable(w, ids, 7);
    }
    run_island(&mut isl, &data, &[], 2.0);
    isl
}

#[test]
fn ueberfall_ueberlagert_den_vollmond() {
    let mut isl = night_seven(&["raid"]);
    let w = &isl.stages[0];
    assert_eq!(w.cycle.phase, "night");
    let seen: Vec<&str> = w.night_events.iter().map(|e| e.id.as_str()).collect();
    assert_eq!(seen, ["fullMoon", "raid"]);
    let alpha = w.spawn_queue.iter().any(|s| s.kind == "alphaWolf") || w.enemies.iter().any(|e| e.kind == "alphaWolf");
    assert!(alpha, "Alpha-Wolf des Vollmonds");
    let fast = w.spawn_queue.iter().filter(|s| s.speed_factor == 1.3).count();
    assert!(fast > 0, "schnelle Gruppe des Überfalls wartet noch");
    let full = night(w, "fullMoon").expect("fullMoon").reward_gold;
    let stage = &mut isl.stages[0];
    stage.castle_fell_night = 0;
    assert_eq!(dawn_coins(stage, 7), (full + REWARD) as usize, "beide Löhne");
}

#[test]
fn gleicher_seed_gleicher_ablauf_mit_allen_welt_events() {
    let all = ["raid", "sandstorm", "fog"];
    let (a, b) = (night_seven(&all), night_seven(&all));
    assert_eq!(a.stages[0].night_events.len(), 4, "Vollmond und drei Welt-Events");
    assert!(!a.stages[0].spawn_queue.is_empty() || !a.stages[0].enemies.is_empty());
    assert_eq!(island_state(&a), island_state(&b));
    for (x, y) in a.stages.iter().zip(&b.stages) {
        assert_eq!(x.spawn_queue, y.spawn_queue);
    }
}
