//! B-1425 (docs/rules/kampf.md §§ 5, 6; gegner.md § 4): Wer flieht, läuft zum stehenden Portal; am Bau eines Endbosses
//! (Heimat der Beschworenen) ist nichts geraubt. Ohne Portal fällt die Beute. Zwei Monarchen je Welt.

use std::sync::Arc;

use super::{send_enemies_home, step_enemies};
use crate::boss::data::mini_boss;
use crate::boss::{boss_ability_with, place_boss};
use crate::crown::testutil::{crown_world, fell};
use crate::crown::{CROWN_ENEMY, CROWN_GROUND};
use crate::enemies::testutil::{count_events, spawn};
use crate::portal::{destroy_portal, sync_portals};
use crate::state::shared::ItemDrop;
use crate::state::{World, WorldValues};

const DT: f64 = 1.0 / 30.0;

/// Zwei Monarchen bei Hub + 30 und + 34, Portal bei Hub + 90, Bau bei Hub + 175 (rechts vom Portal).
fn lair_world(native: bool) -> (World, Arc<WorldValues>, f64) {
    let (mut w, v) = crown_world();
    let mut v = (*v).clone();
    v.native_rules = native;
    let v = Arc::new(v);
    w.vals = Some(v.clone());
    let lair = w.hub_x + 175.0;
    (w, v, lair)
}

/// Ein Goblin, den ein Boss am Bau beschworen hat (Heimat = Bau); der Boss ist danach weg.
fn summoned_goblin(w: &mut World, v: &WorldValues, lair: f64) -> usize {
    let b = mini_boss(&v.bosses, 0).expect("Miniboss");
    let boss = place_boss(w, v, b, lair, None);
    w.enemies[boss].aoe_in = 0.0;
    boss_ability_with(w, v, boss, None);
    w.enemies.remove(boss);
    w.enemies.truncate(1);
    assert_eq!((w.enemies[0].x, w.enemies[0].home_x), (lair, lair));
    0
}

fn run_enemies(w: &mut World, seconds: f64) {
    for _ in 0..(seconds / DT).round() as i64 {
        step_enemies(w, None, DT);
        w.time += DT;
    }
}

fn crown_at(w: &mut World, x: f64) {
    fell(w, 0);
    w.players[0].crown.as_mut().expect("Krone").x = x;
}

#[test]
fn beschworener_dieb_raubt_die_krone_erst_am_portal() {
    let (mut w, v, lair) = lair_world(true);
    summoned_goblin(&mut w, &v, lair);
    crown_at(&mut w, lair);
    run_enemies(&mut w, 3.0);
    assert_eq!(count_events(&w, "gameOver"), 0, "am Bau schon geraubt");
    let e = &w.enemies[0];
    assert!(e.crown.is_some() && e.x < lair, "Dieb läuft nicht zum Portal: {}", e.x);
    assert_eq!(e.home_x, w.portals[0]);
    run_enemies(&mut w, 120.0);
    assert_eq!(count_events(&w, "gameOver"), 1, "am Portal nicht geraubt");
    assert!(w.enemies.is_empty());
}

#[test]
fn ohne_portal_faellt_die_krone_am_ort_des_diebs() {
    let (mut w, v, lair) = lair_world(true);
    let ei = summoned_goblin(&mut w, &v, lair);
    crown_at(&mut w, lair);
    run_enemies(&mut w, DT);
    w.portals.clear();
    run_enemies(&mut w, 3.0);
    assert_eq!(count_events(&w, "gameOver"), 0);
    let c = w.players[0].crown.as_ref().expect("Krone");
    assert!(c.state == CROWN_GROUND && w.enemies[ei].crown.is_none() && !w.enemies[ei].fleeing);
    assert!((c.x - lair).abs() < 1.0, "Krone bei {}", c.x);
}

#[test]
fn zerstoertes_zielportal_der_dieb_laeuft_zum_naechsten() {
    let (mut w, v, lair) = lair_world(true);
    w.portals = vec![w.hub_x - 90.0, w.hub_x + 90.0];
    sync_portals(&mut w);
    summoned_goblin(&mut w, &v, lair);
    crown_at(&mut w, lair);
    run_enemies(&mut w, 1.0);
    assert_eq!(w.enemies[0].home_x, w.portals[1]);
    destroy_portal(&mut w, &v, None, 1);
    run_enemies(&mut w, 1.0);
    assert_eq!(w.enemies[0].home_x, w.portals[0]);
    assert!(w.players[0].crown.as_ref().is_some_and(|c| c.state == CROWN_ENEMY));
}

#[test]
fn gold_und_ausruestung_gehen_zum_portal() {
    let (mut w, v, lair) = lair_world(true);
    let gold = summoned_goblin(&mut w, &v, lair);
    w.enemies[gold].traits = vec!["stealsGold".into()];
    w.enemies[gold].carried_gold = 3;
    w.enemies[gold].fleeing = true;
    let gear = spawn(&mut w, "goblin", lair);
    w.enemies[gear].carried = Some(ItemDrop::default());
    w.enemies[gear].fleeing = true;
    run_enemies(&mut w, 3.0);
    assert_eq!(w.enemies.len(), 2, "Beute am Bau verschwunden");
    assert!(w.enemies.iter().all(|e| e.home_x == w.portals[0] && e.x < lair));
}

