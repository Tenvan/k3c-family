//! Ein geweckter freiwilliger Endboss (B-1419) und der Rest seiner Stufe: Tagesablauf, Aggressionspool, Miniboss, Frieden
//! und Dev-Aktion. Jeweils mit mindestens zwei Spielern.

use super::side_lair_tests::{DEEP, alive, boss_id_of, count, island, island_of, kill, step, wake};
use crate::enemies::testutil::add_peasant;
use crate::enemies::waves::start_wave;
use crate::island::testutil::{DT, test_data};
use crate::island::{Island, add_island_player};
use crate::state::World;
use crate::state::common::{danger_for, is_dangerous, way_blocked};
use k3c_data::Data;

/// Weckt den Boss der Stufe `stage` und schickt ihren Spieler zurück an die Burg.
fn wake_and_leave(isl: &mut Island, data: &Data, stage: usize) {
    wake(isl, data, stage);
    let hub = isl.stages[stage].hub_x;
    isl.stages[stage].players[0].x = hub;
}

fn run(isl: &mut Island, data: &Data, seconds: f64) {
    for _ in 0..(seconds / DT).ceil() as usize {
        step(isl, data);
    }
}

fn helpers(w: &World) -> usize {
    w.enemies.iter().filter(|e| e.side && !e.boss).count()
}

#[test]
fn wacher_boss_haelt_den_tag_nicht_an() {
    let (mut isl, data) = island("", true);
    wake_and_leave(&mut isl, &data, 0);
    run(&mut isl, &data, 12.0);
    let w = &mut isl.stages[0];
    assert_eq!(w.cycle.phase, "day");
    assert!(
        alive(w, &boss_id_of(w)) == 1 && helpers(w) > 0,
        "Boss wach, Helfer unterwegs"
    );
    assert!(!is_dangerous(w), "keine Welle, keine Gefahr");
    let hub = w.hub_x;
    let ti = add_peasant(w, hub, "");
    assert!(!danger_for(w, ti), "Bauer arbeitet weiter");
    let ei = w.enemies.iter().position(|e| e.side && !e.boss).expect("Helfer");
    w.enemies[ei].x = w.troops[ti].x + 1.0;
    assert!(danger_for(w, ti), "Feindkontakt");
    w.enemies.remove(ei);
    w.enemies.retain(|e| e.boss);
    let lair = w.enemies[0].x;
    assert!(way_blocked(w, ti, lair), "kein Ziel am Bau");
    assert!(!way_blocked(w, ti, 2.0 * hub - lair), "andere Seite");
}

#[test]
fn wacher_boss_friert_den_pool_nicht_ein() {
    let (mut isl, data) = island("", true);
    add_island_player(&mut isl, 1);
    wake(&mut isl, &data, 1);
    // Ein Monarch bleibt in der Nähe, sonst schliefe der Boss wieder ein
    let w = &mut isl.stages[1];
    let lair = super::side_lair_tests::lair_x(w).expect("Bau");
    w.players[0].x = lair + 30.0 * (w.hub_x - lair).signum();
    run(&mut isl, &data, 12.0);
    let before = isl.stages[1].aggression.expect("Pool");
    run(&mut isl, &data, 12.0);
    let after = isl.stages[1].aggression.expect("Pool");
    assert!(helpers(&isl.stages[1]) > 0, "Helfer leben");
    assert!(after > before, "Pool steht: {before} auf {after}");
    // Besiegte Helfer füllen ihn nicht, sonst löste der Boss laufend Wellen aus.
    let w = &mut isl.stages[1];
    w.enemies
        .iter_mut()
        .filter(|e| e.side && !e.boss)
        .for_each(|e| e.hp = 0.0);
    step(&mut isl, &data);
    let w = &mut isl.stages[1];
    assert!(
        w.aggression.expect("Pool") < after + 1.0,
        "Helfer zählen nicht als Kill"
    );
    // Welle 3 bringt den Miniboss neben dem wachen Endboss.
    (w.wave, w.last_wave_at, w.aggression) = (2, -1000.0, Some(100.0));
    let ev = step(&mut isl, &data);
    let mini =
        |e: &crate::state::Event| e["type"] == "bossSpawned" && e["boss"] == "trollKing" && !e.contains_key("side");
    assert!(ev[1].iter().any(mini), "{:?}", ev[1]);
    assert_eq!(alive(&isl.stages[1], &boss_id_of(&isl.stages[1])), 1);
}

