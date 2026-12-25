//! Ausholen (B-1370) mit den echten Daten und den nativen Regeln, je mit 2 Spielern.

use std::sync::Arc;

use super::step_enemies;
use super::testutil::{DT, bare_world, spawn, warrior_at};
use super::waves::step_projectiles;
use crate::boss::abilities::step_hazards;
use crate::boss::testutil::boss_values;
use crate::state::{Player, World, WorldValues};

/// 0,7 s sind 21 Takte zu 1/30 s: Zwischen `windup` und Schaden liegen genau so viele.
const TICKS: i64 = 21;

pub(crate) fn native() -> Arc<WorldValues> {
    let mut v = (*boss_values()).clone();
    v.native_rules = true;
    Arc::new(v)
}

/// Stufe mit Wertesatz und zwei Monarchen (je 100 Gold) weit weg vom Geschehen.
pub(crate) fn stage(v: &Arc<WorldValues>) -> World {
    let mut w = bare_world();
    w.vals = Some(v.clone());
    w.portals = vec![20.0];
    for index in 0..2 {
        let id = w.new_id();
        w.players.push(Player {
            id,
            index,
            x: 400.0,
            gold: 100,
            ..Player::default()
        });
    }
    w
}

pub(crate) fn tick(w: &mut World) {
    let v = w.vals.clone().expect("Wertesatz");
    w.events.clear();
    w.time += DT;
    step_enemies(w, None, DT);
    step_hazards(w, &v, None, DT);
    step_projectiles(w, None, DT);
}

fn has(w: &World, typ: &str) -> bool {
    w.events.iter().any(|e| e["type"] == typ)
}

/// Tickt bis zum ersten Ereignis `typ`, höchstens `max` Takte; gibt die Zahl der Takte zurück.
pub(crate) fn ticks_until(w: &mut World, typ: &str, max: i64) -> i64 {
    for n in 1..=max {
        tick(w);
        if has(w, typ) {
            return n;
        }
    }
    panic!("kein Ereignis {typ} in {max} Takten");
}

/// Höhlentroll bei 300 mit Ziel-Truppe bei 301,5 und beiden Monarchen; liefert die Truppe.
fn troll(w: &mut World) -> usize {
    let e = spawn(w, "caveTroll", 300.0);
    w.enemies[e].range = 2.0;
    (w.players[0].x, w.players[1].x) = (301.0, 301.0);
    warrior_at(w, 301.0)
}

#[test]
fn elite_holt_aus_und_trifft_die_angekuendigte_flaeche_nach_0_7_s() {
    let mut w = stage(&native());
    let t = troll(&mut w);
    ticks_until(&mut w, "windup", 1);
    let ev = &w.events[0];
    assert_eq!(
        (ev["ability"].as_str(), ev["r"].as_f64(), ev["in"].as_f64()),
        (Some("aoe"), Some(3.0), Some(0.7))
    );
    assert_eq!((ev["x"].as_f64(), ev["at"].as_f64()), (Some(300.0), Some(301.0)));
    assert_eq!(w.troops[t].hp, 1000.0, "kein Schaden beim Beginn");
    w.players[0].x = 320.0; // weicht aus, der zweite bleibt
    w.troops[t].x = 330.0; // das Ziel ist fort, die Fläche bleibt
    for _ in 1..TICKS {
        tick(&mut w);
        assert!(!has(&w, "strike") && w.players[1].gold == 100, "zu früh");
        assert_eq!(w.enemies[0].x, 300.0, "wer ausholt, steht");
    }
    tick(&mut w);
    let s = w
        .events
        .iter()
        .find(|e| e["type"] == "strike")
        .expect("Schlag nach 21 Takten");
    assert_eq!(
        (s["at"].as_f64(), s["r"].as_f64(), s["ability"].as_str()),
        (Some(301.0), Some(3.0), Some("aoe"))
    );
    assert_eq!((w.players[0].gold, w.troops[t].hp), (100, 1000.0), "gewichen");
    assert!(w.players[1].gold < 100, "der zweite Spieler steht in der Fläche");
    assert!(w.enemies[0].windup.is_none());
}

#[test]
fn elite_schlaegt_auch_ins_leere() {
    let mut w = stage(&native());
    let t = troll(&mut w);
    tick(&mut w);
    (w.players[0].x, w.players[1].x, w.troops[t].x) = (400.0, 400.0, 400.0);
    assert_eq!(ticks_until(&mut w, "strike", TICKS), TICKS);
    assert!(!has(&w, "hit"), "niemand in der Fläche");
}

