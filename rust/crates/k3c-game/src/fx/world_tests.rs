//! Zauber und Effekte an Welt und Uhr: Pause, Zeitraffer, andere Welt, Einschläge, auf die etwas wartet, Kronen des Spotts.

use serde_json::json;

use k3c_data::look::with_profile;
use k3c_sim::state::{Enemy, Storm, World};

use super::Fx;
use super::effects::{Effect, Kind, MAX_LIVE_PIECES};
use super::status::{ALWAYS, StatusKind};
use super::testutil::{cast_of, forest, painted_fx, two_kings};
use crate::art::spelltime::spell_time;
use crate::view::frame::Scenery;
use crate::view::layer::Listener;

const TICK: f64 = 1.0 / 30.0;

fn effects(x: &Fx, kind: Kind) -> Vec<&Effect> {
    let all = &x.stage(0).expect("Stufe 0").effects;
    all.iter().filter(|e| e.kind == kind).collect()
}

fn hit(x: f64) -> serde_json::Value {
    json!({"type": "hit", "x": x, "target": "enemy", "damage": 5.0})
}

fn storm(w: &mut World, x: f64) {
    w.storms.push(Storm {
        x,
        radius: 5.0,
        left: 5.0,
        ..Storm::default()
    });
}

fn enemy(id: i64, x: f64, taunt_id: i64) -> Enemy {
    Enemy {
        id,
        x,
        hp: 10.0,
        taunt_id,
        taunt_for: if taunt_id > 0 { 4.0 } else { 0.0 },
        ..Enemy::default()
    }
}

/// Prüfbefund effekte 0: Was auf den Meteor wartet, nimmt niemandem den Platz.
#[test]
fn wartende_treffer_sperren_niemanden() {
    with_profile("k2c", || {
        let (w, mut x) = (two_kings(), painted_fx());
        let mut events: Vec<_> = (0..60)
            .map(|i| json!({"type": "kill", "x": 4.0 + 0.4 * f64::from(i)}))
            .collect();
        events.extend([hit(10.0), cast_of(3, "meteor", 14.0, 15.0)]);
        x.listen(&forest(1.0, &w, &events));
        let waiting: i64 = effects(&x, Kind::Kill).iter().map(|e| e.pieces()).sum();
        assert!(waiting <= MAX_LIVE_PIECES && waiting > MAX_LIVE_PIECES / 2, "{waiting}");
        assert_eq!(x.stage(0).expect("Stufe").pieces, 0, "noch ist nichts davon zu sehen");
        let own = [hit(10.0), json!({"type": "built", "x": 5.0, "kind": "wall"})];
        x.listen(&forest(1.0 + TICK, &w, &own));
        let sparks = effects(&x, Kind::Hit);
        assert_eq!(
            sparks.iter().filter(|e| !e.waits()).count(),
            1,
            "der Schwerthieb sprüht"
        );
        assert_eq!(effects(&x, Kind::Damage).iter().filter(|e| !e.waits()).count(), 1);
        assert_eq!(effects(&x, Kind::Built).len(), 1, "der Bau staubt");
        x.listen(&forest(1.01 + spell_time("meteor").hit, &w, &[]));
        let s = x.stage(0).expect("Stufe");
        assert!(s.effects.iter().all(|e| !e.waits()) && s.pieces <= MAX_LIVE_PIECES);
    });
}

/// Prüfbefund effekte 1: Die Krone kommt mit der Welle und bleibt, solange der Bann hält, auch über den Gebannten des anderen.
#[test]
fn krone_bleibt_solange_der_bann_haelt() {
    with_profile("k2c", || {
        let (mut w, mut x) = (two_kings(), painted_fx());
        w.enemies = vec![enemy(11, 8.0, 3), enemy(12, 12.0, 4)];
        x.listen(&forest(1.0, &w, &[cast_of(3, "taunt", 2.0, 10.0)]));
        let crowns = |x: &Fx| -> Vec<f64> {
            let marks = &x.stage(0).expect("Stufe").marks;
            marks
                .iter()
                .filter(|m| m.kind == StatusKind::Taunt)
                .map(|m| m.from)
                .collect()
        };
        let first = crowns(&x);
        let struck = 1.0 + spell_time("taunt").hit;
        assert!(first[0] > struck && first[0] < struck + 0.7, "mit der Welle: {first:?}");
        assert_eq!(first[1], ALWAYS, "der andere König hat ihn schon länger gebannt");
        for i in 1..120 {
            x.listen(&forest(1.0 + f64::from(i) * TICK, &w, &[]));
            let now = crowns(&x);
            assert!(
                now.len() == 2 && now.iter().all(|c| *c <= first[0]),
                "Takt {i}: {now:?}"
            );
        }
        // Der Startfilm zeigt keine Zeichen, aber die Kronen des Rufs, den man eben gesehen hat
        w.players[0].stamina_used = 1.0;
        let mut x = painted_fx();
        for (clock, events) in [(5.0, vec![]), (5.1, vec![cast_of(3, "taunt", 2.0, 10.0)])] {
            let mut f = forest(clock, &w, &events);
            f.scenery = Scenery::Film;
            x.listen(&f);
        }
        assert!(matches!(crowns(&x)[..], [c] if c.is_finite()));
        assert_eq!(x.stage(0).expect("Stufe").marks.len(), 1);
    });
}