#[test]
fn wacher_boss_haelt_den_miniboss_im_wald_nicht_auf() {
    let (mut isl, data) = island("", true);
    wake_and_leave(&mut isl, &data, 0);
    let mut r = isl.stage_ref(0, &data.difficulty);
    let w = &mut isl.stages[0];
    w.wave = 4;
    start_wave(w, Some(&mut r));
    assert_eq!(alive(w, "goblinLeader"), 1, "Miniboss mit Welle 5");
    assert_eq!(alive(w, &boss_id_of(w)), 1);
    assert!(w.enemies.iter().all(|e| e.side == (e.kind != "goblinLeader")));
    isl.put_stage_ref(r);
}

/// Die Test-Insel in einer Welt mit Fest.
fn festive_island(data: &Data) -> Island {
    let mut isl = island_of(data, "", true);
    isl.world.features.festival = Some("lanterns".into());
    isl.enable_festival(data);
    isl
}

/// Sieg unten, während oben ein freiwilliger Boss wach ist (`parked`: nach einem Burgfall noch nicht zurück am Bau).
fn peace_with_awake_boss(parked: bool) {
    let data = test_data();
    let mut isl = festive_island(&data);
    wake_and_leave(&mut isl, &data, 0);
    run(&mut isl, &data, 12.0);
    let id = boss_id_of(&isl.stages[0]);
    if parked {
        let w = &mut isl.stages[0];
        let i = w.enemies.iter().position(|e| e.kind == id).expect("wach");
        isl.endboss[0].parked = Some(w.enemies.remove(i));
    }
    let coins = isl.stages[0].coins.len();
    wake(&mut isl, &data, DEEP);
    kill(&mut isl, &data, DEEP);
    assert!(isl.endboss_defeated);
    let ev = step(&mut isl, &data);
    let w = &isl.stages[0];
    assert!(w.peace && alive(w, &id) == 0, "Boss oben ist weg");
    assert!(isl.endboss.is_empty(), "Kampf vorbei");
    assert_eq!(count(&ev[0], "bossDefeated"), 0, "kein Sieg");
    assert!(isl.beaten_lairs.is_empty() && w.coins.len() <= coins, "keine Belohnung");
    run(&mut isl, &data, 180.0);
    assert!(isl.stages[0].enemies.is_empty(), "auch die Helfer sind geflohen");
    wake(&mut isl, &data, 0);
    assert!(isl.stages[0].enemies.is_empty(), "der Bau bleibt still");
}

#[test]
fn frieden_beendet_den_kampf_oben() {
    peace_with_awake_boss(false);
}

#[test]
fn frieden_beendet_auch_den_geparkten_kampf() {
    peace_with_awake_boss(true);
}

#[test]
fn im_takt_des_friedens_besiegt_zaehlt_als_sieg() {
    let data = test_data();
    let mut isl = festive_island(&data);
    wake(&mut isl, &data, 0);
    wake(&mut isl, &data, DEEP);
    kill(&mut isl, &data, DEEP);
    let ev = kill(&mut isl, &data, 0);
    assert_eq!(count(&ev[0], "bossDefeated"), 1);
    assert_eq!(isl.beaten_lairs, [0]);
    assert!(isl.endboss.is_empty());
}

#[test]
fn dev_phase_trifft_den_boss_der_eigenen_stufe() {
    let (mut isl, data) = island("", true);
    wake(&mut isl, &data, 0);
    wake(&mut isl, &data, DEEP);
    let deep = isl.stages[DEEP].players[0].index;
    assert_eq!(crate::dev::combat::dev_boss_phase(&mut isl, Some(deep)), Some(2));
    let phase = |isl: &Island, home: usize| isl.endboss.iter().find(|f| f.home == home).map(|f| f.phase);
    assert_eq!((phase(&isl, 0), phase(&isl, DEEP)), (Some(0), Some(1)));
    assert_eq!(
        crate::dev::combat::dev_boss_phase(&mut isl, None),
        Some(2),
        "ohne Spieler der erste Kampf"
    );
    assert_eq!((phase(&isl, 0), phase(&isl, DEEP)), (Some(1), Some(1)));
}