#[test]
fn tod_und_flucht_verwerfen_den_schlag() {
    for flee in [false, true] {
        let mut w = stage(&native());
        let t = troll(&mut w);
        tick(&mut w);
        if flee {
            w.enemies[0].fleeing = true;
            w.enemies[0].home_x = 100.0;
        } else {
            w.enemies[0].hp = 0.0;
        }
        for _ in 0..TICKS * 2 {
            tick(&mut w);
            assert!(!has(&w, "strike"), "flee={flee}");
        }
        assert_eq!((w.troops[t].hp, w.players[1].gold), (1000.0, 100), "flee={flee}");
    }
}

#[test]
fn betaeubung_haelt_die_restzeit_an() {
    let mut w = stage(&native());
    troll(&mut w);
    tick(&mut w);
    w.enemies[0].stun = 10.0 * DT;
    let n = ticks_until(&mut w, "strike", 100);
    assert!((TICKS + 10..=TICKS + 11).contains(&n), "{n} Takte");
}

/// Der Abstand zweier Schläge ist wie ohne Ausholen (4 s, auf den nächsten Angriffs-Takt).
#[test]
fn abstand_der_schlaege_bleibt_wie_ohne_ausholen() {
    let gap = |v: &Arc<WorldValues>| {
        let mut w = stage(v);
        let t = troll(&mut w);
        w.troops[t].hp = 1.0e9;
        let near = warrior_at(&mut w, 303.5); // nur der Flächenschlag erreicht ihn
        w.troops[near].hp = 1.0e9;
        for p in &mut w.players {
            p.x = 400.0;
        }
        let (mut hits, mut hp) = (Vec::new(), 1.0e9);
        for n in 0..300 {
            tick(&mut w);
            if w.troops[near].hp < hp {
                hits.push(n);
                hp = w.troops[near].hp;
            }
        }
        (hits[0], hits[1] - hits[0])
    };
    let (new, old) = (gap(&native()), gap(&boss_values()));
    assert_eq!((old.0, new.0), (0, TICKS), "erster Schlag um 0,7 s später");
    assert_eq!(new.1, old.1, "Abstand der Schläge");
}

#[test]
fn wache_holt_aus_und_steht() {
    let mut w = stage(&native());
    let t = troll(&mut w);
    w.enemies[0].guard = true;
    assert_eq!(ticks_until(&mut w, "windup", 1), 1);
    w.troops[t].x = 310.0;
    assert_eq!(ticks_until(&mut w, "strike", TICKS), TICKS);
    assert_eq!(w.enemies[0].x, 300.0);
}

#[test]
fn ohne_native_regeln_trifft_der_schlag_sofort() {
    let mut w = stage(&boss_values());
    let t = troll(&mut w);
    tick(&mut w);
    let s = w.events.iter().find(|e| e["type"] == "strike").expect("sofort");
    assert!(!s.contains_key("at") && !s.contains_key("ability") && !has(&w, "windup"));
    assert!(w.troops[t].hp < 1000.0 && w.enemies[0].windup.is_none());
    let json = serde_json::to_string(&w.enemies[0]).expect("JSON");
    assert!(!json.contains("windup"), "{json}");
}

/// Ein Schlag der Elite `kind` in Phase `phase` am Tag `day`; liefert den Schaden an der Truppe und das Gold beider Monarchen.
fn blow(v: &Arc<WorldValues>, kind: &str, phase: &str, day: i64) -> (f64, [i64; 2]) {
    let mut v = (**v).clone();
    v.events = crate::world::values_room::default_values().events.clone();
    let mut w = stage(&Arc::new(v));
    w.island_events = crate::events::testutil::island_world().island_events;
    crate::events::testutil::night_of(&mut w, day);
    w.cycle.phase = phase.into();
    let e = spawn(&mut w, kind, 300.0);
    w.enemies[e].range = 2.0;
    (w.players[0].x, w.players[1].x) = (301.0, 301.0);
    let t = warrior_at(&mut w, 301.0);
    ticks_until(&mut w, "strike", 200);
    (1000.0 - w.troops[t].hp, [w.players[0].gold, w.players[1].gold])
}

/// B-1408: Im Blutmond (Nacht 13) trifft auch der Flächenschlag der Elite mit dem Faktor 1,3; jeder Monarch zahlt trotzdem
/// genau eine Münze.
#[test]
fn blutmond_verstaerkt_den_flaechenschlag() {
    for (kind, base, moon) in [("caveTroll", 30.0, 39.0), ("crystalGuardian", 45.0, 58.5)] {
        for (phase, day, want) in [("night", 13, moon), ("night", 14, base), ("day", 13, base)] {
            let (damage, gold) = blow(&native(), kind, phase, day);
            assert!(
                (damage - want).abs() < 1e-9,
                "{kind}, {phase} {day}: {damage} statt {want}"
            );
            assert_eq!(gold, [99, 99], "{kind}, {phase} {day}: je eine Münze");
        }
        assert_eq!(blow(&boss_values(), kind, "night", 13).0, base, "{kind}: alte Regeln");
    }
}
