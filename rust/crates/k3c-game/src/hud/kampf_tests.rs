//! Port von `native/k3c-game/hud/kampf_test.go`: Boss-Leiste und Event-Banner. Die zwei Radar-Tests der Datei
//! (`TestRadarMarker`, `TestRadarAusschnittUndGroesse`) prüfen `radar.rs` und stehen seit RU20.3 in `radar_tests.rs`
//! (`radar_marker`, `radar_ausschnitt_und_groesse`).

use super::data::{boss_names, boss_names_en};
use super::kampf::*;
use k3c_sim::state::{ActiveEvent, Enemy, Merchant};

fn end_boss(hp: f64, max_hp: f64, phase: i64) -> Enemy {
    Enemy {
        id: 7,
        kind: "crystalHeartWarden".to_string(),
        boss: true,
        hp,
        max_hp,
        phase,
        ..Default::default()
    }
}

fn enemy(id: i64, kind: &str, boss: bool, hp: f64, max_hp: f64) -> Enemy {
    Enemy {
        id,
        kind: kind.to_string(),
        boss,
        hp,
        max_hp,
        ..Default::default()
    }
}

#[test]
fn boss_leiste() {
    let goblin = enemy(1, "goblin", false, 10.0, 10.0);
    let b = boss_bar("de", &[goblin.clone(), end_boss(50.0, 100.0, 2)], 0.0);
    let want = BossView {
        ok: true,
        id: 7,
        share: 0.5,
        name: "Kristallherz-Wächter".to_string(),
        phase: "Phase 2 von 3".to_string(),
    };
    assert_eq!(b, want, "Endboss");
    for (hp, max_hp, want) in [(0.0, 100.0, 0.0), (100.0, 100.0, 1.0), (50.0, 0.0, 0.0)] {
        assert_eq!(
            boss_bar("de", &[end_boss(hp, max_hp, 1)], 0.0).share,
            want,
            "Anteil {hp}/{max_hp}"
        );
    }
    let mini = enemy(3, "goblinLeader", true, 10.0, 10.0);
    assert_eq!(
        boss_bar("de", &[mini.clone(), end_boss(1.0, 1.0, 1)], 0.0).id,
        7,
        "Endboss vor Miniboss"
    );
    let got = boss_bar("de", std::slice::from_ref(&mini), 0.0);
    let want = BossView {
        ok: true,
        id: 3,
        share: 1.0,
        name: "Goblin-Anführer".to_string(),
        phase: String::new(),
    };
    assert_eq!(got, want, "Miniboss ohne Phase");
    assert_eq!(
        boss_bar("de", &[enemy(0, "neu", true, 0.0, 0.0)], 0.0).name,
        "neu",
        "unbekannter Boss"
    );
    let got = boss_bar("en", &[end_boss(1.0, 2.0, 2)], 0.0);
    assert!(
        got.name == "Crystal Heart Warden" && got.phase == "Phase 2 of 3",
        "englisch: {got:?}"
    );
    assert!(
        !boss_bar("de", &[goblin], 0.0).ok && !boss_bar("de", &[], 0.0).ok,
        "ohne Boss keine Leiste"
    );
    assert_eq!(boss_title(&b), "Kristallherz-Wächter  ·  Phase 2 von 3", "Titel");
}

#[test]
fn event_banner_texte() {
    let ev = |id: &str, left: f64| ActiveEvent {
        id: id.to_string(),
        seconds_left: left,
    };
    let raid = Merchant {
        resource: "wood".to_string(),
        leaves: 3,
        raid: true,
        ..Default::default()
    };
    let calm = Merchant {
        resource: "wood".to_string(),
        ..Default::default()
    };
    let banner = |events: &[ActiveEvent], speed: f64, m: Option<&Merchant>| {
        event_banner(&new_events_key("de", events, speed, m))
    };
    let cases = [
        (
            "ein Event",
            banner(&[ev("fullMoon", 90.0)], 1.0, None),
            "Vollmond  ·  1:30",
        ),
        (
            "Zeitraffer",
            banner(&[ev("bloodMoon", 120.0)], 2.0, None),
            "Blutmond  ·  1:00",
        ),
        (
            "zwei",
            banner(&[ev("fullMoon", 61.0), ev("bloodMoon", 61.0)], 1.0, None),
            "Vollmond  ·  1:01\nBlutmond  ·  1:01",
        ),
        ("Überfall", banner(&[], 1.0, Some(&raid)), "Händler-Überfall"),
        ("unbekannt", banner(&[ev("neu", 5.0)], 1.0, None), "neu  ·  0:05"),
        ("keins", banner(&[], 1.0, Some(&calm)), ""),
    ];
    for (name, got, want) in cases {
        assert_eq!(got, want, "{name}");
    }
}

