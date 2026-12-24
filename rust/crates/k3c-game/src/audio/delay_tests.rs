//! Treffer und Tode durch einen Zauber klingen mit seinem Einschlag, alle anderen sofort.

use k3c_sim::state::{Enemy, QueuedSpawn, Storm};
use serde_json::{Value, json};

use super::super::mix::Planner;
use super::super::music::MusicState;
use super::super::testutil::{effect, game_frame, menu_frame, planner, stage_world};
use crate::art::spelltime::spell_time;
use crate::view::frame::Frame;

/// Ein Bild mit den Ereignissen; zwei Spieler stehen bei 0 und 300.
fn frame(events: &[Value]) -> Frame {
    game_frame(&stage_world("day", &[0.0, 300.0]), 2, events)
}

/// Wie `frame`, bei 0 steht ein Gewitter.
fn stormy(events: &[Value]) -> Frame {
    let mut w = stage_world("day", &[0.0, 300.0]);
    w.storms.push(Storm {
        x: 0.04, // Ereignisse runden den Ort
        radius: 5.0,
        ..Storm::default()
    });
    game_frame(&w, 2, events)
}

/// Spielt das Bild und danach leere; liefert den Takt nach dem Bild, in dem `slot` klingt.
fn heard(p: &mut Planner, f: &Frame, slot: &str) -> Option<i64> {
    let mut at = (effect(p.plan(f), slot).1 > 0).then_some(0);
    for i in 1..60 {
        if effect(p.plan(&frame(&[])), slot).1 > 0 {
            assert_eq!(at, None, "{slot} klingt zweimal");
            at = Some(i);
        }
    }
    at
}

fn cast(skill: &str, x: f64, radius: f64) -> Value {
    json!({"type": "skillCast", "skill": skill, "x": x, "radius": radius})
}

/// Takt des Einschlags eines Zaubers.
#[allow(clippy::cast_possible_truncation)]
fn hit_tick(skill: &str) -> Option<i64> {
    Some((spell_time(skill).hit * 30.0).round() as i64)
}

#[test]
fn spell_victims_sound_with_the_impact() {
    let mut p = planner();
    let foe = json!({"type": "hit", "target": "enemy", "x": 303.0});
    let meteor = [
        foe.clone(),
        json!({"type": "kill", "x": 310.0}),
        json!({"type": "bossDefeated", "x": 295.0}),
        cast("meteor", 300.0, 15.0),
    ];
    for slot in ["sfx:hit", "sfx:kill", "sfx:bossFallen"] {
        assert_eq!(heard(&mut p, &frame(&meteor), slot), hit_tick("meteor"), "{slot}");
    }
    assert_eq!(
        heard(&mut p, &frame(&meteor), "sfx:skill:meteor"),
        Some(0),
        "der Zauber selbst"
    );
    let stab = [
        json!({"type": "hit", "target": "enemy", "x": 302.0}),
        cast("backstab", 300.0, 0.0),
    ];
    assert_eq!(
        heard(&mut p, &frame(&stab), "sfx:hit"),
        hit_tick("backstab"),
        "Reichweite des Stichs"
    );
    let alone = [foe, json!({"type": "bossDefeated", "x": 295.0})];
    for slot in ["sfx:hit", "sfx:bossFallen"] {
        assert_eq!(heard(&mut p, &frame(&alone), slot), Some(0), "{slot} ohne Zauber");
    }
}

// Der Meteor tötet den Boss sofort, zu sehen ist es erst beim Einschlag: Bis dahin spielt seine Musik, dann die Entwarnung.
// Eine Welle, die in dieser Zeit beginnt, hört man trotzdem gleich.
#[test]
fn all_clear_waits_for_the_impact() {
    let mut w = stage_world("day", &[0.0, 300.0]);
    let foe = |x: f64, boss: bool| Enemy {
        x,
        hp: 5.0,
        boss,
        ..Enemy::default()
    };
    let deadly = [json!({"type": "bossDefeated", "x": 302.0}), cast("meteor", 300.0, 15.0)];
    let mut p = planner();
    w.enemies = vec![foe(302.0, true)];
    p.plan(&game_frame(&w, 2, &[]));
    w.enemies.clear();
    let mut at = Some(0);
    p.plan(&game_frame(&w, 2, &deadly));
    while p.score.state == MusicState::Boss && at < Some(100) {
        p.plan(&game_frame(&w, 2, &[]));
        at = at.map(|t| t + 1);
    }
    assert_eq!((p.score.state, at), (MusicState::Clear, hit_tick("meteor")));

    let mut p = planner();
    w.enemies = vec![Enemy {
        guard: true,
        ..foe(302.0, false)
    }];
    p.plan(&game_frame(&w, 2, &[]));
    w.enemies.clear();
    p.plan(&game_frame(
        &w,
        2,
        &[json!({"type": "kill", "x": 302.0}), cast("meteor", 300.0, 15.0)],
    ));
    assert_eq!(p.score.state, MusicState::Battle, "der Meteor fliegt noch");
    w.spawn_queue = vec![QueuedSpawn::default()];
    p.plan(&game_frame(&w, 2, &[]));
    w.spawn_queue.clear();
    assert_eq!(p.score.state, MusicState::Battle, "die Welle hält die Spannung");
}

