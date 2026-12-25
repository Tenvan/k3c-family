//! Deckung (NW10.4): Kämpfer laufen aus angekündigten Flächenschlägen hinaus und kehren zurück.

use std::sync::Arc;

use super::spot_testutil::*;
use crate::enemies::testutil::{DT, build_site, spawn};
use crate::state::{Windup, World};
use crate::world::lava::off_lava;

const WALL: f64 = 20.0;
/// So lange läuft die Warnung (`windupSeconds`).
const WARN: f64 = 0.7;

fn with_folk(w: &mut World) {
    let mut v = (*vals(w)).clone();
    v.folk = crate::world::values_room::default_values().folk.clone();
    w.vals = Some(Arc::new(v));
}

/// Hof mit `n` Kriegern am rechten Tor, alle auf ihrem Platz.
fn gate(n: usize) -> (World, Vec<i64>) {
    let mut w = yard("groups", WALL);
    with_folk(&mut w);
    let ids = crowd(&mut w, "warrior", n, 1.0);
    run(&mut w, 15.0);
    (w, ids)
}

/// Ein ferner Gegner kündigt eine Fläche an: Mitte `x`, Radius `r`.
fn strike(w: &mut World, x: f64, r: f64) {
    let far = w.hub_x + 100.0;
    let ei = spawn(w, "goblin", far);
    let e = &mut w.enemies[ei];
    (e.speed, e.damage) = (0.0, 0.0);
    e.windup = Some(Windup {
        x,
        r,
        left: WARN,
        ..Windup::default()
    });
}

/// Rechnet bis zum Schlag und danach ohne Gegner weiter; liefert die Orte kurz vor dem Schlag.
fn until_hit(w: &mut World, ids: &[i64]) -> Vec<f64> {
    for _ in 0..(WARN / DT).round() as usize - 1 {
        run(w, DT);
        for x in xs(w, ids) {
            assert!(x <= w.hub_x + WALL, "vor der Mauer: {x:.1}");
            assert!(off_lava(w, x), "in der Lava: {x:.1}");
        }
    }
    let at = xs(w, ids);
    w.enemies.clear();
    at
}

#[test]
fn am_rand_weichen_sie_aus_und_stehen_danach_wie_vorher() {
    let (mut w, ids) = gate(4);
    let before = xs(&w, &ids);
    let (wall, r) = (w.hub_x + WALL, 5.0);
    strike(&mut w, wall + 3.0, r); // reicht bis 2 Units hinter die Mauer
    assert!(before.iter().any(|x| *x > wall + 3.0 - r), "jemand steht darin");
    let at = until_hit(&mut w, &ids);
    assert!(at.iter().all(|x| *x < wall + 3.0 - r), "alle draußen: {at:.1?}");
    run(&mut w, 4.0);
    assert_eq!(xs(&w, &ids), before);
}

/// Lange Warnung: Alle erreichen ihren Ausweichplatz. Weder untereinander noch mit den Stehengebliebenen stehen sie aufeinander.
#[test]
fn in_einer_langen_reihe_findet_jeder_einen_freien_platz() {
    for (x, r) in [(3.0, 5.0), (-1.5, 2.0), (-4.0, 1.5), (-3.0, 3.0)] {
        let (mut w, ids) = gate(9);
        let (before, wall) = (xs(&w, &ids), w.hub_x + WALL);
        strike(&mut w, wall + x, r);
        w.enemies
            .iter_mut()
            .filter_map(|e| e.windup.as_mut())
            .for_each(|s| s.left = 9.0);
        run(&mut w, 5.0);
        let at = xs(&w, &ids);
        assert!(at.iter().all(|t| (t - wall - x).abs() >= r && *t <= wall), "{at:.1?}");
        let moved = before.iter().zip(&at).filter(|(a, b)| a != b).count();
        let hit = before.iter().filter(|t| (*t - wall - x).abs() < r + 0.5).count();
        assert_eq!(moved, hit, "nur die Betroffenen laufen");
        apart(at.clone(), MIN);
        run(&mut w, 1.0);
        assert_eq!(xs(&w, &ids), at, "keiner zittert");
        w.enemies.clear();
        run(&mut w, 6.0);
        assert_eq!(xs(&w, &ids), before);
    }
}