/// Prüfbefund effekte 2: In der Pause vergeht kein Eiswall, und kein Gewitter blitzt weiter.
#[test]
fn pause_haelt_die_zauber_an() {
    with_profile("k2c", || {
        let (mut w, mut x) = (two_kings(), painted_fx());
        storm(&mut w, 20.0);
        let casts = [cast_of(3, "iceWall", 8.0, 3.0), cast_of(4, "lightningStorm", 20.0, 5.0)];
        x.listen(&forest(1.0, &w, &casts));
        for i in 1..60 {
            w.time += TICK;
            x.listen(&forest(1.0 + f64::from(i) * TICK, &w, &[]));
        }
        let state = |x: &Fx| {
            let casts = &x.stage(0).expect("Stufe").spells.casts;
            casts
                .iter()
                .map(|c| (c.recipe.skill, c.end, c.bolt))
                .collect::<Vec<_>>()
        };
        let before = state(&x);
        assert!(before.len() == 2 && before[1].2.is_some());
        for i in 60..360 {
            let mut f = forest(1.0 + f64::from(i) * TICK, &w, &[]);
            f.paused = true;
            x.listen(&f);
            assert_eq!(state(&x), before, "Takt {i}");
        }
        for i in 360..470 {
            w.time += TICK;
            x.listen(&forest(1.0 + f64::from(i) * TICK, &w, &[]));
        }
        assert!(w.time > 5.0 && state(&x)[0].1.is_some(), "danach läuft er zu Ende");
    });
}

/// Im Zeitraffer endet der Eiswall mit seiner Wirkung, nicht nach fünf Sekunden am Bildschirm.
#[test]
fn eiswall_folgt_dem_zeitraffer() {
    with_profile("k2c", || {
        let (mut w, mut x) = (two_kings(), painted_fx());
        x.listen(&forest(1.0, &w, &[cast_of(3, "iceWall", 8.0, 3.0)]));
        w.time = 4.9;
        x.listen(&forest(2.0, &w, &[]));
        assert_eq!(x.stage(0).expect("Stufe").spells.casts[0].end, None);
        w.time = 5.1;
        x.listen(&forest(2.0 + TICK, &w, &[]));
        assert!(x.stage(0).expect("Stufe").spells.casts[0].end.is_some());
    });
}

/// Prüfbefund effekte 5: Schnitt im Film, geladener Stand und Menü beginnen ohne die Zauber der anderen Welt.
#[test]
fn andere_welt_beginnt_ohne_zauber() {
    with_profile("k2c", || {
        let (mut w, mut x) = (two_kings(), painted_fx());
        (w.time, w.players[0].shield, w.players[0].shield_for) = (50.0, 500.0, 10.0);
        let running = |x: &Fx| {
            let s = x.stage(0).expect("Stufe");
            (s.spells.casts.len(), s.effects.len())
        };
        let events = [cast_of(3, "ironWall", 2.0, 0.0), json!({"type": "kill", "x": 9.0})];
        x.listen(&forest(1.0, &w, &events));
        w.time += TICK;
        x.listen(&forest(1.0 + TICK, &w, &[]));
        assert_eq!(running(&x), (1, 1), "dasselbe Spiel läuft weiter");
        w.seed = "schnitt".into();
        w.players[0].shield = 0.0;
        w.players[0].skills = vec!["thickSkin".into()];
        x.listen(&forest(1.0 + 2.0 * TICK, &w, &[]));
        assert_eq!(
            running(&x),
            (0, 0),
            "auch kein Ring für Können, das der neue König schon hat"
        );
    });
}

/// Prüfbefund effekte 6: Darf der zweite Feuerball nicht blitzen, sprühen auch seine Funken nicht.
#[test]
fn funken_folgen_ihrem_zauber() {
    with_profile("k2c", || {
        let (w, mut x) = (two_kings(), painted_fx());
        let fire = |by, at: f64| [hit(at), cast_of(by, "fireball", at, 3.0)];
        x.listen(&forest(1.0, &w, &fire(3, 10.0)));
        x.listen(&forest(1.2, &w, &fire(4, 20.0)));
        let land = spell_time("fireball").hit + 0.01;
        x.listen(&forest(1.0 + land, &w, &[]));
        assert_eq!(effects(&x, Kind::Hit).iter().filter(|e| !e.waits()).count(), 1);
        x.listen(&forest(1.2 + land, &w, &[]));
        let bright: Vec<bool> = x
            .stage(0)
            .expect("Stufe")
            .spells
            .casts
            .iter()
            .map(|c| c.bright)
            .collect();
        assert_eq!(bright, [true, false]);
        let at: Vec<f64> = effects(&x, Kind::Hit).iter().map(|e| e.x).collect();
        assert_eq!(at, [10.0], "nur der erste");
        assert_eq!(effects(&x, Kind::Damage).len(), 2, "Splitter fliegen bei beiden");
    });
}

/// Prüfbefund effekte 7: Wer vor dem ersten Blitz des Gewitters stirbt, staubt erst mit ihm.
#[test]
fn gewitter_trifft_erst_mit_dem_blitz() {
    with_profile("k2c", || {
        let (mut w, mut x) = (two_kings(), painted_fx());
        storm(&mut w, 20.0);
        x.listen(&forest(1.0, &w, &[cast_of(3, "lightningStorm", 20.0, 5.0)]));
        let kills = [json!({"type": "kill", "x": 18.0}), json!({"type": "kill", "x": 40.0})];
        x.listen(&forest(1.0 + 3.0 * TICK, &w, &kills));
        let starts: Vec<f64> = effects(&x, Kind::Kill).iter().map(|e| e.start).collect();
        let bolt = 1.0 + spell_time("lightningStorm").hit;
        assert!(
            (starts[0] - bolt).abs() < 1e-9 && (starts[1] - 1.1).abs() < 1e-9,
            "{starts:?}"
        );
    });
}
