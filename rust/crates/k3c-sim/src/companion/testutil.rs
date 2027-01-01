//! Hilfen der Begleiter-Tests: eine native Insel mit zwei Ebenen, gegründet, ruhig (kein Camp, kein Tier, kein Portal).
use k3c_data::companion::CompanionData;

use super::{CompanionCommand, find, join, set_command};
use crate::island::switch_testutil::{TestGame, gate_island, set_native};
use crate::island::testutil::DT;
use crate::island::{Island, WorldDef, step_island};
use crate::state::{Event, PlayerCommand, World};

/// Insel mit `n` Monarchen in Ebene 0, je 60 Units rechts und links der Burg.
pub fn game(n: usize) -> (TestGame, WorldDef, Island) {
    let data = TestGame::plain();
    let world = data.world();
    let mut isl = gate_island(&data, &world, n);
    set_native(&mut isl, true);
    isl.endboss_defeated = false;
    for w in &mut isl.stages {
        crate::island::founding::found(w);
        w.cycle_speed = 0.01;
        (w.enemies, w.nodes, w.camps, w.troops) = Default::default();
        (w.coins, w.pickups, w.drops, w.portals) = Default::default();
        (w.gold_pile, w.wood_pile, w.mount_gate) = (0, 0, None);
        let hub = w.hub_x;
        for p in &mut w.players {
            (p.x, p.gold) = (hub + if p.index == 0 { -60.0 } else { 60.0 }, 50);
        }
    }
    (data, world, isl)
}

/// Dieselbe Insel mit Spieler 3 als Begleiter von Monarch 0, ohne Rest-Schutz und Wartezeit.
pub fn with_companion(n: usize) -> (TestGame, WorldDef, Island) {
    let (data, world, mut isl) = game(n);
    assert_eq!(join(&mut isl, 2), Ok(0));
    let c = &mut isl.stages[0].companions.list[0];
    (c.safe_for, c.pay_cooldown) = (0.0, 0.0);
    (data, world, isl)
}

pub fn cfg(isl: &Island) -> CompanionData {
    (**isl.stages[0].companions.cfg.as_ref().expect("Werte")).clone()
}

/// Rechnet `seconds` mit der Eingabe `cmd` für Spieler 3 und sammelt die Ereignisse aller Ebenen.
pub fn run(isl: &mut Island, data: &TestGame, cmd: &CompanionCommand, seconds: f64) -> Vec<Event> {
    run_with(isl, data, &[], cmd, seconds)
}

pub fn run_with(
    isl: &mut Island,
    data: &TestGame,
    players: &[PlayerCommand],
    cmd: &CompanionCommand,
    seconds: f64,
) -> Vec<Event> {
    let mut out = Vec::new();
    for _ in 0..(seconds / DT).round() as usize {
        set_command(isl, 2, cmd);
        step_island(isl, players, &data.difficulty, DT);
        out.extend(isl.stages.iter().flat_map(|w| w.events.iter().cloned()));
    }
    out
}

/// Ein Takt.
pub fn once(isl: &mut Island, data: &TestGame, cmd: &CompanionCommand) -> Vec<Event> {
    run(isl, data, cmd, DT)
}

/// (Ebene, Monarch, x) von Spieler 3.
pub fn place(isl: &Island) -> (usize, i64, f64) {
    let (si, c) = find(isl, 2).expect("Begleiter");
    (si, c.lord, c.x)
}

pub fn lord_x(isl: &Island, index: i64) -> f64 {
    isl.players().iter().find(|p| p.index == index).expect("Monarch").x
}

pub fn named<'a>(events: &'a [Event], typ: &str) -> Vec<&'a Event> {
    let is = |e: &&Event| e.get("type").and_then(|t| t.as_str()) == Some(typ);
    events.iter().filter(is).collect()
}

pub fn go(move_x: f64) -> CompanionCommand {
    CompanionCommand {
        move_x,
        ..CompanionCommand::default()
    }
}

/// Der Begleiter allein: ein Takt seines Schritts in Ebene 0, ohne den Rest der Welt.
pub fn alone(w: &mut World, cmd: &CompanionCommand, seconds: f64) -> Vec<Event> {
    let v = crate::world::vals(w);
    w.events.clear();
    for _ in 0..(seconds / DT).round() as usize {
        w.time += DT;
        w.companions.list[0].cmd = cmd.clone();
        super::step(w, &v, None, DT);
    }
    std::mem::take(&mut w.events)
}