/// Wer von der Burg kommt, wartet vor der Fläche, liegt ihr Rand in Lava, vor der Lava.
#[test]
fn wer_unterwegs_ist_wartet_vor_der_flaeche() {
    for (hot, hold) in [(false, -6.5), (true, -8.0)] {
        let (mut w, ids) = gate(1);
        let (wall, hub) = (w.hub_x + WALL, w.hub_x);
        if hot {
            lava(&mut w, wall - 8.0, wall - 6.0);
        }
        w.troops.iter_mut().for_each(|t| t.x = hub);
        strike(&mut w, wall - 1.0, 5.0);
        w.enemies
            .iter_mut()
            .filter_map(|e| e.windup.as_mut())
            .for_each(|s| s.left = 20.0);
        run(&mut w, 10.0);
        let at = xs(&w, &ids)[0] - wall;
        assert!((at - hold).abs() < 0.4, "hält bei {at:.2}, nicht {hold}");
    }
}

#[test]
fn niemand_flieht_vor_die_mauer() {
    let (mut w, ids) = gate(3);
    let wall = w.hub_x + WALL;
    strike(&mut w, wall - 1.5, 2.0); // der nähere Rand läge vor der Mauer
    let at = until_hit(&mut w, &ids);
    assert!(at.iter().all(|x| *x < wall - 3.5), "nach innen: {at:.1?}");
}

#[test]
fn an_der_lava_nehmen_sie_die_andere_seite_oder_bleiben() {
    let (mut w, ids) = gate(1);
    let wall = w.hub_x + WALL;
    lava(&mut w, wall - 7.0, wall - 4.0);
    let place = xs(&w, &ids)[0];
    strike(&mut w, place - 0.9, 0.9 + 1.5); // beide Ränder verboten: innen Lava, außen die Mauer
    assert_eq!(until_hit(&mut w, &ids), [place], "bleibt stehen");
    let (mut w, ids) = gate(1);
    lava(&mut w, wall - 7.0, wall - 4.0);
    w.troops
        .iter_mut()
        .for_each(|t| (t.x, t.spot.x) = (wall - 2.5, wall - 2.5));
    strike(&mut w, wall - 2.7, 1.5); // der nähere Rand liegt in der Lava
    let at = until_hit(&mut w, &ids);
    assert!(at[0] > wall - 1.2, "zur Mauer hin: {at:.1?}");
}

#[test]
fn zwei_flaechen_zaehlen_zusammen() {
    let (mut w, ids) = gate(2);
    let wall = w.hub_x + WALL;
    strike(&mut w, wall - 0.5, 1.5); // allein läge der Rand bei −2,5
    strike(&mut w, wall - 2.5, 0.5); // die zweite reicht bis −3,5
    let at = until_hit(&mut w, &ids);
    assert!(at.iter().all(|x| *x < wall - 3.0), "aus beiden heraus: {at:.1?}");
}

#[test]
fn ohne_native_regeln_bleiben_sie_stehen() {
    let (mut w, ids) = gate(2);
    legacy(&mut w);
    run(&mut w, 5.0);
    let before = xs(&w, &ids);
    let x = w.hub_x + WALL;
    strike(&mut w, x, 3.0);
    assert_eq!(until_hit(&mut w, &ids), before);
}

/// Zwei Monarchen in zwei Ebenen: Der Schlag oben bewegt unten niemanden, obwohl die Orte gleich sind.
#[test]
fn jede_ebene_achtet_nur_auf_ihre_gegner() {
    use crate::island::testutil::{new_island, test_data};
    use crate::island::{add_island_player, step_island};
    let data = test_data();
    let mut isl = new_island(&data, "deckung", &[0, 1]);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 1);
    let ids: Vec<Vec<i64>> = (0..2)
        .map(|i| {
            let w = &mut isl.stages[i];
            w.cycle_speed = 0.0;
            w.troops.clear();
            w.enemies.clear();
            w.portals.clear();
            build_site(w, "wall");
            [-1.0, 1.0].iter().flat_map(|s| crowd(w, "warrior", 2, *s)).collect()
        })
        .collect();
    let go = |isl: &mut crate::island::Island, seconds: f64| {
        for _ in 0..(seconds / DT).round() as usize {
            step_island(isl, &[], &data.difficulty, DT);
        }
    };
    go(&mut isl, 90.0);
    let at = |isl: &crate::island::Island, i: usize| xs(&isl.stages[i], &ids[i]);
    let before = [at(&isl, 0), at(&isl, 1)];
    let (up, down) = (before[0][0], before[1][0]);
    strike(&mut isl.stages[0], up, 1.0);
    go(&mut isl, 0.5);
    assert_ne!(at(&isl, 0), before[0], "oben weicht jemand aus");
    assert_eq!(at(&isl, 1), before[1], "unten bleibt jeder stehen");
    isl.stages[0].enemies.clear();
    go(&mut isl, 5.0);
    assert_eq!(at(&isl, 0), before[0]);
    strike(&mut isl.stages[1], down, 1.0);
    go(&mut isl, 0.5);
    assert_eq!(at(&isl, 0), before[0]);
    assert_ne!(at(&isl, 1), before[1]);
}
