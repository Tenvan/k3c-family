//! Endboss in jeder Ebene (B-1419, 🧑 2026-12-24, nur native Regeln): Jede Stufe hat einen Bau mit dem Endboss ihrer
//! Tiefe; nur der Sieg in der tiefsten Stufe zählt für die Insel. Jeweils mit zwei Spielern.

use std::sync::Arc;

use k3c_data::Data;

use crate::island::SaveTables;
use crate::island::testutil::*;
use crate::island::{Island, add_island_player, create_island_in, from_island_save_in};
use crate::state::links::values_of;
use crate::state::{Event, World};

pub(super) const DEEP: usize = 3;

/// Insel mit den Tiefen 0 bis 3, Spieler 0 in der ersten, Spieler 1 in der tiefsten Stufe.
pub(super) fn island(fields: &str, native: bool) -> (Island, Data) {
    let data = test_data();
    let isl = island_of(&data, fields, native);
    (isl, data)
}

pub(super) fn island_of(data: &Data, fields: &str, native: bool) -> Island {
    let mut world = parse_test_world(&format!(r#","depths":[0,1,2,3]{fields}"#)).expect("Welt");
    if !native {
        let mut v = (*values_of(&world).expect("Werte")).clone();
        v.native_rules = false;
        world.values = Some(Arc::new(v));
    }
    let def = world.islands[0].clone();
    let mut isl =
        create_island_in(data, &world, "lair", &def.depths, 1.0, def.create_options(&data.biomes)).expect("Insel");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, DEEP);
    isl
}

pub(super) fn lair_x(w: &World) -> Option<f64> {
    w.level.entities.iter().find(|e| e.kind == "lair").map(|e| e.x)
}

pub(super) fn boss_id_of(w: &World) -> String {
    w.lair_boss.as_ref().map(|b| b.id.clone()).unwrap_or_default()
}

pub(super) fn step(isl: &mut Island, data: &Data) -> Vec<Vec<Event>> {
    for w in &mut isl.stages {
        for p in &mut w.players {
            (p.crown, p.gold, p.last_stand_for) = (None, 1000, 1.0);
        }
    }
    crate::island::step_island(isl, &[], &data.difficulty, DT);
    isl.stages.iter().map(|w| w.events.clone()).collect()
}

pub(super) fn alive(w: &World, id: &str) -> usize {
    w.enemies.iter().filter(|e| e.kind == id).count()
}

pub(super) fn count(events: &[Event], kind: &str) -> usize {
    events.iter().filter(|e| e["type"] == kind).count()
}

/// Stellt den Spieler der Stufe `stage` an den Bau und tickt einmal.
pub(super) fn wake(isl: &mut Island, data: &Data, stage: usize) -> Vec<Vec<Event>> {
    let x = lair_x(&isl.stages[stage]).expect("Bau");
    isl.stages[stage].players[0].x = x;
    step(isl, data)
}

pub(super) fn kill(isl: &mut Island, data: &Data, stage: usize) -> Vec<Vec<Event>> {
    let id = boss_id_of(&isl.stages[stage]);
    for e in isl.stages[stage].enemies.iter_mut().filter(|e| e.kind == id) {
        e.hp = 0.0;
    }
    step(isl, data)
}

#[test]
fn jede_ebene_hat_den_endboss_ihrer_tiefe() {
    let (isl, data) = island("", true);
    for (i, w) in isl.stages.iter().enumerate() {
        let want = crate::island::endboss::end_boss(&data.bosses, i as i64).map(|b| b.id.clone());
        assert!(lair_x(w).is_some(), "Stufe {i} ohne Bau");
        assert_eq!(Some(boss_id_of(w)), want, "Stufe {i}");
    }
}

#[test]
fn ohne_native_regeln_nur_die_tiefste_ebene() {
    let (isl, _) = island("", false);
    for (i, w) in isl.stages.iter().enumerate() {
        assert_eq!(lair_x(w).is_some(), i == DEEP, "Stufe {i}");
        assert_eq!(w.lair_boss.is_some(), i == DEEP, "Stufe {i}");
    }
}

#[test]
fn sieg_oben_ist_freiwillig_und_bleibt() {
    let (mut isl, data) = island("", true);
    isl.stock = Default::default();
    let ev = wake(&mut isl, &data, 0);
    assert!(ev[0].iter().any(|e| e["type"] == "bossSpawned" && e["side"] == true));
    let id = boss_id_of(&isl.stages[0]);
    assert_eq!(alive(&isl.stages[0], &id), 1);
    let (pool, coins) = (isl.skill_pool, isl.stages[0].coins.len());
    let ev = kill(&mut isl, &data, 0);
    assert_eq!(count(&ev[0], "bossDefeated"), 1);
    assert!(ev[0].iter().any(|e| e["type"] == "bossDefeated" && e["side"] == true));
    assert!(
        isl.stages[0].coins.len() > coins && isl.stock.wood > 0,
        "Gold und Material"
    );
    assert!(!isl.endboss_defeated, "Insel-Bedingung");
    assert!(isl.defeated_bosses.is_empty(), "{:?}", isl.defeated_bosses);
    assert_eq!(isl.skill_pool, pool, "keine Skill-Punkte");
    let save = isl.to_save("2026-12-24T00:00:00Z").expect("Stand");
    let defaults = values_of(&isl.world).expect("Werte");
    let t = SaveTables {
        data: &data,
        defaults: &defaults,
        standard_world: &isl.world,
    };
    let mut loaded = from_island_save_in(&t, &save, 1.0, &isl.world).expect("Laden");
    assert!(!loaded.endboss_defeated);
    let ev = wake(&mut loaded, &data, 0);
    assert_eq!(count(&ev[0], "bossSpawned"), 0, "nach dem Laden besiegt");
    let ev = wake(&mut isl, &data, 0);
    assert_eq!(count(&ev[0], "bossSpawned"), 0, "besiegt");
}

#[test]
fn gleicher_boss_oben_und_unten_zaehlt_getrennt() {
    let (mut isl, data) = island(r#","endBoss":"forestChieftain""#, true);
    assert_eq!(boss_id_of(&isl.stages[0]), boss_id_of(&isl.stages[DEEP]));
    wake(&mut isl, &data, 0);
    kill(&mut isl, &data, 0);
    assert!(!isl.endboss_defeated);
    let ev = wake(&mut isl, &data, DEEP);
    assert_eq!(count(&ev[DEEP], "bossSpawned"), 1, "unten noch da");
    kill(&mut isl, &data, DEEP);
    assert!(isl.endboss_defeated);
    assert_eq!(isl.defeated_bosses, ["forestChieftain"]);
}

#[test]
fn zwei_endbosse_sind_gleichzeitig_wach() {
    let (mut isl, data) = island("", true);
    wake(&mut isl, &data, 0);
    wake(&mut isl, &data, DEEP);
    for stage in [0, DEEP] {
        let w = &isl.stages[stage];
        let e = w.enemies.iter().find(|e| e.kind == boss_id_of(w)).expect("wach");
        assert_eq!(e.phase, 1, "Stufe {stage}: Phase gespiegelt");
    }
    // Burgfall oben: Der freiwillige Boss oben schläft ein, der unten bleibt.
    isl.stages[0].castle.hp = 0.0;
    step(&mut isl, &data);
    step(&mut isl, &data);
    for (stage, want) in [(0, 0), (DEEP, 1)] {
        let id = boss_id_of(&isl.stages[stage]);
        assert_eq!(alive(&isl.stages[stage], &id), want, "Stufe {stage}");
    }
    wake(&mut isl, &data, 0);
    kill(&mut isl, &data, 0);
    assert_eq!(alive(&isl.stages[DEEP], &boss_id_of(&isl.stages[DEEP])), 1);
    kill(&mut isl, &data, DEEP);
    assert!(isl.endboss_defeated);
}

#[test]
fn auf_der_friedlichen_insel_bleibt_der_freiwillige_bau_still() {
    let (mut isl, data) = island("", true);
    let v = crate::world::vals(&isl.stages[0]);
    let mut r = isl.stage_ref(0, &data.difficulty);
    let w = &mut isl.stages[0];
    w.players[0].x = lair_x(w).expect("Bau");
    w.peace = true; // wie `step` auf der friedlichen Insel
    crate::boss::endboss::step_endboss(w, &v, Some(&mut r), DT);
    assert!(w.enemies.is_empty(), "kein Angriff im Frieden");
    assert!(
        !crate::boss::endboss::at_lair(w, Some(&r), &w.players[0]),
        "kein Hinweis"
    );
    isl.put_stage_ref(r);
}