/// Auch die Beschworenen des freiwilligen Endbosses (`side`, B-1419), die zu keiner Welle gehören.
#[test]
fn beschworene_ohne_beute_fliehen_morgens_zum_portal() {
    for side in [false, true] {
        let (mut w, v, lair) = lair_world(true);
        let ei = summoned_goblin(&mut w, &v, lair);
        w.enemies[ei].side = side;
        send_enemies_home(&mut w);
        run_enemies(&mut w, 3.0);
        assert_eq!(w.enemies.len(), 1, "am Bau verschwunden (side {side})");
        let e = &w.enemies[0];
        assert!(
            e.fleeing && e.home_x == w.portals[0],
            "kein Weg zum Portal (side {side})"
        );
        run_enemies(&mut w, 120.0);
        assert!(w.enemies.is_empty(), "im Portal nicht verschwunden (side {side})");
    }
}

#[test]
fn wellen_gegner_behalten_ihr_eigenes_portal() {
    let (mut w, _, _) = lair_world(true);
    w.portals = vec![w.hub_x - 90.0, w.hub_x + 90.0];
    sync_portals(&mut w);
    let (own, other) = (w.portals[0], w.portals[1]);
    let ei = spawn(&mut w, "goblin", own);
    w.enemies[ei].x = other - 10.0;
    crown_at(&mut w, other - 10.0);
    run_enemies(&mut w, 1.0);
    let e = &w.enemies[ei];
    assert!(e.crown.is_some() && e.home_x == own, "Ziel {} statt {own}", e.home_x);
    assert!(e.x < other - 10.0, "läuft zum fremden Portal: {}", e.x);
}

/// Vier Beschworene am Bau tragen beide Kronen, Gold und Ausrüstung und fliehen damit.
fn four_carriers(w: &mut World, v: &WorldValues, lair: f64) {
    summoned_goblin(w, v, lair);
    for i in 1..4 {
        let ei = spawn(w, "goblin", lair - 5.0 * i as f64);
        w.enemies[ei].home_x = lair;
    }
    for pi in 0..2 {
        fell(w, pi);
        w.players[pi].crown.as_mut().expect("Krone").x = w.enemies[pi].x;
    }
    w.enemies[2].carried_gold = 3;
    w.enemies[3].carried = Some(ItemDrop::default());
    for ei in [2, 3] {
        w.enemies[ei].fleeing = true;
    }
    run_enemies(w, 1.0);
    assert!(w.enemies[0].crown.is_some() && w.enemies[1].crown.is_some());
}

/// Alle Beute liegt dort, wo ihre Träger standen; keiner flieht mehr, nichts ist geraubt.
fn all_dropped(w: &World, at: &[f64]) {
    assert_eq!(count_events(w, "gameOver"), 0);
    for (pi, x) in at.iter().enumerate().take(2) {
        let c = w.players[pi].crown.as_ref().expect("Krone");
        assert!(c.state == CROWN_GROUND && c.carrier == 0, "Krone {pi}: {c:?}");
        assert!((c.x - x).abs() < 0.5, "Krone {pi} bei {} statt {x}", c.x);
    }
    let gold = w.coins.iter().filter(|c| (c.x - at[2]).abs() < 4.0).count();
    assert_eq!((gold, w.coins.len()), (3, 3), "Münzen");
    assert!(w.drops.len() == 1 && (w.drops[0].x - at[3]).abs() < 0.5, "Ausrüstung");
    for e in &w.enemies {
        assert!(!e.fleeing && e.crown.is_none() && e.carried.is_none() && e.carried_gold == 0);
    }
}

#[test]
fn letztes_portal_zerstoert_alle_beute_faellt() {
    let (mut w, v, lair) = lair_world(true);
    sync_portals(&mut w);
    four_carriers(&mut w, &v, lair);
    let at: Vec<f64> = w.enemies.iter().map(|e| e.x).collect();
    destroy_portal(&mut w, &v, None, 0);
    all_dropped(&w, &at);
    run_enemies(&mut w, DT);
    assert_eq!((w.enemies.len(), count_events(&w, "gameOver")), (4, 0));
}

/// Fehlt das Portal auf anderem Weg (ohne `destroy_portal`), fällt die Beute im nächsten Takt.
#[test]
fn ohne_portal_faellt_auch_gold_und_ausruestung() {
    let (mut w, v, lair) = lair_world(true);
    four_carriers(&mut w, &v, lair);
    w.portals.clear();
    let at: Vec<f64> = w.enemies.iter().map(|e| e.x).collect();
    run_enemies(&mut w, DT);
    all_dropped(&w, &at);
}

#[test]
fn alte_regeln_bleiben() {
    let (mut w, v, lair) = lair_world(false);
    summoned_goblin(&mut w, &v, lair);
    crown_at(&mut w, lair);
    run_enemies(&mut w, 3.0);
    assert_eq!(count_events(&w, "gameOver"), 1);
}
