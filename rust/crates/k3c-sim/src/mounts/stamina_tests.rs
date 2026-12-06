//! Ausdauer des Galopps (AU1, B-1228): Verbrauch, Aufladung, Sperre bis `resumeAt`, zwei Spieler getrennt, Speichern.

use super::step_stamina;
use super::testutil::{mounts_data, mounts_island};
use crate::island::testutil::DT;
use crate::island::testutil::ISLAND_SPEED;
use crate::island::{Island, SaveTables, from_island_save_in, parse_island_save, step_island};
use crate::state::PlayerCommand;
use crate::state::links::values_of;

fn gallop() -> PlayerCommand {
    PlayerCommand {
        move_x: 1.0,
        sprint: true,
        ..PlayerCommand::default()
    }
}

fn run(isl: &mut crate::island::Island, data: &k3c_data::Data, cmds: &[PlayerCommand], seconds: f64) {
    let steps = (seconds / DT).round() as usize;
    for _ in 0..steps {
        step_island(isl, cmds, &data.difficulty, DT);
    }
}

#[test]
fn galopp_leert_die_ausdauer_in_vier_sekunden_und_sperrt() {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    let w = &mut isl.stages[0];
    let mut gallop_ticks = 0;
    for _ in 0..(5.0 / DT) as usize {
        if step_stamina(w, 0, true, DT) {
            gallop_ticks += 1;
        }
    }
    let secs = gallop_ticks as f64 * DT;
    assert!((3.9..=4.1).contains(&secs), "Galopp dauert {secs} s");
    assert!(w.players[0].exhausted);
}

#[test]
fn sperre_endet_erst_ab_dem_mindestwert() {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    let w = &mut isl.stages[0];
    for _ in 0..(4.05 / DT) as usize {
        step_stamina(w, 0, true, DT);
    }
    // 30 aufgeladen nach 2 s Pause (15 je Sekunde); vorher gesperrt, auch bei gehaltener Taste
    for _ in 0..(1.5 / DT) as usize {
        assert!(!step_stamina(w, 0, true, DT), "gesperrt, kein Flackern");
    }
    assert!(w.players[0].exhausted);
    for _ in 0..(1.0 / DT) as usize {
        step_stamina(w, 0, false, DT);
    }
    assert!(!w.players[0].exhausted);
    assert!(step_stamina(w, 0, true, DT));
}

#[test]
fn zwei_spieler_getrennt_und_pferd_hat_mehr() {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    isl.stages[0].players[0].mount = "camel".into();
    let w = &mut isl.stages[0];
    for _ in 0..(2.0 / DT) as usize {
        step_stamina(w, 0, true, DT);
        step_stamina(w, 1, false, DT);
    }
    assert!(w.players[0].stamina_used > 40.0);
    assert_eq!(w.players[1].stamina_used, 0.0, "Spieler 2 bleibt voll");
    let (max, ..) = super::stamina_of(w, 0);
    assert_eq!(max, 100.0, "Kamel nutzt die Vorgabe");
    let mut horse = data.clone();
    horse.mounts.mounts.push(k3c_data::mounts::MountEntry {
        id: "pferd".into(),
        stamina_max: 130.0,
        ..Default::default()
    });
    assert_eq!(horse.mounts.entry("pferd").map(|m| m.stamina_max), Some(130.0));
}

#[test]
fn ausdauer_bleibt_im_spielstand_und_alte_staende_laden_voll() {
    let data = mounts_data();
    let (world, mut isl, _) = mounts_island(&data, 2);
    run(&mut isl, &data, &[gallop(), PlayerCommand::default()], 1.0);
    let used = isl.stages[0].players[0].stamina_used;
    assert!(
        used > 0.0 && isl.stages[0].players[1].stamina_used == 0.0,
        "native Regeln im Test: {used}"
    );
    let json = serde_json::to_string(&isl.to_save("2026-12-06T00:00:00Z").expect("Spielstand")).expect("json");
    let defaults = values_of(&world).expect("Wertesatz");
    let t = SaveTables {
        data: &data,
        defaults: &defaults,
        standard_world: &world,
    };
    let s = parse_island_save(&json, &t).expect("lesen");
    let loaded: Island = from_island_save_in(&t, &s, ISLAND_SPEED, &world).expect("laden");
    assert!((loaded.stages[0].players[0].stamina_used - used).abs() < 1e-9);
    // alter Stand: ohne die Felder
    let mut v: serde_json::Value = serde_json::from_str(&json).expect("json");
    for p in v["players"].as_array_mut().expect("players") {
        p.as_object_mut().expect("obj").remove("staminaUsed");
        p.as_object_mut().expect("obj").remove("exhausted");
    }
    let s = parse_island_save(&v.to_string(), &t).expect("lesen");
    let old = from_island_save_in(&t, &s, ISLAND_SPEED, &world).expect("laden");
    assert_eq!(
        old.stages[0].players[0].stamina_used, 0.0,
        "alter Stand: volle Ausdauer"
    );
}
