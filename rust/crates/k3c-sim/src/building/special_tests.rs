//! B-1418 AC-02: jeder besondere Bau steht nur in seiner Welt und wirkt mit zwei Königen; Wellen-Bauten in
//! `special_wave_tests.rs`, Spielstand in `special_save_tests.rs`.

use std::sync::Arc;

use super::special::*;
use super::{king_sword, nile_gauge, round_table};
use crate::combat::testutil::{both_stage, troop, vals};
use crate::economy::quote::hidden_quote;
use crate::enemies::testutil::{DT, built_site, count_events, spawn};
use crate::island::house_testutil::{WORLDS, game_island, game_world, standing, wall_at};
use crate::state::island_ref::IslandEvents;
use crate::state::weather_view::WeatherKind;
use crate::state::{PlayerCommand, ResourceNode, World, WorldValues};
use crate::weather::{Schedule, WeatherPlan};
use crate::world::base::base;
use crate::world::cycle::cycle_phases;
use crate::world::values_room::default_values;

/// Ein Hof mit Mauern bei Hub ± 20, zwei Königen, Portalen weit draußen und den Bauten `kinds` ab Hub + 4.
pub(super) fn court(kinds: &[&str]) -> World {
    let (mut w, _, _) = both_stage();
    set_values(&mut w, |v| v.special = default_values().special.clone());
    let hub = w.hub_x;
    for s in &mut w.sites {
        s.x = hub + (s.x - hub).signum() * 20.0;
        (s.hp, s.max_hp) = (1e9, 1e9);
    }
    w.portals = vec![hub - 150.0, hub + 150.0];
    crate::portal::sync_portals(&mut w);
    w.biome.cycle.r#type = "none".into(); // keine eigene Welle
    w.seed = "hof".into();
    for (i, kind) in kinds.iter().enumerate() {
        built_site(&mut w, kind, hub + 4.0 + 6.0 * i as f64);
    }
    at(&mut w, 1, "day");
    w
}

pub(super) fn set_values(w: &mut World, change: impl FnOnce(&mut WorldValues)) {
    let mut v = (*vals(w)).clone();
    change(&mut v);
    w.vals = Some(Arc::new(v));
}

/// Stellt die Uhr kurz hinter den Anfang der Phase am Tag `day`, ohne die Übergänge dazwischen.
pub(super) fn at(w: &mut World, day: i64, phase: &str) {
    let (phases, length) = cycle_phases(&base().expect("Basis").day_night);
    let p = phases.iter().find(|p| p.name == phase).expect("Phase");
    let n = if phase == "dawn" { day - 2 } else { day - 1 };
    w.cycle_speed = 1.0;
    w.time = n as f64 * length + p.start + 0.5;
    w.cycle.phase = phase.into();
    w.cycle.day = day;
}

pub(super) fn run(w: &mut World, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        crate::world::step(w, &[], None, DT);
    }
}

/// König `pi` stellt sich an den Bau und drückt einmal die Zahltaste, samt Loslassen.
pub(super) fn press(w: &mut World, pi: usize, kind: &str) {
    let x = w.sites.iter().find(|s| s.kind == kind).expect("Bau").x;
    for pay in [true, false] {
        (w.players[pi].x, w.players[pi].vx) = (x, 0.0);
        let mut cmds = vec![PlayerCommand::default(); w.players.len()];
        cmds[pi].pay = pay;
        crate::world::step(w, &cmds, None, DT);
    }
}

fn gold(w: &World) -> [i64; 2] {
    [w.players[0].gold, w.players[1].gold]
}

#[test]
fn jeder_bau_steht_nur_in_seiner_welt() {
    for id in WORLDS {
        let (data, world) = game_world(id);
        let want: &[&str] = match id {
            "nil" => &[NILE_GAUGE, SPHINX, SUN_TEMPLE],
            "sengoku" => &[DRUM_TOWER, TEA_HOUSE],
            "britannien" => &[SWORD_STONE, ROUND_TABLE, WIZARD_TOWER],
            _ => &[],
        };
        let mut isl = game_island(&data, &world, "bauten");
        for (si, w) in isl.stages.iter_mut().enumerate() {
            for level in 1..=5 {
                w.hub_level = level;
                for x in [70.0, 90.0] {
                    wall_at(w, -1.0, x);
                    wall_at(w, 1.0, x);
                }
                crate::island::house_move::settle(w);
                let mut got: Vec<String> = standing(w).into_iter().map(|(k, _)| k).collect();
                got.retain(|k| is_special(k));
                got.sort();
                let open = |k: &&&str| si == 0 && crate::building::ruin::kind_hub_level(w, k) <= level;
                let mut due: Vec<_> = want.iter().filter(open).map(|k| k.to_string()).collect();
                due.sort();
                assert_eq!(got, due, "{id} Ebene {si} Hub-Stufe {level}");
            }
        }
    }
}

