//! Rufe der Bosse: Der Höhepunkt fällt auf die Beschwörung, der Boss steht dabei und holt danach ohne Sprung auf.

use k3c_data::look::with_profile;
use k3c_sim::state::World;

use super::super::foes::foes_tests::{HIT, SHOUT, actors, foe, of};
use super::super::gestures::gestures_tests::{frame, world};
use super::*;
use crate::actors::anim::ANIM_IDLE;

fn boss(kind: &str, x: f64, wait: f64) -> World {
    let mut w = world(0.0, &[(9, kind, true, x)]);
    (w.enemies[0].hp, w.enemies[0].max_hp, w.enemies[0].aoe_in) = (100.0, 100.0, wait);
    w
}

#[test]
fn faehigkeit_folgt_der_phase() {
    let a = actors();
    let powers = &a.cat.as_ref().expect("Katalog").powers;
    let at = |kind: &str, hp: f64| {
        let e = Enemy {
            hp,
            max_hp: 100.0,
            ..Enemy::default()
        };
        active(&powers[kind], &e)
    };
    assert_eq!(at("caveColossus", 100.0), Some(Power::Summon));
    assert_eq!(at("caveColossus", 59.0), Some(Power::Blow));
    assert_eq!(
        at("caveColossus", 10.0),
        Some(Power::Blow),
        "die letzte Phase ist nur schneller"
    );
    assert_eq!(at("smeltTitan", 50.0), Some(Power::Trail));
    let mini = ["trollKing", "ratQueen", "lavaGolem", "shardTitan"].map(|k| at(k, 50.0));
    let want = [Some(Power::Slam), Some(Power::Summon), Some(Power::Trail), None];
    assert_eq!(mini, want);
}

/// Figuren, in denen der Boss schon da ist und seinen Auftritt hinter sich hat.
fn after_entrance(w: &World) -> Actors {
    let mut a = actors();
    a.listen(&frame(0.9, w, &[]));
    assert_eq!(foe(&a).pose.anim, CALL, "beim Erscheinen ruft er");
    assert_eq!(foe(&a).entry, Some(0.0));
    for fg in a.figs.values_mut().filter(|f| f.pose.anim == CALL) {
        fg.pose = Default::default();
        fg.pose.anim = ANIM_IDLE.into();
        fg.caller.last = None;
        fg.caller.halt = None;
    }
    a
}

/// Er holt vorher aus: Wenn die Wartezeit abgelaufen ist, steht die Bewegung auf ihrem Höhepunkt.
#[test]
fn beschwoeren_beginnt_vor_den_helfern() {
    with_profile("k2c", || {
        let mut a = after_entrance(&boss("caveColossus", 5.0, SHOUT + 0.2));
        a.listen(&frame(1.1, &boss("caveColossus", 5.0, SHOUT + 0.1), &[]));
        assert_eq!(foe(&a).pose.anim, ANIM_IDLE);
        a.listen(&frame(1.25, &boss("caveColossus", 5.0, SHOUT - 0.05), &[]));
        let fg = foe(&a);
        assert_eq!(fg.pose.anim, CALL);
        let peak = a.now + (SHOUT - 0.05) - fg.pose.start + fg.entry.expect("Einstieg");
        assert!((peak - SHOUT).abs() < 1e-9, "{peak}");
        // Ein Schlag unterbricht den Ruf nicht
        let mut w = boss("caveColossus", 5.0, SHOUT - 0.15);
        w.enemies[0].cooldown = 1.0;
        a.listen(&frame(1.35, &w, &[]));
        assert_eq!(foe(&a).pose.anim, CALL);
    });
}

#[test]
fn schlag_wurf_und_neue_phase() {
    with_profile("k2c", || {
        let after = |kind: &str, hp: f64| {
            let mut a = after_entrance(&boss(kind, 5.0, 0.0));
            let mut w = boss(kind, 5.0, 2.0);
            w.enemies[0].traits = vec!["ranged".into()];
            (w.enemies[0].hp, w.enemies[0].cooldown) = (hp, 2.0);
            a.listen(&frame(1.1, &w, &[]));
            let fg = foe(&a);
            (fg.pose.anim.clone(), fg.entry.expect("Einstieg"))
        };
        let close = |(anim, entry): (String, f64), want: &str, at: f64| {
            assert!(anim == want && (entry - at).abs() < 1e-9, "{anim} ab {entry}");
        };
        close(after("shardTitan", 100.0), ANIM_ATTACK, HIT - 0.05);
        close(after("trollKing", 100.0), CALL, SHOUT - 0.11);
        close(after("caveColossus", 50.0), CALL, 0.0);
        // Schon in der zweiten Phase: Der Flächenschlag ist der Angriff
        let mut w = boss("caveColossus", 5.0, 1.0);
        w.enemies[0].hp = 50.0;
        let mut a = after_entrance(&w);
        w.enemies[0].aoe_in = 6.0;
        a.listen(&frame(1.0, &w, &[]));
        assert_eq!(foe(&a).pose.anim, ANIM_ATTACK);
        assert!((foe(&a).entry.expect("Einstieg") - (HIT - 0.11)).abs() < 1e-9);
    });
}

/// Die Spur liegt jede Sekunde neu, gerufen wird nur ab und zu.
#[test]
fn flammenspur_ruft_nicht_dauernd() {
    with_profile("k2c", || {
        let mut a = after_entrance(&boss("lavaGolem", 5.0, 1.0));
        let mut calls = 0;
        for i in 0..100 {
            let wait = 1.0 - of(i % 10) / 10.0;
            let was = a.figs.values().any(|f| f.pose.anim == CALL);
            a.listen(&frame(1.0 + of(i) / 10.0, &boss("lavaGolem", 5.0, wait), &[]));
            calls += usize::from(!was && foe(&a).pose.anim == CALL);
        }
        assert_eq!(calls, 2, "in zehn Sekunden");
    });
}

/// Beim Ruf steht der gehende Boss im Bild still und geht danach stetig weiter, bis er wieder an seinem Ort ist.
#[test]
fn boss_steht_beim_ruf_und_holt_auf() {
    with_profile("k2c", || {
        let mut a = after_entrance(&boss("ratQueen", 40.0, 2.0));
        let (step, speed) = (1.0 / 30.0, 2.0);
        let mut drawn: Option<f64> = None;
        let mut held = 0;
        for i in 0..240 {
            let t = of(i) * step;
            let x = 40.0 - speed * t;
            a.listen(&frame(1.0 + t, &boss("ratQueen", x, 2.0 - t), &[]));
            // Zwischenbilder laufen vom letzten Takt bis zu diesem
            for part in [0.25, 0.5, 0.75, 1.0] {
                let at = foe(&a).place(x + speed * step * (1.0 - part));
                if let Some(old) = drawn {
                    let way = old - at;
                    let most = speed * step * 0.25 * CATCH_UP + 1e-6;
                    assert!((-1e-6..=most).contains(&way), "Takt {i}: Sprung um {way}");
                    held += usize::from(way.abs() < 1e-9);
                }
                drawn = Some(at);
            }
        }
        assert!(held > 60, "steht beim Ruf: {held}");
        let last = foe(&a);
        assert!(last.caller.halt.is_none() && (last.place(last.x) - last.x).abs() < 1e-9);
    });
}
