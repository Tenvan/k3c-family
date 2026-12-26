//! Start des Spiels mit unladbaren Spielständen (B-1449, AC-01).
use std::fs;

use super::testutil::{TWO_DEVICES, TempDir, test_session};
use crate::view::session::Session as _;

#[test]
fn start_raeumt_auf_und_die_sitzung_laeuft_weiter() {
    let dir = TempDir::new();
    let files = [
        ("alt.json", r#"{"version":15,"campaignId":"a"}"#),
        ("kaputt.json", "{"),
        ("neuer.json", r#"{"version":17,"campaignId":"a"}"#),
        ("_settings.json", "{kaputt"),
    ];
    for (name, text) in files {
        fs::write(dir.path().join(name), text).expect("schreiben");
    }
    let mut s = test_session(&dir);
    let there = |name: &str| dir.path().join(name).exists();
    assert!(files.iter().all(|(n, _)| there(n)), "das Öffnen allein löscht nichts");
    s.remove_unloadable_saves();
    assert!(!there("alt.json") && !there("kaputt.json"));
    for (name, text) in &files[2..] {
        assert_eq!(fs::read_to_string(dir.path().join(name)).expect(name), *text);
    }
    let err = s.load("neuer", &TWO_DEVICES).expect_err("neuere Version");
    assert!(!err.to_string().is_empty() && there("neuer.json"), "{err}");
    s.close_game().expect("das Hauptmenü bleibt bedienbar");
}
