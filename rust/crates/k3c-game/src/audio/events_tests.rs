//! Port von `native/k3c-game/audio/events_test.go` (plus Register-Tests aus `atlas_test.go`/`klang_test.go`-Umfeld).

use std::collections::BTreeMap;

use serde_json::json;

use k3c_sim::state::{Player, World};

use super::duck::{DEFAULT_DUCK, DuckWindow, duck_gain, extend_duck};
use super::events::*;
use super::register::{DEFAULT_MIXING, Register, SKILL_FALLBACK, SkillInfo, parse_register};
use super::testutil::real_register;
use crate::view::frame::{CueKind, Event};

/// Jede Menü-Aktion und ihr Klang. Karte und Skill-Menü schließen mit derselben Taste wie jedes Menü (B, Esc) und klingen so.
const MENU: [(CueKind, &str); 9] = [
    (CueKind::Move, "sfx:uiSelect"),
    (CueKind::Confirm, "sfx:uiConfirm"),
    (CueKind::Back, "sfx:uiBack"),
    (CueKind::Denied, "sfx:uiDenied"),
    (CueKind::Pause, "sfx:uiPause"),
    (CueKind::Resume, "sfx:uiResume"),
    (CueKind::ChartOpened, "sfx:uiConfirm"),
    (CueKind::ChartShut, "sfx:uiBack"),
    (CueKind::SkillsShut, "sfx:uiBack"),
];

/// Die Effekt-Slots, die das Spiel aus den nativen Tabellen abspielt: Ereignisse und Menü-Klänge.
fn effect_slots() -> BTreeMap<String, String> {
    let mut slots = BTreeMap::new();
    for (kind, _) in MENU {
        slots.insert(format!("cue:{kind:?}"), cue_slot(kind).to_string());
    }
    for (name, c) in EVENT_CUES {
        slots.insert(name.to_string(), c.slot.to_string());
    }
    slots
}

/// Nennt sortiert jeden Eintrag aus slots (Name → Slot), dessen Slot leer ist oder in files keine Datei hat.
pub(super) fn missing_files(slots: &BTreeMap<String, String>, files: &BTreeMap<String, String>) -> Vec<String> {
    slots
        .iter()
        .filter(|(_, slot)| slot.is_empty() || files.get(*slot).is_none_or(|f| f.is_empty()))
        .map(|(name, slot)| format!("{name} → {slot}"))
        .collect()
}

// AC-01: Jeder Slot aus EVENT_CUES hat eine Datei im Register; global (Warnung) sind genau die vier Warn-Ereignisse.
#[test]
fn event_cues_have_files() {
    assert!(!EVENT_CUES.is_empty());
    let missing = missing_files(&effect_slots(), &real_register().effects);
    assert!(missing.is_empty(), "Slots ohne Datei im Register: {missing:?}");
    let warn = ["bossSpawned", "dusk", "wave", "castleFallen"];
    for (name, c) in EVENT_CUES {
        assert_eq!(c.global, warn.contains(&name), "{name}");
    }
}

// AC-02: Fehlt einem Slot die Datei im Register, nennt die Prüfung genau diesen Eintrag.
#[test]
pub(super) fn missing_files_names_slot() {
    let mut files = real_register().effects;
    files.remove(event_cue("hit").unwrap().slot);
    assert_eq!(missing_files(&effect_slots(), &files), ["hit → sfx:hit"]);
    let leer = BTreeMap::from([("leer".to_string(), String::new())]);
    assert_eq!(missing_files(&leer, &files).len(), 1, "leerer Slot nicht gemeldet");
}

// B-1386/AC-01: Jede Menü-Aktion klingt, die sechs Grund-Aktionen je anders; Meldungen ohne Bedienung bleiben still.
#[test]
fn every_menu_action_has_its_sound() {
    for (kind, slot) in MENU {
        assert_eq!(cue_slot(kind), slot, "{kind:?}");
        assert!(is_ui(slot), "{slot}");
    }
    let own: std::collections::BTreeSet<&str> = MENU[..6].iter().map(|(_, slot)| *slot).collect();
    assert_eq!(own.len(), 6, "zwei Aktionen klingen gleich: {own:?}");
    use CueKind::*;
    for k in [
        Joined,
        Left,
        Saved,
        SaveFailed,
        Error,
        DeviceConnected,
        DeviceLost,
        Rebound,
    ] {
        assert_eq!(cue_slot(k), "", "Cue {k:?} klingt, erwartet still");
    }
}

