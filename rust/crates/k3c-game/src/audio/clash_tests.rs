//! Schläge im Nahkampf treten zurück: zusammen, in Folge und unter den Zaubern.

use serde_json::json;

use super::super::testutil::{effect, game_frame, planner, stage_world};
use super::*;

const B: Fight = Fight {
    level: 0.5,
    together: 0.6,
    again: 0.4,
    rest: 1.0,
    spell_night: 0.9,
};

/// Stellt die Aufträge des Takts ein und liefert ihre Pegel.
fn settle(c: &mut Clash, tick: u64, slots: &[(&'static str, f64)]) -> Vec<f64> {
    let mut e: Vec<Request> = slots
        .iter()
        .map(|&(slot, gain)| Request {
            slot: slot.into(),
            gain,
            ..Request::default()
        })
        .collect();
    c.settle(&mut e, &B, tick);
    e.iter().map(|r| (r.gain * 1000.0).round() / 1000.0).collect()
}

#[test]
fn louder_blow_leads_and_the_rest_stays() {
    let both = |a, b| {
        settle(
            &mut Clash::default(),
            100,
            &[("sfx:hit", a), ("sfx:coin", 1.0), ("sfx:strike", b)],
        )
    };
    assert_eq!(both(1.0, 1.0), [0.5, 1.0, 0.3]);
    assert_eq!(both(0.8, 1.0), [0.3, 1.0, 0.5], "der leisere tritt zurück");
    assert_eq!(both(0.2, 1.0), [0.1, 1.0, 0.5], "ohnehin leise");
    assert_eq!(settle(&mut Clash::default(), 1, &[("sfx:kill", 1.0)]), [1.0]);
}

#[test]
fn blows_in_a_row_fade_and_recover() {
    let mut c = Clash::default();
    let hit = [("sfx:hit", 1.0)];
    assert_eq!(settle(&mut c, 50, &hit), [0.5], "der erste ist deutlich");
    assert_eq!(settle(&mut c, 51, &hit), [0.21], "gleich danach");
    assert_eq!(settle(&mut c, 66, &hit), [0.35], "halb erholt");
    assert_eq!(settle(&mut c, 96, &hit), [0.5], "eine Sekunde Ruhe");
    assert_eq!(settle(&mut c, 97, &[]), [0.0; 0]);
    // ein ferner, leiser Schlag nimmt dem nahen fast nichts
    let mut c = Clash::default();
    settle(&mut c, 50, &[("sfx:hit", 0.1)]);
    assert_eq!(settle(&mut c, 51, &hit), [0.48]);
}

// Mit den echten Werten: Schlag und Treffer beider Spieler liegen zusammen höchstens 2 dB über dem lauteren allein (die
// Dateien sind gleich laut: gemessen +2,0 dB bei Anteil 0,7) und unter dem Pegel der Zauber.
#[test]
fn real_values_keep_blows_below_spells() {
    let mut p = planner();
    let b = p.reg.fight.expect("Abschnitt kampf");
    assert!(b.together <= 0.7 && b.level <= 0.7, "{b:?}");
    let frame = |phase| {
        game_frame(
            &stage_world(phase, &[0.0, 300.0]),
            2,
            &[
                json!({"type": "strike", "x": 1.0}),
                json!({"type": "hit", "target": "enemy", "x": 301.0}),
                json!({"type": "skillCast", "skill": "taunt", "x": 150.0}),
            ],
        )
    };
    let m = p.plan(&frame("day"));
    let (strike, hit) = (effect(m, "sfx:strike").0, effect(m, "sfx:hit").0);
    assert!((strike - b.level).abs() < 1e-9 && (hit - b.level * b.together).abs() < 1e-9);
    assert_eq!(effect(m, "sfx:skill:taunt").0, 0.0, "zu weit weg");
    let night = json!({"type": "skillCast", "skill": "taunt", "x": 1.0});
    let f = game_frame(
        &stage_world("night", &[0.0]),
        1,
        &[night, json!({"type": "kill", "x": 1.0})],
    );
    let m = p.plan(&f);
    let (spell, kill) = (effect(m, "sfx:skill:taunt").0, effect(m, "sfx:kill").0);
    assert!((spell - b.spell_night).abs() < 1e-9 && spell > kill, "{spell} {kill}");
}
