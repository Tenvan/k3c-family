//! Ausholen der Bosse (B-1370) mit den echten Daten und den nativen Regeln, je mit 2 Spielern.

use super::boss_ability_of;
use super::data::{boss_by_id, mini_boss};
use super::endboss::{EndbossFight, endboss_phase};
use super::spawn_boss;
use super::testutil::{boss_stage, boss_values};
use crate::enemies::testutil::{DT, warrior_at};
use crate::enemies::windup_tests::{native, stage, tick, ticks_until};
use crate::state::{AreaStrike, Site, World};
use crate::unit::archer::is_on_tower;

const TICKS: i64 = 21;
/// Endbosse holen 1,2 s aus (B-1465).
const END_TICKS: i64 = 36;

/// Miniboss der Tiefe `depth` bei 300, Fähigkeit sofort fällig.
fn boss(w: &mut World, depth: i64) {
    let v = w.vals.clone().expect("Wertesatz");
    let b = mini_boss(&v.bosses, depth).expect("Miniboss");
    let ei = spawn_boss(w, &v, b, 300.0, None);
    w.enemies[ei].aoe_in = 0.0;
    w.events.clear();
}

fn splash_setup(w: &mut World) -> usize {
    boss(w, 4);
    let target = warrior_at(w, 294.0);
    (w.players[0].x, w.players[1].x) = (293.0, 310.0);
    target
}

#[test]
fn boss_flaechenschlag_wartet_0_7_s_und_trifft_nur_wer_bleibt() {
    let mut w = stage(&native());
    boss(&mut w, 1);
    (w.players[0].x, w.players[1].x) = (299.0, 301.0);
    ticks_until(&mut w, "windup", 1);
    w.players[0].x = 340.0;
    assert_eq!(ticks_until(&mut w, "strike", TICKS), TICKS);
    assert_eq!(w.players[0].gold, 100, "gewichen");
    assert!(w.players[1].gold < 100 || w.players[1].crown.is_some(), "geblieben");
}

#[test]
fn splitter_schlaegt_am_angekuendigten_ort_nach_0_7_s_ein() {
    let mut w = stage(&native());
    let t = splash_setup(&mut w);
    ticks_until(&mut w, "windup", 1);
    let ev = w.events.iter().find(|e| e["type"] == "windup").expect("windup");
    assert_eq!(
        (ev["at"].as_f64(), ev["ability"].as_str()),
        (Some(294.0), Some("shardThrow"))
    );
    assert!(w.projectiles.is_empty(), "noch nicht geworfen");
    w.troops[t].x = 250.0; // das Ziel reitet fort
    let near = warrior_at(&mut w, 295.0);
    assert_eq!(ticks_until(&mut w, "splash", TICKS), TICKS);
    let s = w.events.iter().find(|e| e["type"] == "splash").expect("splash");
    assert_eq!((s["x"].as_f64(), s["r"].as_f64()), (Some(294.0), Some(2.0)));
    assert_eq!(w.troops[t].hp, 1000.0, "gewichen");
    assert!(w.troops[near].hp < 1000.0 && (w.players[0].gold < 100 || w.players[0].crown.is_some()));
    assert_eq!(w.players[1].gold, 100);
    assert!(w.projectiles.is_empty());
}

#[test]
fn splitter_entfaellt_vor_dem_abwurf_und_fliegt_danach_weiter() {
    for thrown in [false, true] {
        let mut w = stage(&native());
        let t = splash_setup(&mut w);
        tick(&mut w);
        while thrown && w.projectiles.is_empty() {
            tick(&mut w);
        }
        assert_eq!(!w.projectiles.is_empty(), thrown);
        w.enemies[0].hp = 0.0;
        for _ in 0..TICKS {
            tick(&mut w);
        }
        assert_eq!(w.troops[t].hp < 1000.0, thrown, "thrown={thrown}");
    }
}

