//! B-1418 AC-02: Sphinx, Sonnentempel, Trommelturm und Zauberturm gegen Wellen, je mit zwei Königen.

use super::special::*;
use super::special_tests::{at, court, press, run, set_values};
use crate::combat::testutil::{troop, vals};
use crate::enemies::testutil::{DT, count_events, spawn};
use crate::state::World;
use crate::state::island_ref::{GradeValues, IslandRef};

/// Ein Gegner, der nur dasteht, `d` Units vor dem Tor der Seite.
fn foe(w: &mut World, kind: &str, side: f64, d: f64) -> i64 {
    let x = w.hub_x + side * (20.0 + d);
    let ei = spawn(w, kind, x);
    let e = &mut w.enemies[ei];
    (e.speed, e.damage) = (0.0, 0.0);
    e.id
}

fn flees(w: &World, id: i64) -> bool {
    w.enemies.iter().find(|e| e.id == id).expect("Gegner").fleeing
}

#[test]
fn sphinx_jagt_einmal_je_nacht_die_vorderste_welle_zurueck() {
    let mut w = court(&[SPHINX]);
    at(&mut w, 1, "night");
    let far = foe(&mut w, "goblin", 1.0, 6.0);
    run(&mut w, DT);
    assert!(!flees(&w, far), "noch nicht am Tor");
    let pack = [3.0, 9.0].map(|d| foe(&mut w, "goblin", 1.0, d));
    let late = foe(&mut w, "goblin", 1.0, 25.0);
    let other = foe(&mut w, "goblin", -1.0, 3.5);
    let boss = foe(&mut w, "goblin", 1.0, 3.0);
    w.enemies.iter_mut().find(|e| e.id == boss).expect("Boss").boss = true;
    run(&mut w, DT);
    assert_eq!(count_events(&w, "sphinxRoar"), 1);
    assert!(pack.iter().chain([&far]).all(|id| flees(&w, *id)));
    assert!([late, other, boss].iter().all(|id| !flees(&w, *id)));
    let second = foe(&mut w, "goblin", 1.0, 1.0);
    run(&mut w, 1.0);
    assert!(!flees(&w, second), "nur einmal je Nacht");
    at(&mut w, 2, "day");
    run(&mut w, DT);
    assert!(!flees(&w, second), "nicht am Tag");
    at(&mut w, 2, "night");
    run(&mut w, DT);
    assert!(flees(&w, second));
}

#[test]
fn sonnentempel_laedt_am_tag_und_verbrennt_den_ersten_starken() {
    let mut w = court(&[SUN_TEMPLE]);
    run(&mut w, 120.0);
    assert!((w.special.sun - 0.5).abs() < 0.01, "halb geladen: {}", w.special.sun);
    run(&mut w, 130.0);
    assert_eq!(w.special.sun, 1.0);
    at(&mut w, 1, "night");
    let goblin = foe(&mut w, "goblin", 1.0, 2.0);
    let far = foe(&mut w, "caveTroll", -1.0, 16.0);
    run(&mut w, DT);
    assert_eq!(w.special.sun, 1.0, "schwache und ferne verbrennt er nicht");
    let first = foe(&mut w, "goblinArcher", 1.0, 10.5); // Schützen halten Abstand
    let second = foe(&mut w, "caveTroll", -1.0, 11.5);
    run(&mut w, DT);
    let left: Vec<i64> = w.enemies.iter().map(|e| e.id).collect();
    assert_eq!(left, [goblin, far, second], "nur {first} verbrennt");
    assert_eq!((w.special.sun, count_events(&w, "sunBeam")), (0.0, 1));
}

#[test]
fn sonnentempel_verletzt_einen_boss_nur() {
    let mut w = court(&[SUN_TEMPLE]);
    w.special.sun = 0.5;
    at(&mut w, 1, "night");
    let id = foe(&mut w, "caveTroll", 1.0, 5.0);
    let e = w.enemies.iter_mut().find(|e| e.id == id).expect("Boss");
    (e.boss, e.hp, e.max_hp) = (true, 1000.0, 1000.0);
    run(&mut w, DT);
    assert_eq!(w.enemies[0].hp, 850.0);
}

