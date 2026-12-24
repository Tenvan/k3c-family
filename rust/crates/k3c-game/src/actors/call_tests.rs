//! Rufe der Bosse: Der Höhepunkt fällt auf die Beschwörung, der Boss steht dabei und holt danach ohne Sprung auf.

use k3c_data::look::with_profile;
use k3c_sim::boss::abilities::SHARD_SPEED;
use k3c_sim::state::{AreaStrike, Windup, World};

use super::super::foes::foes_tests::{HIT, SHOUT, actors, foe, of};
use super::super::gestures::gestures_tests::{frame, world};
use super::*;
use crate::actors::anim::{ANIM_ATTACK, ANIM_IDLE};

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
fn wurf_und_neue_phase() {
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
    });
}

/// Ausholen (B-1370): Die Bewegung beginnt sofort und erreicht ihren Treffermoment mit dem Ende der Ausholzeit; der Miniboss
/// ruft, der Endboss schlägt.
#[test]
fn ausholen_landet_im_treffer() {
    with_profile("k2c", || {
        for (kind, hp, anim) in [("trollKing", 100.0, CALL), ("caveColossus", 50.0, ANIM_ATTACK)] {
            let mut w = boss(kind, 5.0, 0.0);
            w.enemies[0].hp = hp;
            let mut a = after_entrance(&w);
            let wind = |left: f64| {
                let mut w = w.clone();
                w.enemies[0].aoe_in = 6.0;
                w.enemies[0].windup = Some(Windup {
                    x: 5.0,
                    r: 3.0,
                    left,
                    ..Windup::default()
                });
                w
            };
            a.listen(&frame(1.1, &wind(0.7), &[]));
            let start = foe(&a).pose.clone();
            assert_eq!(start.anim, anim, "{kind}");
            a.listen(&frame(1.4, &wind(0.4), &[]));
            let fg = foe(&a);
            assert_eq!(fg.pose.start, start.start, "{kind}: läuft weiter");
            let w = fg.wind.expect("Ausholen");
            assert!(
                (w.until - 0.7).abs() < 1e-9 && (w.at(0.7) - w.hit).abs() < 1e-9,
                "{kind}: {w:?}"
            );
            assert!(w.at(0.3) > w.at(0.0) && w.at(0.3) < w.hit, "{kind}: holt aus");
            assert!(fg.pose.dur > 0.7, "{kind}: {}", fg.pose.dur);
        }
    });
}

/// Der Boss `kind`, der bei `left` Sekunden Restzeit zum Bodenschlag ausholt.
fn winding(kind: &str, hp: f64, left: f64) -> World {
    let mut w = boss(kind, 5.0, 6.0);
    w.enemies[0].hp = hp;
    w.enemies[0].windup = Some(Windup {
        x: 5.0,
        r: 3.0,
        left,
        ..Windup::default()
    });
    w
}

/// Derselbe Boss, bevor er ausholt: So tritt er auf.
fn calm(kind: &str, hp: f64) -> World {
    let mut w = winding(kind, hp, 0.0);
    w.enemies[0].windup = None;
    w
}

/// Betäubung hält das Ausholen an: Die Bewegung bleibt vor dem Treffermoment stehen und läuft danach weiter.
#[test]
fn betaeubung_haelt_die_bewegung_an() {
    with_profile("k2c", || {
        for (kind, hp) in [("trollKing", 100.0), ("caveColossus", 50.0)] {
            let mut a = after_entrance(&calm(kind, hp));
            a.listen(&frame(1.1, &winding(kind, hp, 0.7), &[]));
            a.listen(&frame(1.3, &winding(kind, hp, 0.5), &[]));
            let time = |a: &Actors| a.now - foe(a).pose.start;
            let before = time(&a);
            for i in 1..=20 {
                a.listen(&frame(1.3 + of(i) / 10.0, &winding(kind, hp, 0.5), &[]));
                assert!((time(&a) - before).abs() < 1e-6, "{kind}: steht, {}", time(&a));
            }
            a.listen(&frame(3.4, &winding(kind, hp, 0.4), &[]));
            let fg = foe(&a);
            let wind = fg.wind.expect("Ausholen");
            assert!(
                (wind.start - fg.pose.start).abs() < 1e-9 && fg.pose.running(a.now),
                "{kind}"
            );
            assert!(
                (wind.until - time(&a) - 0.4).abs() < 1e-6,
                "{kind}: Treffer mit dem Schaden"
            );
        }
    });
}

/// Der Endboss greift gleich nach dem Bodenschlag an: Sein Nachschwung wird nicht abgeschnitten.
#[test]
fn hieb_nach_dem_bodenschlag_wartet_auf_den_nachschwung() {
    with_profile("k2c", || {
        let mut a = after_entrance(&calm("caveColossus", 50.0));
        a.listen(&frame(1.1, &winding("caveColossus", 50.0, 0.7), &[]));
        a.listen(&frame(1.75, &winding("caveColossus", 50.0, 0.05), &[]));
        let start = foe(&a).pose.start;
        let mut hit = boss("caveColossus", 5.0, 5.9);
        (hit.enemies[0].hp, hit.enemies[0].cooldown) = (50.0, 1.0);
        a.listen(&frame(1.83, &hit, &[]));
        let fg = foe(&a);
        assert!(
            fg.pose.anim == ANIM_ATTACK && (fg.pose.start - start).abs() < 1e-9,
            "läuft weiter"
        );
    });
}

/// Der Splitter-Titan wirft, sobald die Restzeit die Flugzeit ist: Dann steht seine Figur im Treffermoment.
#[test]
fn wurf_landet_beim_abwurf() {
    with_profile("k2c", || {
        let mut w = boss("shardTitan", 5.0, 0.0);
        w.enemies[0].traits = vec!["ranged".into()];
        let mut a = after_entrance(&w);
        w.enemies[0].cooldown = 2.0;
        w.enemies[0].windup = Some(Windup {
            x: 11.0,
            r: 2.0,
            left: 0.7,
            ability: AreaStrike::ShardThrow,
            ..Windup::default()
        });
        a.listen(&frame(1.1, &w, &[]));
        let fg = foe(&a);
        assert_eq!(fg.pose.anim, ANIM_ATTACK);
        let swing = fg.wind.expect("Ausholen");
        assert!((swing.until - (0.7 - 6.0 / SHARD_SPEED)).abs() < 1e-9, "{swing:?}");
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