/// Ohne native Regeln wirkt keiner.
#[test]
fn ohne_native_regeln_wirkt_keiner() {
    let mut w = court(&SPECIALS);
    set_values(&mut w, |v| v.native_rules = false);
    run(&mut w, 2.0);
    assert!(w.special.is_empty());
}

fn flood_plan() -> WeatherPlan {
    WeatherPlan {
        kind: WeatherKind::Flut,
        schedule: Schedule {
            every: 5,
            first: 3,
            offset: 0,
            moons: vec![7],
        },
        speed_factor: 1.0,
        range_factor: 1.0,
        flood_units: 0.0,
        run_units: 0.0,
    }
}

#[test]
fn nilpegel_sagt_die_flut_voraus_und_verdoppelt_die_ernte() {
    let mut w = court(&[NILE_GAUGE]);
    w.weather_cfg = Some(Arc::new(flood_plan()));
    let v = vals(&w);
    for (day, phase, nights, rich) in [
        (1, "day", 4, false),
        (4, "dusk", 1, false),
        (5, "day", 0, false),
        (5, "night", 4, false), // die laufende zählt nicht, die nächste ist Nacht 10
        (6, "dawn", 4, true),
        (6, "dusk", 4, true),
        (6, "night", 3, false),
        (7, "day", 3, false),
    ] {
        at(&mut w, day, phase);
        run(&mut w, DT);
        let got = (w.special.flood_in, w.special.rich_harvest);
        assert_eq!(got, (Some(nights), rich), "Tag {day} {phase}");
        let twice = if rich { 20 } else { 10 };
        assert_eq!(nile_gauge::harvest(&w, &v, true, 10), twice);
        assert_eq!(nile_gauge::harvest(&w, &v, false, 10), 10, "nur die Baumschule");
    }
    w.sites.retain(|s| s.kind != NILE_GAUGE);
    built_site(&mut w, DRUM_TOWER, 0.0);
    run(&mut w, DT);
    assert!(w.special.is_empty(), "ohne Bau keine Angabe");
}

/// Für beide Könige: Zwei Handwerker fällen je einen Baum der Baumschule und tragen das Doppelte.
#[test]
fn die_ernte_nach_der_flut_kommt_im_vorrat_an() {
    let harvest = |day: i64| {
        let mut w = court(&[NILE_GAUGE]);
        w.weather_cfg = Some(Arc::new(flood_plan()));
        at(&mut w, day, "day");
        for side in [-1.0, 1.0] {
            let (id, x) = (w.new_id(), w.hub_x + side * 12.0);
            let node = ResourceNode {
                id,
                kind: "tree".into(),
                x,
                marked: true,
                plant: true,
                ..ResourceNode::default()
            };
            w.nodes.push(node);
            let ti = troop(&mut w, crate::state::CITIZEN, side * 12.0, 0.0);
            w.troops[ti].hammer = true;
        }
        run(&mut w, 40.0);
        assert!(w.nodes.is_empty(), "beide Bäume gefällt");
        w.stock.wood
    };
    let normal = harvest(7);
    assert!(normal > 0);
    assert_eq!(harvest(6), 2 * normal);
}

#[test]
fn teehaus_heilt_rastende_schneller() {
    let healed = |kinds: &[&str]| {
        let mut w = court(kinds);
        let hub = w.hub_x;
        built_site(&mut w, "healer", hub - 8.0);
        let ti = troop(&mut w, "warrior", -8.0, -1.0);
        (w.troops[ti].hp, w.troops[ti].max_hp) = (1.0, 1000.0);
        set_values(&mut w, |v| (v.folk.rest_below, v.folk.rest_share) = (0.5, 1.0));
        run(&mut w, 2.0);
        assert!(w.troops[ti].resting, "er rastet");
        w.troops[ti].hp - 1.0
    };
    let (without, with) = (healed(&[SPHINX]), healed(&[TEA_HOUSE]));
    assert!(without > 0.0 && with > 1.9 * without, "{without} gegen {with}");
}

