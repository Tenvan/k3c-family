//! Aufräumen beim Start (B-1449, AC-01).
use std::fs;
use std::path::Path;

use super::saves::Saves;
use super::testutil::{TempDir, clock};

const OLD: &str = r#"{"version":15,"campaignId":"a"}"#;
const NOW: &str = r#"{"version":16,"minor":0,"patch":0,"campaignId":"a"}"#;
const NEWER: &str = r#"{"version":17,"campaignId":"a"}"#;
const NEWER_MINOR: &str = r#"{"version":16,"minor":99,"campaignId":"a"}"#;

fn write(dir: &Path, name: &str, text: &str) {
    let path = dir.join(name);
    fs::create_dir_all(path.parent().expect("Ordner")).expect("Ordner anlegen");
    fs::write(path, text).expect("schreiben");
}

fn saves(dir: &TempDir) -> Saves {
    Saves::new(dir.path(), clock())
}

#[test]
fn start_loescht_alte_und_beschaedigte_staende_samt_sicherungen() {
    let dir = TempDir::new();
    let gone = [
        ("alt.json", OLD),
        ("backups/alt/20260101T000000Z.json", OLD),
        ("alt-2026-10-01T10-00-00Z.json", OLD),
        ("kaputt.json", "{\"version\":1"),
        ("backups/kaputt/20260101T000000Z.json", NOW),
        ("leer.json", ""),
        ("ohne-version.json", r#"{"campaignId":"a"}"#),
    ];
    let kept = [
        ("heute.json", NOW),
        ("backups/heute/20260101T000000Z.json", NOW),
        ("neuer.json", NEWER),
        ("backups/neuer/20260101T000000Z.json", OLD),
        ("neuer-minor.json", NEWER_MINOR),
        ("backups/alt/20270101T000000Z.json", NEWER),
        ("_settings.json", "{kaputt"),
        ("k3c.log", "Log"),
        ("raeume.state", "{"),
        ("notiz.txt", ""),
        ("unterordner/alt.json", OLD),
    ];
    for (name, text) in gone.iter().chain(&kept) {
        write(dir.path(), name, text);
    }
    let removed = saves(&dir).remove_unloadable();
    let names: Vec<(&str, bool)> = removed.iter().map(|r| (r.name.as_str(), r.damaged)).collect();
    let want = [
        ("alt-2026-10-01T10-00-00Z.json", false),
        ("alt.json", false),
        ("kaputt.json", true),
        ("leer.json", true),
        ("ohne-version.json", true),
    ];
    assert_eq!(names, want);
    assert!(removed.iter().all(|r| r.error.is_empty()), "{removed:?}");
    for (name, _) in gone {
        assert!(!dir.path().join(name).exists(), "{name} ist noch da");
    }
    assert!(
        !dir.path().join("backups/kaputt").exists(),
        "leerer Ordner bleibt nicht"
    );
    for (name, text) in kept {
        assert_eq!(fs::read_to_string(dir.path().join(name)).expect(name), text, "{name}");
    }
    assert!(saves(&dir).remove_unloadable().is_empty(), "zweiter Start");
}

/// Gesperrt heißt nicht beschädigt; eine festgehaltene Datei lässt sich nicht löschen und wird gemeldet.
#[cfg(windows)]
#[test]
fn gesperrte_staende_bleiben_und_fehler_brechen_nicht_ab() {
    use std::os::windows::fs::OpenOptionsExt;
    let dir = TempDir::new();
    for name in ["gesperrt.json", "nur-lesen.json", "zuletzt.json"] {
        write(dir.path(), name, OLD);
    }
    let path = dir.path().join("nur-lesen.json");
    // kein Teilen beim Lesen: Das Spiel kommt an die Datei nicht heran
    let lock = fs::OpenOptions::new()
        .read(true)
        .share_mode(0)
        .open(dir.path().join("gesperrt.json"));
    let lock = lock.expect("sperren");
    // Lesen erlaubt, Löschen nicht (kein FILE_SHARE_DELETE)
    let hold = fs::OpenOptions::new()
        .read(true)
        .share_mode(1)
        .open(&path)
        .expect("halten");
    let removed = saves(&dir).remove_unloadable();
    let got: Vec<(&str, bool)> = removed.iter().map(|r| (r.name.as_str(), r.error.is_empty())).collect();
    assert_eq!(got, [("nur-lesen.json", false), ("zuletzt.json", true)]);
    drop((lock, hold));
    assert!(path.exists() && dir.path().join("gesperrt.json").exists());
    assert!(!dir.path().join("zuletzt.json").exists());
}

#[test]
fn ohne_ordner_geschieht_nichts() {
    let dir = TempDir::new();
    let none = dir.path().join("fehlt");
    assert!(Saves::new(&none, clock()).remove_unloadable().is_empty());
    assert!(!none.exists());
}