// Das Gewitter schadet in jedem Takt. Zu hören ist sein Einschlag und danach alle 0,4 s ein Treffer; wer vorher stirbt, fällt
// mit dem Einschlag. Der andere Spieler hört seine Treffer weiter alle.
#[test]
fn storm_does_not_rattle() {
    let mut p = planner();
    let foe = json!({"type": "hit", "target": "enemy", "x": 2.0});
    let (mut hits, mut far, mut kills) = (Vec::new(), 0, Vec::new());
    for i in 0..150 {
        let mut events = vec![foe.clone()];
        if i == 0 {
            events.push(cast("lightningStorm", 0.0, 5.0));
        }
        if i == 5 || i == 100 {
            events.push(json!({"type": "kill", "x": 2.0}));
        }
        let m = p.plan(&stormy(&events));
        if effect(m, "sfx:hit").1 > 0 {
            hits.push(i);
        }
        if effect(m, "sfx:kill").1 > 0 {
            kills.push(i);
        }
        let other = stormy(&[json!({"type": "hit", "target": "enemy", "x": 300.0})]);
        if i >= 140 {
            far += effect(p.plan(&other), "sfx:hit").1;
        }
    }
    assert_eq!(hits[..4], [18, 30, 42, 54], "{hits:?}");
    assert_eq!(kills, [18, 100]);
    assert_eq!(far, 10, "beim anderen Spieler");
}

// In der Pause steht das Gewitter, der Takt des Planers läuft weiter: Danach rattert es nicht. Ist es vorbei, klingt jeder
// Treffer wieder sofort.
#[test]
fn storm_survives_a_pause() {
    let mut p = planner();
    let foe = json!({"type": "hit", "target": "enemy", "x": 2.0});
    p.plan(&stormy(&[cast("lightningStorm", 0.0, 5.0), foe.clone()]));
    for _ in 0..30 {
        p.plan(&stormy(std::slice::from_ref(&foe)));
    }
    let mut pause = stormy(&[]);
    pause.paused = true;
    for _ in 0..150 {
        p.plan(&pause);
    }
    let hits = |p: &mut Planner, f: &Frame| -> i64 { (0..40).map(|_| effect(p.plan(f), "sfx:hit").1 as i64).sum() };
    assert_eq!(hits(&mut p, &stormy(std::slice::from_ref(&foe))), 3, "alle 0,4 s einer");
    assert_eq!(
        effect(p.plan(&frame(std::slice::from_ref(&foe))), "sfx:hit").1,
        0,
        "sein letzter Takt"
    );
    assert_eq!(hits(&mut p, &frame(&[foe])), 40, "das Gewitter ist vorbei");
}

// Der Meteor fliegt 1,35 s. Nach 0,2 s hält das Spiel 3 s an: Treffer, Tod und Entwarnung stehen mit dem Bild und kommen 1,15 s
// nach dem Fortsetzen. Ein Einzelschritt im Halt rückt einen Takt weiter.
#[test]
fn waiting_sounds_stand_in_the_pause() {
    for step in [0, 1] {
        let mut p = planner();
        let mut w = stage_world("day", &[0.0, 300.0]);
        w.enemies = vec![Enemy {
            x: 302.0,
            hp: 5.0,
            boss: true,
            ..Enemy::default()
        }];
        p.plan(&game_frame(&w, 2, &[]));
        let struck = [
            json!({"type": "hit", "target": "enemy", "x": 302.0}),
            json!({"type": "bossDefeated", "x": 302.0}),
            cast("meteor", 300.0, 15.0),
        ];
        p.plan(&frame(&struck));
        for _ in 0..6 {
            p.plan(&frame(&[]));
        }
        let mut pause = frame(&[]);
        (pause.paused, pause.tick) = (true, step);
        for _ in 0..90 {
            let m = p.plan(&pause);
            assert_eq!((effect(m, "sfx:hit").1, effect(m, "sfx:bossFallen").1), (0, 0));
        }
        assert_eq!(p.score.state, MusicState::Boss, "seine Musik wartet mit");
        let (mut hit, mut fallen, mut clear) = (None, None, None);
        for i in 1..60 {
            let mut f = frame(&[]);
            f.tick = step;
            let m = p.plan(&f);
            let heard = [effect(m, "sfx:hit").1 > 0, effect(m, "sfx:bossFallen").1 > 0];
            hit = hit.or(heard[0].then_some(i));
            fallen = fallen.or(heard[1].then_some(i));
            clear = clear.or((p.score.state == MusicState::Clear).then_some(i));
        }
        let at = hit_tick("meteor").map(|t| t - 6 - i64::try_from(step).unwrap());
        assert_eq!([hit, fallen, clear], [at; 3], "Einzelschritte {step}");
    }
}

// Der Zauber des einen Spielers hält nichts auf, was beim anderen, an der Burg oder in einer anderen Stufe geschieht.
#[test]
fn other_hits_stay_immediate() {
    let mut p = planner();
    for e in [
        json!({"type": "hit", "target": "enemy", "x": 304.0}),
        json!({"type": "hit", "target": "player", "x": 300.0}),
        json!({"type": "hit", "x": 300.0}),
    ] {
        let f = frame(&[cast("fireball", 300.0, 3.0), e.clone()]);
        assert_eq!(heard(&mut p, &f, "sfx:hit"), Some(0), "{e}");
    }
    let mut f = frame(&[cast("fireball", 0.0, 3.0), json!({"type": "kill", "x": 0.0})]);
    f.events[0].stage = 1;
    assert_eq!(heard(&mut p, &f, "sfx:kill"), Some(0), "andere Stufe");
}

// Nach dem Ende des Spiels schlägt im Menü nichts mehr ein.
#[test]
fn menu_forgets_waiting_sounds() {
    let mut p = planner();
    p.plan(&frame(&[cast("meteor", 0.0, 15.0), json!({"type": "kill", "x": 0.0})]));
    p.plan(&menu_frame());
    assert_eq!(heard(&mut p, &frame(&[]), "sfx:kill"), None);
}
