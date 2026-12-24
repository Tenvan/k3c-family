//! Zeiten aller Fertigkeiten, die Uhr ohne Pausen und der gemeinsame Umkreis.

use serde_json::json;

use super::*;

/// Jede aktive Fertigkeit hat Zeiten, und keine trifft, bevor sie die Hand verlässt.
#[test]
fn jede_aktive_fertigkeit_hat_zeiten() {
    let raw = Source::from_env().read(monarch::FILE).expect("Daten");
    let m = monarch::load(&raw).expect("Monarch");
    for (id, s) in &m.skills {
        let t = spell_time(id);
        assert_eq!(t.hit > 0.0, s.kind == "active", "{id}");
        assert!(t.loose <= t.hit && t.hit < 1.5, "{id}: {t:?}");
    }
}

fn frame(clock: f64, paused: bool) -> Frame {
    Frame {
        clock,
        paused,
        ..Frame::default()
    }
}

#[test]
fn uhr_steht_in_der_pause() {
    let mut c = ShowClock::default();
    assert_eq!(c.listen(&frame(10.0, false)), 0.0);
    assert!((c.listen(&frame(10.5, false)) - 0.5).abs() < 1e-9);
    for i in 1..=30 {
        assert_eq!(c.listen(&frame(10.5 + f64::from(i), true)), 0.0);
        assert_eq!(
            (c.now(), c.at(10.2 + f64::from(i))),
            (10.5, 10.5),
            "auch Zwischenbilder stehen"
        );
    }
    c.listen(&frame(40.6, false));
    assert!((c.now() - 10.6).abs() < 1e-9 && (c.at(40.55) - 10.55).abs() < 1e-9);
    c.listen(&frame(0.5, false));
    assert_eq!(c.now(), 0.5, "neues Spiel");
}

fn cast(skill: &str, radius: f64) -> SimEvent {
    let v = json!({"type": "skillCast", "skill": skill, "x": 10.0, "radius": radius});
    v.as_object().expect("Objekt").clone()
}

/// Der Stich nennt keinen Umkreis und trifft trotzdem; die Heilung trifft niemanden.
#[test]
fn stich_wartet_heilung_nicht() {
    let mut b = Blasts::default();
    b.note([cast("backstab", 0.0)].iter(), 1.0);
    assert!((b.wait(11.8, 0.0, 1.0) - spell_time("backstab").hit).abs() < 1e-9);
    assert_eq!(b.wait(13.0, 0.0, 1.0), 0.0);
    assert!(b.wait(13.0, 1.6, 1.0) > 0.0, "gestreute Beute");
    b.note([cast("heal", 0.0)].iter(), 1.1);
    assert!(b.is_empty(), "der Stich trifft nur in seinem Frame");
}

/// Ein Gewitter trifft ab dem Wirken in jedem Takt; bis zum ersten Blitz wartet alles auf ihn.
#[test]
fn gewitter_haelt_bis_zum_ersten_blitz() {
    let hit = spell_time("lightningStorm").hit;
    let mut b = Blasts::default();
    b.note([cast("lightningStorm", 5.0)].iter(), 1.0);
    b.note([].iter(), 1.2);
    assert!((b.wait(14.0, 0.0, 1.2) - (hit - 0.2)).abs() < 1e-9);
    b.note([].iter(), 1.0 + hit);
    assert!(b.is_empty());
}

#[test]
fn andere_welt_wird_erkannt() {
    let mut w = World {
        time: 100.0,
        ..World::default()
    };
    let f = Frame::default();
    let mut s = Seen::of(&w, &f);
    w.time = 100.1;
    assert!(!s.changed(&w, &f));
    w.time = 40.0;
    assert!(s.changed(&w, &f) && !s.changed(&w, &f), "geladen");
    w.seed = "neu".into();
    assert!(s.changed(&w, &f), "Filmschnitt");
}