#[test]
fn splitter_trifft_den_gewaehlten_schuetzen_auf_dem_turm() {
    let mut w = stage(&native());
    boss(&mut w, 4);
    let t = warrior_at(&mut w, 294.0);
    w.sites.push(Site {
        id: 900,
        kind: "tower".into(),
        state: "built".into(),
        x: 294.0,
        level: 1,
        hp: 1.0e6,
        max_hp: 1.0e6,
        ..Site::default()
    });
    w.troops[t].kind = "archer".into();
    w.troops[t].tower_id = Some(900);
    assert!(is_on_tower(&w, &w.troops[t]));
    (w.players[0].x, w.players[1].x) = (340.0, 345.0);
    ticks_until(&mut w, "windup", 1);
    assert_eq!(
        w.enemies[0].windup.map(|wu| wu.target),
        Some(w.troops[t].id),
        "der Schütze ist das Ziel"
    );
    ticks_until(&mut w, "splash", TICKS);
    assert!(w.troops[t].hp < 1000.0, "getroffen");
}

#[test]
fn tod_des_bosses_und_burgfall_verwerfen_die_angekuendigte_flaeche() {
    for burning in [false, true] {
        for fall in [false, true] {
            let mut w = stage(&native());
            boss(&mut w, 3);
            (w.players[0].x, w.players[1].x) = (300.0, 301.0);
            for _ in 0..if burning { TICKS + 2 } else { 3 } {
                tick(&mut w);
            }
            assert_eq!(w.hazards.len(), 1);
            if fall {
                crate::world::castle_fallen(&mut w, None);
            } else {
                w.enemies[0].hp = 0.0;
                crate::enemies::waves::remove_dead_enemies(&mut w, None);
            }
            assert_eq!(
                w.hazards.len(),
                usize::from(burning),
                "brennt={burning} Burgfall={fall}"
            );
        }
    }
}

/// Zwei Spieler am Rand der Flammenspur: Einer weicht vor dem Zünden aus, einer bleibt darin.
#[test]
fn flammenspur_trifft_genau_die_angekuendigte_flaeche() {
    let mut w = stage(&native());
    boss(&mut w, 3);
    (w.players[0].x, w.players[1].x) = (300.0, 300.0);
    tick(&mut w);
    let ev = w.events.iter().find(|e| e["type"] == "windup").expect("windup");
    let (at, r) = (ev["at"].as_f64().expect("at"), ev["r"].as_f64().expect("r"));
    assert_eq!((at, r), (w.hazards[0].x, w.hazards[0].radius));
    w.enemies.clear(); // nur die Fläche wirkt
    (w.players[0].x, w.players[1].x) = (at + r + 0.5, at - r + 0.05);
    w.players.iter_mut().for_each(|p| p.gold = 100); // der Hieb des ersten Takts zählt nicht
    for _ in 0..TICKS + 2 {
        tick(&mut w);
    }
    assert_eq!(w.players[0].gold, 100, "gewichen");
    assert!(
        w.players[1].gold < 100 || w.players[1].crown.is_some(),
        "am Rand getroffen"
    );
}

#[test]
fn flammenspur_liegt_sofort_und_schadet_erst_nach_0_7_s() {
    let count = |mut w: World| {
        boss(&mut w, 3);
        let t = warrior_at(&mut w, 300.0);
        w.troops[t].hp = 1.0e6;
        w.players[0].x = 300.0;
        let full = w.troops[t].hp;
        tick(&mut w);
        let windup = w
            .events
            .iter()
            .any(|e| e["type"] == "windup" && e["ability"] == "flameTrail");
        let json = serde_json::to_string(&w.hazards[0]).expect("JSON");
        w.enemies.clear(); // nur die Fläche wirkt
        let (mut first, mut bursts, mut hp) = (None, 0, full);
        for n in 0..300 {
            if w.troops[t].hp < hp {
                first.get_or_insert(n);
                bursts += 1;
                hp = w.troops[t].hp;
            }
            tick(&mut w);
        }
        assert!(w.hazards.is_empty());
        (windup, json.contains("warnIn"), first, bursts)
    };
    let new = count(stage(&native()));
    let old = count(stage(&boss_values()));
    assert_eq!((old.0, old.1, old.2), (false, false, Some(0)));
    assert_eq!((new.0, new.1, new.2), (true, true, Some(TICKS)));
    assert_eq!(new.3, old.3, "gleich viele Schadensstöße");
}