// B-1386/AC-01: Kein Menüklang und keine seiner Fassungen spielt eine alte 8-Bit-Datei, alle kommen aus `tools/soundpaint`.
#[test]
fn menu_sounds_are_the_painted_ones() {
    let files = real_register().effects;
    let mut seen = 0;
    for (slot, file) in files.iter().filter(|(slot, _)| is_ui(slot)) {
        let base = slot.split(':').take(2).collect::<Vec<_>>().join(":");
        assert!(MENU.iter().any(|(_, s)| *s == base), "{slot} spielt niemand");
        assert!(file.starts_with("audio/selbst-erzeugt-ui-"), "{slot} spielt {file}");
        seen += 1;
    }
    assert_eq!(seen, 10, "sechs Klänge, der Zeiger in fünf Fassungen");
}

/// Klang eines Ereignisses beim Planer, ohne Gerät.
fn heard(data: serde_json::Value) -> Vec<String> {
    let e = Event {
        data: data.as_object().unwrap().clone(),
        ..Event::default()
    };
    let f = crate::view::frame::Frame {
        events: vec![e],
        ..Default::default()
    };
    let mut p = super::mix::Planner::new(std::sync::Arc::new(real_register()));
    p.plan(&f).effects.iter().map(|r| r.slot.to_string()).collect()
}

// B-1430/AC-02, B-1485: Jede Handlung mit Münzen klingt anders, auch der Wurf auf den Boden; alle Klänge sind da.
#[test]
fn every_coin_action_has_its_own_sound() {
    let cases = [
        (json!({"type": "coinPickup", "player": 0}), "sfx:coin"),
        (json!({"type": "coinDrop", "player": 0, "x": 3.0}), "sfx:coinDrop"),
        (json!({"type": "coinGive", "player": 0, "to": "site"}), "sfx:coinPay"),
        (
            json!({"type": "coinGive", "player": 0, "to": "recruit"}),
            "sfx:coinRecruit",
        ),
        (json!({"type": "coinGive", "player": 0, "to": "offer"}), "sfx:coinGive"),
        (
            json!({"type": "coinGive", "player": 0, "to": "merchant"}),
            "sfx:coinGive",
        ),
        (json!({"type": "mountBought", "player": 0}), "sfx:coinPile"),
    ];
    let files = real_register().effects;
    for (data, slot) in cases {
        assert_eq!(heard(data.clone()), [slot], "{data}");
        assert!(files[slot].starts_with("audio/selbst-erzeugt-muenze"), "{slot}");
    }
}

// B-1554: Banner aufnehmen, Banner ablegen und der Angriffsruf klingen, jedes für sich.
#[test]
fn banner_and_attack_call_are_heard() {
    let events = [
        (
            json!({"type": "bannerTaken", "player": 0, "side": 1}),
            "sfx:bannerTaken",
        ),
        (json!({"type": "bannerReturned", "player": 0}), "sfx:bannerBack"),
        (
            json!({"type": "attackOrdered", "side": 1, "groups": 2}),
            "sfx:attackCall",
        ),
    ];
    let files = real_register().effects;
    let mut own = std::collections::BTreeSet::new();
    for (data, slot) in events {
        assert_eq!(heard(data), [slot]);
        assert!(own.insert(files[slot].clone()), "{slot} teilt sich seine Datei");
    }
}

// Volles Schiff: das Klopfen „Abgelehnt“ statt der Warnglocke, nur in der Nähe zu hören.
#[test]
fn a_full_ship_knocks_like_a_refusal() {
    let c = event_cue("cargoFull").expect("Klang");
    assert_eq!((c.slot, c.global), (cue_slot(CueKind::Denied), false));
}

// Skill-Klang: jeder aktive Skill hat seinen eigenen, ohne ihn gilt die Linie; passive still, unbekannte Linie → gemeinsamer Slot.
#[test]
fn skill_slot() {
    let reg = real_register();
    let cases = [
        ("fireball", Some("sfx:skill:fireball")),
        ("taunt", Some("sfx:skill:taunt")),
        ("heal", Some("sfx:skill:heal")),
        ("backstab", Some("sfx:skill:backstab")),
        ("armorAura", None),
        ("gibtsnicht", None),
    ];
    for (id, want) in cases {
        assert_eq!(reg.skill_slot(id).as_deref(), want, "{id}");
    }
    let info = |kind: &str, line: &str| SkillInfo {
        kind: kind.into(),
        line: line.into(),
    };
    let r = Register {
        effects: BTreeMap::from([("sfx:skill:x".to_string(), "f".to_string())]),
        skills: BTreeMap::from([
            ("a".to_string(), info("active", "neu")),
            ("x".to_string(), info("passive", "")),
        ]),
        ..Register::default()
    };
    assert_eq!(r.skill_slot("a").as_deref(), Some(SKILL_FALLBACK));
    assert_eq!(r.skill_slot("x").as_deref(), Some("sfx:skill:x"));
}