/// B-993, B-1323: Der Bossname kommt aus bosses.json, deutsch aus `name`, englisch aus `nameEn`.
#[test]
fn boss_name_aus_den_werten() {
    let e = enemy(9, "forestChieftain", true, 10.0, 10.0);
    assert_eq!(boss_bar("de", std::slice::from_ref(&e), 0.0).name, "Wald-Häuptling");
    assert_eq!(boss_bar("en", &[e], 0.0).name, "Forest Chieftain");
    let mini = enemy(8, "goblinLeader", true, 10.0, 10.0);
    assert_eq!(boss_bar("en", &[mini], 0.0).name, "Goblin Leader");
}

/// B-1419: Der Miniboss an der Mauer geht vor dem freiwilligen Endboss im Bau, der Endboss der Insel vor dem Miniboss.
#[test]
fn freiwilliger_endboss_steht_hinten_an() {
    let side = Enemy {
        side: true,
        ..enemy(5, "forestChieftain", true, 10.0, 10.0)
    };
    let mini = enemy(3, "goblinLeader", true, 10.0, 10.0);
    for all in [[side.clone(), mini.clone()], [mini, side.clone()]] {
        assert_eq!(boss_bar("de", &all, 0.0).id, 3);
    }
    assert_eq!(boss_bar("de", std::slice::from_ref(&side), 0.0).id, 5, "allein");
    assert_eq!(boss_bar("de", &[side, end_boss(1.0, 1.0, 1)], 0.0).id, 7);
}

/// B-1419 (🧑 2026-12-24): In jeder Bildhälfte steht zuerst der Boss, der dem Monarchen dort nah ist; ein ferner freiwilliger
/// Endboss verdrängt keinen anderen.
#[test]
fn der_boss_beim_monarchen_steht_oben() {
    let at = |x: f64, e: Enemy| Enemy { x, ..e };
    let side = Enemy {
        side: true,
        ..enemy(5, "forestChieftain", true, 10.0, 10.0)
    };
    let mini = enemy(3, "goblinLeader", true, 10.0, 10.0);
    let all = [at(100.0, mini.clone()), at(400.0, side.clone())];
    let of = |all: &[Enemy], x: f64| boss_bar("de", all, x).id;
    assert_eq!((of(&all, 95.0), of(&all, 390.0)), (3, 5), "zwei Monarchen, zwei Balken");
    assert_eq!(of(&all, 250.0), 3, "keiner nah: der Angreifer");
    let both = [at(100.0, mini), at(120.0, side.clone())];
    assert_eq!(
        (of(&both, 105.0), of(&both, 118.0)),
        (3, 3),
        "beide nah: kein Hin und Her"
    );
    let deep = [at(400.0, end_boss(1.0, 1.0, 1)), at(100.0, side)];
    assert_eq!((of(&deep, 250.0), of(&deep, 110.0)), (7, 5));
}

/// B-1323: Jeder Boss hat einen englischen Namen, und er unterscheidet sich vom deutschen.
#[test]
fn jeder_boss_hat_einen_englischen_namen() {
    for (id, de) in boss_names() {
        let en = boss_display_name("en", id);
        assert!(boss_names_en().contains_key(id), "{id} ohne nameEn");
        assert_ne!(&en, de, "{id}: englischer Name gleich dem deutschen");
    }
}
