use super::settings::{SETTINGS_FILE, save_settings, settings_json};
use super::testutil::{TempDir, test_session};
use crate::view::session::Session as _;
use crate::view::settings::default_settings;

// Die Leistungsanzeige (B-816) überlebt Speichern und Laden.
#[test]
fn settings_stats_persist() {
    let dir = TempDir::new();
    let mut s = test_session(&dir);
    let mut want = default_settings();
    want.stats = true;
    s.set_settings(want.clone()).expect("speichern");
    assert_eq!(test_session(&dir).settings(), want);
}

// Alte Dateien laden weiter: mit der Fluss-Fassung, die es nicht mehr gibt (NW14), und ohne die neueren Felder. Beim
// nächsten Speichern fällt das alte Feld weg.
#[test]
fn settings_old_file_with_river() {
    let dir = TempDir::new();
    let path = dir.path().join(SETTINGS_FILE);
    for river in ["shader", "tiles", "lava"] {
        std::fs::write(&path, format!(r#"{{"music":0.5,"river":"{river}","stats":true}}"#)).expect("schreiben");
        let mut s = test_session(&dir);
        let got = s.settings();
        assert!(got.music == 0.5 && got.stats, "{river}: {got:?}");
        s.set_settings(got).expect("speichern");
        let raw = std::fs::read_to_string(&path).expect("Datei");
        assert!(!raw.contains("river"), "{raw}");
    }
    std::fs::write(&path, r#"{"music":0.5}"#).expect("schreiben");
    let got = test_session(&dir).settings();
    assert!(got.music == 0.5 && !got.stats, "alte Datei: {got:?}");
}

// Blitze, Anleitung und „Anleitung gesehen“ (B-809, AC-07, AC-09) überleben Speichern und einen Neustart der Session;
// eine alte Datei ohne die Felder lässt Blitze und Anleitung an und nichts gesehen.
#[test]
fn settings_guide_flashes_persist() {
    let dir = TempDir::new();
    let mut want = default_settings();
    (want.flashes_off, want.guide_off, want.guide_seen) = (true, true, 0b110);
    test_session(&dir).set_settings(want.clone()).expect("speichern");
    assert_eq!(test_session(&dir).settings(), want, "nach Neustart");
    std::fs::write(dir.path().join(SETTINGS_FILE), r#"{"music":0.5}"#).expect("schreiben");
    let got = test_session(&dir).settings();
    assert!(
        !got.flashes_off && !got.guide_off && got.guide_seen == 0,
        "alte Datei: {got:?}"
    );
}

// B-1339: Der abgeschaltete Startfilm bleibt gespeichert; ohne das Feld läuft er, und unberührt steht es nicht in der Datei.
#[test]
fn settings_film_persists() {
    let dir = TempDir::new();
    let mut want = default_settings();
    test_session(&dir).set_settings(want.clone()).expect("speichern");
    let raw = std::fs::read_to_string(dir.path().join(SETTINGS_FILE)).unwrap_or_default();
    assert!(!raw.contains("film"), "Feld ohne Änderung: {raw}");
    want.film_off = true;
    test_session(&dir).set_settings(want.clone()).expect("speichern");
    assert_eq!(test_session(&dir).settings(), want, "nach Neustart");
}

// AC-02: Die Datei liegt im Format von Go (Feldnamen, Reihenfolge, ganze Zahlen ohne „.0“); die Texte stammen aus einem
// Lauf von `saveSettings` in Go.
#[test]
fn settings_file_format_like_go() {
    let dir = TempDir::new();
    let path = dir.path().join(SETTINGS_FILE);
    save_settings(&path, &default_settings()).expect("speichern");
    // Nur der Standard der Tastatur weicht ab: Pfeiltasten (B-1337)
    let want = GO_DEFAULT.replace("wasd", "pfeile");
    assert_eq!(std::fs::read_to_string(&path).expect("Datei"), want);
    let mut s = default_settings();
    (s.dev_mode, s.music, s.flashes_off, s.guide_seen) = (true, 0.5, true, 6);
    (s.controls[0], s.controls[1]) = ("gamepad".to_string(), "pfeile".to_string());
    s.stress.factor = 1.5;
    s.window = "vollbild".to_string();
    save_settings(&path, &s).expect("speichern");
    // Die Fluss-Fassung aus Go gibt es nicht mehr (NW14)
    let want = GO_CUSTOM.replace("  \"river\": \"tiles\",\n", "");
    assert_eq!(std::fs::read_to_string(&path).expect("Datei"), want);
}

// Eine Datei aus Go lädt: alle Felder kommen zurück, die Fluss-Fassung stört nicht.
#[test]
fn settings_go_file_loads() {
    let dir = TempDir::new();
    std::fs::write(dir.path().join(SETTINGS_FILE), GO_CUSTOM).expect("schreiben");
    let got = test_session(&dir).settings();
    assert_eq!(got.music, 0.5);
    assert_eq!((got.window.as_str(), got.guide_seen), ("vollbild", 6));
    assert!(got.flashes_off && !got.guide_off && got.dev_mode);
    assert_eq!(
        (got.controls[0].as_str(), got.controls[1].as_str()),
        ("gamepad", "pfeile")
    );
    assert_eq!(got.stress.factor, 1.5);
    assert_eq!(settings_json(&got).stress.map(|s| s.waves), Some(5));
}

const GO_DEFAULT: &str = r#"{
  "music": 1,
  "effects": 1,
  "window": "",
  "language": "de",
  "stats": false,
  "flashes": true,
  "guide": true,
  "guideSeen": 0,
  "controls": [
    "wasd",
    "gamepad"
  ],
  "stress": {
    "id": "",
    "players": 1,
    "depth": 0,
    "seed": 0,
    "enemies": 10,
    "growth": "linear",
    "factor": 5,
    "build": 0,
    "troops": 0,
    "timescale": 1,
    "waves": 5,
    "minutes": 0,
    "enemy": "goblin",
    "troop": "archer",
    "pure": false
  }
}"#;

const GO_CUSTOM: &str = r#"{
  "music": 0.5,
  "effects": 1,
  "window": "vollbild",
  "language": "de",
  "river": "tiles",
  "stats": false,
  "flashes": false,
  "guide": true,
  "guideSeen": 6,
  "controls": [
    "gamepad",
    "pfeile"
  ],
  "devMode": true,
  "stress": {
    "id": "",
    "players": 1,
    "depth": 0,
    "seed": 0,
    "enemies": 10,
    "growth": "linear",
    "factor": 1.5,
    "build": 0,
    "troops": 0,
    "timescale": 1,
    "waves": 5,
    "minutes": 0,
    "enemy": "goblin",
    "troop": "archer",
    "pure": false
  }
}"#;

// B-1477 AC-03: Die Musik-Häufigkeit überlebt Speichern und Laden.
#[test]
fn settings_music_pace_persists() {
    let dir = TempDir::new();
    for pace in [1, 2, 0] {
        let mut want = default_settings();
        want.music_pace = pace;
        test_session(&dir).set_settings(want.clone()).expect("speichern");
        assert_eq!(test_session(&dir).settings(), want, "Stufe {pace}");
    }
}