#[test]
fn die_trommel_ruft_alle_auf_die_bedrohte_seite() {
    let mut w = court(&[DRUM_TOWER]);
    at(&mut w, 1, "night");
    let hub = w.hub_x;
    crate::enemies::testutil::built_site(&mut w, "tower", hub - 16.0);
    let mut ids = Vec::new();
    for side in [-1.0, 1.0] {
        for kind in ["warrior", "warrior", "archer"] {
            let ti = troop(&mut w, kind, side * 16.0, side);
            (w.troops[ti].hp, w.troops[ti].max_hp) = (1e9, 1e9);
            ids.push(w.troops[ti].id);
        }
    }
    run(&mut w, 3.0);
    let on = |w: &World, side: f64| {
        ids.iter()
            .filter(|id| (w.troop(**id).expect("Truppe").x - hub) * side > 0.0)
            .count()
    };
    assert_eq!((on(&w, -1.0), on(&w, 1.0)), (3, 3));
    press(&mut w, 0, DRUM_TOWER);
    assert_eq!(w.special.drum_left, 0.0, "ohne Gegner kein Ruf");
    w.players.iter_mut().for_each(|p| p.gold = 40);
    w.coins.clear();
    foe(&mut w, "goblin", -1.0, 25.0);
    for d in [24.0, 26.0] {
        foe(&mut w, "goblin", 1.0, d);
    }
    w.enemies.iter_mut().for_each(|e| (e.hp, e.max_hp) = (1e6, 1e6));
    press(&mut w, 1, DRUM_TOWER);
    assert_eq!(
        (w.special.drum_side, w.players[1].gold),
        (1.0, 38),
        "mehr Gegner rechts"
    );
    let v = vals(&w);
    let before = w.troop(ids[0]).expect("Krieger").x;
    run(&mut w, 1.0);
    let way = w.troop(ids[0]).expect("Krieger").x - before;
    let speed = v.troops["warrior"].speed * 1.5;
    assert!((way - speed).abs() < 0.2, "{way} statt {speed}");
    run(&mut w, 12.0);
    assert_eq!(on(&w, 1.0), 6, "alle, auch der vom Turm");
    press(&mut w, 0, DRUM_TOWER);
    assert!(w.special.drum_left < 8.0, "läuft schon, kein zweiter Ruf");
    run(&mut w, 22.0);
    assert_eq!((on(&w, -1.0), on(&w, 1.0)), (3, 3), "zurück auf der eigenen Seite");
    press(&mut w, 0, DRUM_TOWER);
    assert_eq!(w.special.drum_left, 0.0, "Pause");
    run(&mut w, 40.0);
    press(&mut w, 0, DRUM_TOWER);
    assert!(w.special.drum_left > 0.0);
}

/// Die Welle der Nacht, je Seite in Lebenspunkten.
fn queued(w: &World) -> [f64; 2] {
    let v = vals(w);
    let mut sum = [0.0; 2];
    for s in &w.spawn_queue {
        sum[usize::from(s.x > w.hub_x)] += v.enemies[&s.kind].hp;
    }
    sum
}

/// Ein Abend mit Welle `wave` und Zyklus der Oberfläche; `seed` würfelt die Stufe.
fn evening(kinds: &[&str], seed: usize, wave: i64) -> World {
    let mut w = court(kinds);
    let biome = &crate::world::base::base().expect("Basis").data.biomes[0];
    w.biome.cycle = biome.cycle.clone();
    w.biome.enemies = biome.enemies.clone();
    w.seed = format!("abend-{seed}");
    w.rng = k3c_rng::Rng::new(&w.seed);
    w.wave = wave;
    at(&mut w, 1, "dusk");
    w
}

#[test]
fn zauberturm_kennt_die_staerkste_seite() {
    let mut seen = [0; 2];
    for seed in 0..40 {
        let mut w = evening(&[WIZARD_TOWER], seed, 11);
        run(&mut w, DT);
        assert_eq!(count_events(&w, "omen"), 1);
        let side = w.special.omen.expect("Seite");
        w.rng.next(); // was bis zur Nacht noch gewürfelt wird, ändert nichts
        run(&mut w, 1.0);
        assert_eq!(w.special.omen, Some(side));
        let at_night = {
            w.time += crate::world::cycle::seconds_to_night(&w);
            run(&mut w, DT);
            assert_eq!(w.cycle.phase, "night");
            queued(&w)
        };
        assert_eq!(w.special.omen, None, "nur am Abend");
        let i = usize::from(side > 0.0);
        assert!(
            at_night[i] >= at_night[1 - i],
            "Seed {seed}: {at_night:?}, Turm sagt {side}"
        );
        seen[i] += 1;
    }
    assert!(seen[0] > 0 && seen[1] > 0, "beide Seiten kommen vor: {seen:?}");
}

/// Steigt in der Dämmerung ein zweiter Monarch ein, wächst die Welle: Der Turm sagt sie neu voraus.
#[test]
fn zauberturm_rechnet_mit_jedem_monarchen_neu() {
    let isl = |players| IslandRef {
        players,
        per_extra_player: 0.8,
        grade: GradeValues {
            wave_size: 1.0,
            enemy_hp: 1.0,
            enemy_damage: 1.0,
            protected_nights: 0,
        },
        ..IslandRef::default()
    };
    let mut turned = 0;
    for seed in 0..40 {
        let mut w = evening(&[WIZARD_TOWER], seed, 11);
        let v = vals(&w);
        super::special::step(&mut w, &v, Some(&isl(1)), DT);
        let alone = w.special.omen;
        super::special::step(&mut w, &v, Some(&isl(2)), DT);
        let mut fresh = evening(&[WIZARD_TOWER], seed, 11);
        super::special::step(&mut fresh, &v, Some(&isl(2)), DT);
        assert_eq!(w.special.omen, fresh.special.omen, "Seed {seed}");
        turned += usize::from(alone != w.special.omen);
    }
    assert!(turned > 0, "bei manchen Wellen dreht sich die Seite");
}

/// Ohne Zauberturm bleiben Welle und Zufall der Stufe, wie sie waren; mit ihm verbraucht die Welle nichts vom Strom der Stufe.
#[test]
fn der_eigene_strom_ruehrt_die_stufe_nicht_an() {
    let mut with = evening(&[WIZARD_TOWER], 1, 11);
    let before = with.rng.clone();
    with.wave += 1;
    crate::enemies::waves::fill_queue(&mut with, (1.0, 1.0, 1.0));
    assert!(with.rng == before && !with.spawn_queue.is_empty());
    let mut without = evening(&[], 1, 11);
    without.wave += 1;
    set_values(&mut without, |v| v.special.clear());
    crate::enemies::waves::fill_queue(&mut without, (1.0, 1.0, 1.0));
    assert!(without.rng != before);
}