#[test]
fn ein_meister_kommt_am_morgen_und_bleibt_gegen_muenzen() {
    let mut w = court(&[TEA_HOUSE]);
    run(&mut w, 1.0);
    press(&mut w, 0, TEA_HOUSE);
    assert!(!w.special.guest && w.troops.is_empty(), "am Tag kommt keiner");
    at(&mut w, 2, "dawn");
    run(&mut w, DT);
    assert!(w.special.guest);
    let v = vals(&w);
    (w.players[0].gold, w.players[1].gold) = (3, 10);
    press(&mut w, 0, TEA_HOUSE);
    assert_eq!(
        count_events(&w, "specialRejected"),
        0,
        "das Ereignis gehört dem Takt des Drucks"
    );
    assert!(w.special.guest && w.players[0].gold == 3, "zu wenig Münzen");
    w.players[1].x = w.players[0].x;
    assert_eq!(hidden_quote(&w, &v, None, &w.players[1]).map(|q| q.price), Some(8));
    press(&mut w, 1, TEA_HOUSE);
    assert_eq!((w.players[1].gold, w.troops.len()), (2, 1));
    let t = &w.troops[0];
    assert_eq!((t.kind.as_str(), t.hero.as_str()), ("warrior", TEA_HOUSE));
    assert_eq!(t.max_hp, 2.0 * v.troops["warrior"].hp);
    assert_eq!(round_table::damage_factor(&w, &v, t), 1.75);
    for (day, guest) in [(3, false), (4, false), (5, true)] {
        at(&mut w, day, "dawn");
        run(&mut w, DT);
        assert_eq!(w.special.guest, guest, "Tag {day}");
    }
    w.special.guest = false;
    w.special.heroes_elsewhere = [2, 0]; // zwei Meister stehen unter Tage
    run(&mut w, DT);
    assert!(!w.special.guest, "drei Meister leben schon");
}

#[test]
fn die_tafelrunde_macht_helden_die_sich_staerken() {
    let mut w = court(&[ROUND_TABLE]);
    let v = vals(&w);
    for _ in 0..5 {
        let ti = troop(&mut w, "warrior", 0.0, 1.0);
        (w.troops[ti].hp, w.troops[ti].max_hp) = (50.0, 100.0);
    }
    troop(&mut w, "archer", 0.0, 1.0);
    for i in 0..6 {
        press(&mut w, i % 2, ROUND_TABLE); // beide Könige abwechselnd, zwei Drucke zu viel
    }
    let heroes: Vec<usize> = (0..w.troops.len())
        .filter(|&ti| !w.troops[ti].hero.is_empty())
        .collect();
    assert_eq!(heroes.len(), 4, "vier Plätze");
    let coins: i64 = w.coins.len() as i64;
    assert_eq!(gold(&w).iter().sum::<i64>() + coins, 80 - 4 * 6);
    let factor = |w: &World, ti: usize| round_table::damage_factor(w, &v, &w.troops[ti]);
    let near = |a: f64, b: f64| assert!((a - b).abs() < 1e-9, "{a} statt {b}");
    for &ti in &heroes {
        assert_eq!((w.troops[ti].hp, w.troops[ti].max_hp), (150.0, 150.0));
        near(factor(&w, ti), 1.25 * 1.45);
    }
    w.troops[heroes[0]].hp = 0.0;
    run(&mut w, DT);
    assert_eq!(count_events(&w, "heroFell"), 1);
    assert!(w.troops[heroes[0]].hero.is_empty() && w.troops[heroes[0]].serving());
    near(factor(&w, heroes[1]), 1.25 * 1.3);
    press(&mut w, 1, ROUND_TABLE);
    near(factor(&w, heroes[1]), 1.25 * 1.45);
}

/// Der Held schlägt wirklich härter.
#[test]
fn ein_held_trifft_haerter() {
    let hurt = |hero: &str| {
        let mut w = court(&[ROUND_TABLE]);
        let ti = troop(&mut w, "warrior", 19.0, 1.0);
        w.troops[ti].hero = hero.into();
        let x = w.hub_x + 20.6;
        let ei = spawn(&mut w, "goblin", x);
        let e = &mut w.enemies[ei];
        (e.hp, e.max_hp, e.speed, e.damage) = (1e6, 1e6, 0.0, 0.0);
        run(&mut w, 3.0);
        1e6 - w.enemies[0].hp
    };
    let plain = hurt("");
    assert!(plain > 0.0);
    assert_eq!(hurt(ROUND_TABLE), 1.25 * plain);
}

