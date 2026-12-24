//! Sturz nur für gemalte Gegner, die wirklich gefallen sind; ein Zauber fällt sie erst, wenn er einschlägt.

use k3c_data::look::with_profile;
use serde_json::json;

use super::super::gestures::gestures_tests::{actors, frame, world};
use super::*;
use crate::art::spelltime::spell_time;

#[test]
fn gefallene_gehen_zu_boden_und_vergehen() {
    with_profile("k2c", || {
        let mut a = actors();
        a.listen(&frame(
            1.0,
            &world(0.0, &[(7, "greed", false, 10.0), (8, "greed", false, 14.0)]),
            &[],
        ));
        let kill = json!({"type": "kill", "kind": "greed", "x": 10.1});
        a.listen(&frame(1.1, &world(0.0, &[]), &[kill]));
        assert_eq!(a.fallen.len(), 1, "der zweite lief davon");
        assert!((a.fallen[0].x - 10.0).abs() < 1e-9 && a.fallen[0].fg.pose.hold);
        assert!(a.figs.keys().all(|k| k.class != Class::Enemy));
        a.listen(&frame(2.0, &world(0.0, &[]), &[]));
        assert!((a.fallen[0].fg.alpha - 1.0).abs() < 1e-9, "erst liegt er da");
        a.listen(&frame(2.5, &world(0.0, &[]), &[]));
        let alpha = a.fallen[0].fg.alpha;
        assert!(alpha > 0.0 && alpha < 1.0, "dann vergeht er: {alpha}");
        a.listen(&frame(3.0, &world(0.0, &[]), &[]));
        assert!(a.fallen.is_empty());
    });
}

/// Befund 22: Bosse melden `bossDefeated` und gehen trotzdem zu Boden.
#[test]
fn haeuptling_geht_zu_boden() {
    with_profile("k2c", || {
        let mut a = actors();
        a.listen(&frame(1.0, &world(0.0, &[(9, "forestChieftain", true, 5.0)]), &[]));
        let end = json!({"type": "bossDefeated", "boss": "forestChieftain", "x": 5.0});
        a.listen(&frame(1.1, &world(0.0, &[]), &[end]));
        assert_eq!(a.fallen.len(), 1);
        let fg = &a.fallen[0].fg;
        assert_eq!(
            (fg.look.asset.as_str(), fg.pose.anim.as_str()),
            ("bosse/wald-haeuptling", ANIM_DEATH)
        );
    });
}

/// Trifft ein Zauber, steht der Gegner bis zum Einschlag; wer außerhalb des Zaubers fällt, fällt sofort.
#[test]
fn zauber_faellt_erst_beim_einschlag() {
    with_profile("k2c", || {
        let mut a = actors();
        a.listen(&frame(
            1.0,
            &world(0.0, &[(7, "greed", false, 10.0), (8, "greed", false, 30.0)]),
            &[],
        ));
        let events = [
            json!({"type": "kill", "kind": "greed", "x": 10.0}),
            json!({"type": "kill", "kind": "greed", "x": 30.0}),
            json!({"type": "skillCast", "from": 1, "skill": "meteor", "x": 11.0, "radius": 4.0}),
        ];
        a.listen(&frame(1.1, &world(0.0, &[]), &events));
        let anims = |a: &Actors| a.fallen.iter().map(|d| d.fg.pose.anim.clone()).collect::<Vec<_>>();
        assert_eq!(anims(&a), [ANIM_IDLE, ANIM_DEATH]);
        a.listen(&frame(1.1 + spell_time("meteor").hit - 0.05, &world(0.0, &[]), &[]));
        assert_eq!(anims(&a)[0], ANIM_IDLE, "der Meteor fliegt noch");
        a.listen(&frame(1.1 + spell_time("meteor").hit + 0.01, &world(0.0, &[]), &[]));
        assert_eq!(anims(&a)[0], ANIM_DEATH);
        assert!((a.fallen[0].fg.alpha - 1.0).abs() < 1e-9);
    });
}

/// Befund 27: Lädt jemand einen Stand oder beginnt neu, liegt dort niemand aus dem alten Spiel.
#[test]
fn neue_welt_beginnt_ohne_gefallene() {
    with_profile("k2c", || {
        let fall = |a: &mut Actors| {
            let mut w = world(0.0, &[(7, "greed", false, 10.0)]);
            (w.seed, w.time) = ("alt".into(), 100.0);
            a.listen(&frame(1.0, &w, &[]));
            (w.enemies, w.time) = (Vec::new(), 100.1);
            a.listen(&frame(1.1, &w, &[json!({"type": "kill", "x": 10.0})]));
            assert_eq!(a.fallen.len(), 1);
            w
        };
        let mut a = actors();
        let mut w = fall(&mut a);
        w.time = 100.2;
        a.listen(&frame(1.2, &w, &[]));
        assert_eq!(a.fallen.len(), 1, "dasselbe Spiel läuft weiter");
        w.time = 40.0;
        a.listen(&frame(1.3, &w, &[]));
        assert!(a.fallen.is_empty(), "früherer Stand geladen");
        let mut a = actors();
        let mut w = fall(&mut a);
        w.seed = "neu".into();
        a.listen(&frame(1.2, &w, &[]));
        assert!(a.fallen.is_empty(), "neue Welt");
        let mut a = actors();
        fall(&mut a);
        a.listen(&Frame {
            clock: 1.2,
            ..Frame::default()
        });
        assert!(a.fallen.is_empty(), "Menü ohne Stufen");
    });
}

