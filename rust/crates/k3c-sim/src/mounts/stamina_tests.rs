//! Ausdauer des Galopps (AU1, B-1228): Verbrauch, Aufladung, Sperre bis `resumeAt`, zwei Spieler getrennt, Speichern.

use super::step_stamina;
use super::testutil::{mounts_data, mounts_island};
use crate::island::testutil::DT;
use crate::island::testutil::{ISLAND_SPEED, new_island, test_data};
use crate::island::{Island, SaveTables, add_island_player, from_island_save_in, parse_island_save, step_island};
use crate::state::links::values_of;
use crate::state::{PlayerCommand, World};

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

/// So viele Sekunden hält der volle Galopp von Monarch `pi`; danach ist er gesperrt.
fn full_gallop(w: &mut World, pi: usize) -> f64 {
    let mut ticks = 0;
    while step_stamina(w, pi, true, DT) {
        ticks += 1;
        assert!(ticks < 10_000, "der Galopp endet nie");
    }
    assert!(w.players[pi].exhausted);
    f64::from(ticks) * DT
}

/// B-1388/AC-01: Voller Galopp hält 12 s, dreimal so lange wie vorher (4 s); das Sengoku-Pferd behält seine 30 % Vorsprung.
#[test]
fn voller_galopp_haelt_zwoelf_sekunden_und_sperrt() {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    let w = &mut isl.stages[0];
    w.players[1].mount = "sengokuHorse".into();
    for (pi, want) in [(0, 24.0), (1, 31.2)] {
        let secs = full_gallop(w, pi);
        assert!(
            (secs - want).abs() < 0.1,
            "Monarch {pi}: Galopp dauert {secs} s statt {want}"
        );
    }
}

/// B-1388: Auch eine Welt ohne eigenes Reittier (Standard, Britannien) nimmt die Ausdauer aus mounts.json, in jeder Stufe.
#[test]
fn ausdauer_aus_daten_auch_ohne_welt_reittier() {
    let mut data = test_data();
    let mut isl = new_island(&data, "ausdauer", &[0, 1]);
    add_island_player(&mut isl, 0);
    assert!(isl.stages.iter().all(|w| w.mounts_cfg.is_none()), "ohne Welt-Reittier");
    let secs = full_gallop(&mut isl.stages[0], 0);
    assert!((secs - 24.0).abs() < 0.1, "Galopp dauert {secs} s");
    data.mounts.stamina.max = 50.0;
    let isl = new_island(&data, "ausdauer", &[0, 1]);
    assert!(isl.stages.iter().all(|w| w.stamina == data.mounts.stamina));
}

#[test]
fn sperre_endet_erst_ab_dem_mindestwert() {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    let w = &mut isl.stages[0];
    full_gallop(w, 0);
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
    assert_eq!(max, 600.0, "Kamel nutzt die Vorgabe");
    w.players[0].mount = "sengokuHorse".into();
    assert_eq!(super::stamina_of(w, 0).0, 780.0, "das Sengoku-Pferd hat mehr");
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

/// B-1515: Im Stand auf Gras erholt sich das Pferd dreimal so schnell wie im Trab und wie unter Tage.
#[test]
fn grasendes_pferd_erholt_sich_dreimal_so_schnell() {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    let w = &mut isl.stages[0];
    let mut recovered = |depth: i64, vx: f64| {
        w.biome.depth = depth;
        (w.players[0].vx, w.players[0].stamina_used) = (vx, 100.0);
        step_stamina(w, 0, false, 1.0);
        100.0 - w.players[0].stamina_used
    };
    let (grazing, trotting, below) = (recovered(0, 0.0), recovered(0, 3.0), recovered(1, 0.0));
    assert!((grazing - 3.0 * trotting).abs() < 1e-9 && (below - trotting).abs() < 1e-9);
}