pub(super) fn blood_moon(chance: f64) -> World {
    let mut w = court(&[SWORD_STONE]);
    w.island_events = Some(IslandEvents {
        first_stage: true,
        ..Default::default()
    });
    set_values(&mut w, |v| {
        v.events = default_values().events.clone();
        v.special.get_mut(SWORD_STONE).expect("Werte").chance = chance;
    });
    at(&mut w, 13, "night");
    w
}

#[test]
fn schwert_im_stein_ein_versuch_je_koenig_und_blutmond() {
    let mut w = blood_moon(1.0);
    let v = vals(&w);
    at(&mut w, 12, "night");
    press(&mut w, 0, SWORD_STONE);
    assert_eq!(w.players[0].sword_night, 0, "nur im Blutmond");
    at(&mut w, 13, "night");
    w.coins.clear();
    let purse = w.players[0].gold;
    press(&mut w, 0, SWORD_STONE);
    assert!(king_sword::is_held(&w, &w.players[0]) && !king_sword::is_held(&w, &w.players[1]));
    press(&mut w, 1, SWORD_STONE);
    assert!(king_sword::is_held(&w, &w.players[1]), "beide führen es");
    assert_eq!(w.players[0].gold, purse, "der Versuch kostet nichts");
    // der Schlag trifft sechsfach
    let x = w.hub_x;
    for hit in [true, false] {
        if !hit {
            at(&mut w, 14, "dawn");
        }
        w.enemies.clear();
        let ei = spawn(&mut w, "goblin", x);
        (w.enemies[ei].hp, w.enemies[ei].max_hp) = (1e6, 1e6);
        (w.players[0].x, w.players[0].attack_cooldown) = (x, 0.0);
        let cmd = PlayerCommand {
            attack: true,
            ..Default::default()
        };
        crate::monarch::step_attack(&mut w, &v, 0, &cmd, DT);
        let want = v.monarch.attack.damage * if hit { 6.0 } else { 1.0 };
        assert_eq!(1e6 - w.enemies[ei].hp, want, "Königsschwert: {hit}");
    }
}

#[test]
fn schwert_im_stein_misslungen_gibt_keinen_zweiten_versuch() {
    let mut w = blood_moon(0.0);
    press(&mut w, 0, SWORD_STONE);
    assert_eq!((w.players[0].sword_night, w.players[0].king_sword), (13, false));
    set_values(&mut w, |v| v.special.get_mut(SWORD_STONE).expect("Werte").chance = 1.0);
    press(&mut w, 0, SWORD_STONE);
    assert!(!w.players[0].king_sword, "erst beim nächsten Blutmond");
    at(&mut w, 26, "night");
    press(&mut w, 0, SWORD_STONE);
    assert!(w.players[0].king_sword);
}

/// Gleiche Insel, gleiche Nacht, gleicher König: gleicher Ausgang; über viele Inseln etwa die Hälfte.
#[test]
fn schwert_im_stein_ist_deterministisch() {
    let pull = |seed: usize, pi: usize| {
        let mut w = blood_moon(0.5);
        w.seed = format!("insel-{seed}");
        press(&mut w, pi, SWORD_STONE);
        w.players[pi].king_sword
    };
    let won = (0..100).filter(|&i| {
        let first = pull(i, i % 2);
        assert_eq!(first, pull(i, i % 2));
        first
    });
    assert!((30..=70).contains(&won.count()));
}

/// Festhalten nach dem Kauf verliert keine Münzen; ein Bau, der nichts nimmt, lässt die Münze wie sonst fallen.
#[test]
fn festhalten_verliert_keine_muenzen() {
    let mut w = court(&[ROUND_TABLE]);
    troop(&mut w, "warrior", 0.0, 1.0);
    let x = w.hub_x - 13.0; // weg von den Schilden der Burg
    w.sites
        .iter_mut()
        .filter(|s| s.kind == ROUND_TABLE)
        .for_each(|s| s.x = x);
    for _ in 0..90 {
        (w.players[0].x, w.players[0].vx) = (x, 0.0);
        let cmd = PlayerCommand {
            pay: true,
            ..Default::default()
        };
        crate::world::step(&mut w, &[cmd], None, DT);
    }
    assert_eq!((w.players[0].gold, w.coins.len()), (34, 0));
}