// Dämpfung: im Bild 1, am Rand 0,5, nach einer Breite 0; Warnung und ohne Ort 1.
#[test]
fn attenuation_cases() {
    let ears = [Ear {
        center: 0.0,
        span: 40.0,
    }];
    let cases = [
        (10.0, true, false, 1.0),
        (20.4, true, false, EDGE_GAIN * (1.0 - 0.4 / 40.0)),
        (60.0, true, false, EDGE_GAIN * (1.0 - 40.0 / 40.0)),
        (100.0, true, false, 0.0),
        (100.0, true, true, 1.0),
        (100.0, false, false, 1.0),
    ];
    for (x, has_x, global, want) in cases {
        let got = attenuation(x, has_x, &ears, global);
        assert!((got - want).abs() <= 1e-9, "x={x}: {got}, erwartet {want}");
    }
    let two = [
        Ear {
            center: 0.0,
            span: 40.0,
        },
        Ear {
            center: 200.0,
            span: 40.0,
        },
    ];
    assert_eq!(attenuation(200.0, true, &two, false), 1.0, "das lauteste Ohr gilt");
    assert_eq!(attenuation(500.0, true, &[], false), 1.0, "ohne Ohr keine Dämpfung");
}

#[test]
fn event_x_and_night_gain() {
    let w = World {
        players: vec![Player {
            index: 1,
            x: 42.0,
            ..Player::default()
        }],
        ..World::default()
    };
    let ev = |v: serde_json::Value| Event {
        data: v.as_object().unwrap().clone(),
        ..Event::default()
    };
    let cases = [
        (json!({"type": "hit", "x": 3.5}), 3.5, true),
        (json!({"type": "crownFallen", "player": 1}), 42.0, true),
        (json!({"type": "crownFallen", "player": 7}), 0.0, false),
        (json!({"type": "dusk"}), 0.0, false),
    ];
    for (data, x, ok) in cases {
        assert_eq!(event_x(&ev(data.clone()), Some(&w)), (x, ok), "{data}");
    }
    assert_eq!(night_gain("night"), NIGHT_GAIN_VAL);
    assert_eq!(night_gain("dawn"), 1.0, "Nacht leise, sonst voll");
}

#[test]
fn riding_needs_living_moving_monarch() {
    let p = |vx: f64| Player {
        vx,
        ..Player::default()
    };
    assert!(riding(Some(&p(-RIDE_MIN_SPEED))));
    assert!(!riding(Some(&p(0.1))));
    assert!(!riding(None));
}

#[test]
fn register_defaults_and_errors() {
    let monarch = br#"{"skills":{}}"#;
    let r = parse_register(br#"{"slots":[]}"#, monarch).expect("ohne mischung");
    assert_eq!(r.mixing(), DEFAULT_MIXING);
    assert_eq!(Register::default().mixing(), DEFAULT_MIXING);
    let bad =
        br#"{"mischung":{"effekte":2,"musik":1,"duckPegel":0.3,"duckAnstieg":1,"duckHalten":1,"duckAbklingen":1}}"#;
    let e = parse_register(bad, monarch).unwrap_err();
    assert_eq!(e, "❌ data/sounds.json › mischung: effekte 2 / musik 1 nicht in (0, 1]");
    assert!(
        parse_register(b"x", monarch)
            .unwrap_err()
            .starts_with("❌ data/sounds.json: ")
    );
    let real = real_register();
    assert_ne!(real.mix, super::register::Mixing::ZERO);
    assert!(!real.music.is_empty() && !real.effects.is_empty());
}

#[test]
fn duck_gain_ramps_and_extends() {
    let w = extend_duck(&DuckWindow::default(), 10.0, DEFAULT_DUCK);
    assert_eq!(duck_gain(9.0, &w), 1.0);
    assert!((duck_gain(10.0 + DEFAULT_DUCK.attack, &w) - DEFAULT_DUCK.level).abs() < 1e-9);
    let w2 = extend_duck(&w, 10.5, DEFAULT_DUCK);
    assert_eq!(w2.start, w.start, "laufende Absenkung wird verlängert");
    assert!(w2.end > w.end);
    assert_eq!(duck_gain(w2.end + DEFAULT_DUCK.release + 0.1, &w2), 1.0);
}

// B-1418: Der Versuch am Schwert im Stein klingt je nach Ausgang, beide Klänge haben eine Datei.
#[test]
fn schwertzug_klingt_nach_seinem_ausgang() {
    let pull = |won: bool| {
        let data = serde_json::json!({"type": "swordPull", "won": won, "x": 1});
        let data = data.as_object().unwrap().clone();
        pull_slot(&Event {
            data,
            ..Event::default()
        })
    };
    assert_ne!(pull(true), pull(false));
    let files = real_register().effects;
    assert!(files.contains_key(pull(true)) && files.contains_key(pull(false)));
}