/// Takte des Endbosses mit Phasen und Tempo wie im Spiel.
#[test]
fn tempo_der_phase_verkuerzt_das_ausholen_nicht_und_neue_faehigkeit_verwirft_es() {
    let v = native();
    let (_, mut isl) = boss_stage(0, 2);
    let mut w = stage(&v);
    let b = boss_by_id(&v.bosses, "forestChieftain").expect("Endboss");
    let ei = spawn_boss(&mut w, &v, b, 300.0, Some(&isl));
    let mut fight = EndbossFight {
        boss_id: w.enemies[ei].id,
        ..EndbossFight::default()
    };
    // Phase 1: Ein laufendes Ausholen fällt beim Wechsel zur neuen Fähigkeit weg.
    crate::enemies::windup::begin(&mut w, ei, AreaStrike::Aoe, 300.0, 5.0, 0.7);
    w.enemies[ei].hp = (w.enemies[ei].max_hp * 0.59).floor();
    endboss_phase(&mut w, &v, &mut fight, DT);
    assert!(w.enemies[ei].windup.is_none(), "neue Fähigkeit");
    // Phase 3 (Tempo 1,5): das Ausholen dauert weiter 1,2 s.
    w.enemies[ei].hp = (w.enemies[ei].max_hp * 0.24).floor();
    endboss_phase(&mut w, &v, &mut fight, DT);
    w.enemies[ei].aoe_in = 0.0;
    (w.players[0].x, w.players[1].x) = (303.0, 304.0);
    for p in &mut w.players {
        p.last_stand_for = 1.0e3;
    }
    isl.endboss = Some(fight.clone());
    assert_eq!(boss_ability_of(b, Some(&isl)).r#type, "aoe");
    let mut seen = [None, None];
    for n in 0..60 {
        w.events.clear();
        w.time += DT;
        endboss_phase(&mut w, &v, &mut fight, DT);
        crate::enemies::step_enemies(&mut w, Some(&mut isl), DT);
        for (slot, typ) in seen.iter_mut().zip(["windup", "strike"]) {
            if w.events.iter().any(|e| e["type"] == typ) {
                slot.get_or_insert(n);
            }
        }
    }
    assert_eq!(seen[1].zip(seen[0]).map(|(s, a)| s - a), Some(END_TICKS));
}

/// B-1465: Beide Könige stehen im Nahkampf am Endboss, sehen das Ausholen nach 0,25 s und reiten im Galopp davon, einer
/// links, einer rechts. Beide entkommen jeder Fläche jedes Endbosses.
#[test]
fn aus_dem_nahkampf_entkommt_man_jedem_endboss() {
    use crate::state::PlayerCommand;
    let v = native();
    let ends: Vec<_> = v.bosses.end_bosses.iter().collect();
    assert_eq!(ends.len(), 5);
    for b in ends {
        for a in b
            .phases
            .iter()
            .filter_map(|p| p.ability.as_ref())
            .filter(|a| a.radius > 0.0)
        {
            let mut w = crate::building::testutil::day_world();
            while w.players.len() < 2 {
                crate::building::testutil::add_player(&mut w);
            }
            let mut values = (*crate::world::vals(&w)).clone();
            values.native_rules = true;
            w.vals = Some(std::sync::Arc::new(values));
            let boss = w.hub_x;
            (w.players[0].x, w.players[1].x) = (boss - 1.5, boss + 1.5);
            let steps = (a.windup_seconds / DT).round() as i64;
            for n in 0..steps {
                let run = |to: f64| PlayerCommand {
                    move_x: if n as f64 * DT < 0.25 { 0.0 } else { to },
                    sprint: true,
                    ..PlayerCommand::default()
                };
                crate::world::step(&mut w, &[run(-1.0), run(1.0)], None, DT);
            }
            for p in &w.players {
                let away = (p.x - boss).abs();
                assert!(away > a.radius, "{}: nur {away:.2} von {} Units", b.id, a.radius);
            }
        }
    }
}