/// Todesblitze halten den gemeinsamen Abstand (`art::flashes`), bei „Blitze aus“ leuchtet keiner voll.
#[test]
fn todesblitz_bleibt_gezaehmt() {
    let glows = |calm: bool| {
        with_profile("k2c", || {
            let mut a = actors();
            let foes: Vec<_> = (0..5).map(|i| (7 + i, "greed", false, 10.0 + 4.0 * i as f64)).collect();
            a.listen(&frame(1.0, &world(0.0, &foes), &[]));
            let kill = |i: usize| json!({"type": "kill", "kind": "greed", "x": 10.0 + 4.0 * i as f64});
            let mut out = Vec::new();
            for i in 0..5 {
                // vier Stürze alle 0,2 s, der fünfte später
                let at = if i < 4 { 1.1 + 0.2 * i as f64 } else { 2.15 };
                let mut f = frame(at, &world(0.0, &foes[i + 1..]), &[kill(i)]);
                f.settings.flashes_off = calm;
                a.listen(&f);
                out.push(a.fallen.last().expect("Gefallener").glow);
            }
            out
        })
    };
    assert_eq!(glows(false), [1.0, 0.25, 1.0, 0.25, 1.0]);
    assert_eq!(glows(true), [0.25; 5]);
}

/// Der Stich nennt keinen Umkreis; sein Opfer fällt trotzdem erst, wenn die Klinge trifft.
#[test]
fn stich_faellt_erst_mit_der_klinge() {
    with_profile("k2c", || {
        let mut a = actors();
        a.listen(&frame(1.0, &world(0.0, &[(7, "greed", false, 1.8)]), &[]));
        let events = [
            json!({"type": "kill", "kind": "greed", "x": 1.8}),
            json!({"type": "skillCast", "from": 1, "skill": "backstab", "x": 0.0, "radius": 0.0}),
        ];
        a.listen(&frame(1.1, &world(0.0, &[]), &events));
        assert_eq!(a.fallen[0].fg.pose.anim, ANIM_IDLE);
        a.listen(&frame(1.11 + spell_time("backstab").hit, &world(0.0, &[]), &[]));
        assert_eq!(a.fallen[0].fg.pose.anim, ANIM_DEATH);
    });
}

/// Das Gewitter schadet ab dem Wirken; wer vor dem ersten Blitz stirbt, fällt mit ihm.
#[test]
fn gewitter_faellt_erst_mit_dem_blitz() {
    with_profile("k2c", || {
        let mut a = actors();
        let foe = world(0.0, &[(7, "greed", false, 10.0)]);
        let cast = json!({"type": "skillCast", "from": 1, "skill": "lightningStorm", "x": 11.0, "radius": 5.0});
        a.listen(&frame(1.0, &foe, &[cast]));
        a.listen(&frame(1.2, &world(0.0, &[]), &[json!({"type": "kill", "x": 10.0})]));
        let from = a.fallen[0].from - a.now;
        assert!((from - (spell_time("lightningStorm").hit - 0.2)).abs() < 1e-9, "{from}");
        assert_eq!(a.fallen[0].fg.pose.anim, ANIM_IDLE);
    });
}

/// Pause zwischen Wirken und Einschlag: Der Gegner steht danach nur noch die Restzeit.
#[test]
fn sturz_steht_in_der_pause() {
    with_profile("k2c", || {
        let mut a = actors();
        a.listen(&frame(1.0, &world(0.0, &[(7, "greed", false, 10.0)]), &[]));
        let events = [
            json!({"type": "kill", "x": 10.0}),
            json!({"type": "skillCast", "from": 1, "skill": "meteor", "x": 11.0, "radius": 4.0}),
        ];
        a.listen(&frame(1.1, &world(0.0, &[]), &events));
        for i in 1..90 {
            let mut f = frame(1.1 + f64::from(i) / 30.0, &world(0.0, &[]), &[]);
            f.paused = true;
            a.listen(&f);
            assert_eq!(a.fallen[0].fg.pose.anim, ANIM_IDLE);
        }
        let end = 1.1 + 89.0 / 30.0 + spell_time("meteor").hit;
        a.listen(&frame(end - 0.05, &world(0.0, &[]), &[]));
        assert_eq!(a.fallen[0].fg.pose.anim, ANIM_IDLE);
        a.listen(&frame(end + 0.01, &world(0.0, &[]), &[]));
        assert_eq!(a.fallen[0].fg.pose.anim, ANIM_DEATH);
    });
}

/// Hat eben ein Zauber oder Treffer aus `fx` geblitzt, stirbt der Gegner gedämpft; danach ist das Kontingent wieder frei.
#[test]
fn todesblitz_teilt_das_kontingent() {
    with_profile("k2c", || {
        let mut a = actors();
        let fx = a.flashes.clone();
        a.listen(&frame(
            1.0,
            &world(0.0, &[(7, "greed", false, 10.0), (8, "greed", false, 14.0)]),
            &[],
        ));
        assert!(fx.join(0, a.time.now()));
        a.listen(&frame(
            1.2,
            &world(0.0, &[(8, "greed", false, 14.0)]),
            &[json!({"type": "kill", "x": 10.0})],
        ));
        a.listen(&frame(1.5, &world(0.0, &[]), &[json!({"type": "kill", "x": 14.0})]));
        let glow: Vec<f32> = a.fallen.iter().map(|d| d.glow).collect();
        assert_eq!(glow, [0.25, 1.0]);
        assert!(
            !fx.join(0, a.time.now() + 0.2),
            "der Todesblitz sperrt auch den nächsten Zauber"
        );
    });
}
