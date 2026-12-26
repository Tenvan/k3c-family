//! Format-Prüfung (B-1014, AC-03): Ein Raum legt einen Stand an, rechnet ein paar Takte, speichert und lädt neu; der
//! JSON-Baum aller Stufen ist danach gleich. Der Vergleich ist der eigene JSON-Diff aus `save_tests.rs` (`k3c-room` hängt
//! nicht an `k3c-det`). Die eingefrorenen Stände `testdata/saves` laden nur ohne native Regeln (Tests in `k3c-sim`).
use serde_json::Value;

use super::Options;
use super::save_tests::diff;
use super::save_testutil::{create_with, logged, new_save};
use super::testutil::{manager, peer, ticks};

/// Die Fixture `testdata/saves/v<version>/familie.json`.
fn fixture(version: u32) -> Vec<u8> {
    let path = format!(
        "{}/../../../testdata/saves/v{version}/familie.json",
        env!("CARGO_MANIFEST_DIR")
    );
    std::fs::read(&path).unwrap_or_else(|e| panic!("{path}: {e}"))
}

/// Legt einen Raum aus `data` an, rechnet `n` Takte (0: keine) und speichert; die Antwort ist die neue Datei.
fn run_and_save(data: &[u8], n: usize, what: &str) -> Vec<u8> {
    let (mut m, _) = manager();
    m.store.data.insert("familie".into(), data.to_vec());
    let (code, _xi) = create_with(&mut m, "xbox", 1, "familie", false, Options::default());
    ticks(&mut m, &code, n);
    assert_eq!(
        m.with_room(&code, |r, env| r.save_now(env).is_ok()),
        Some(true),
        "{what}: Speichern"
    );
    m.store.data["familie"].clone()
}

/// Der JSON-Baum aller Stufen des Stands `data`.
fn stages_of(data: &[u8], what: &str) -> Value {
    let (m, _) = manager();
    serde_json::to_value(&m.load_in(data).expect(what).stages).expect("Stufen")
}

// Einen Stand laden und speichern: gleicher Zustands-Baum. Dazu 20 Takte gerechnet: Speichern und Laden ist ein Fixpunkt
// (zweites Speichern ergibt dieselben Bytes und denselben Baum). Der Zustand einer laufenden Insel gleicht dem geladenen
// nicht in jedem Feld (z. B. `payCooldown` ist Laufzeit, kein Teil des Stands), darum vergleicht die Prüfung nach dem
// Rechnen die zwei Speicherungen miteinander.
#[test]
fn spielstand_rundlauf() {
    for age in [0, 400] {
        let raw = new_save(age);
        let what = format!("nach {age} Takten");
        let saved = run_and_save(&raw, 0, &what);
        let (before, after) = (stages_of(&raw, &what), stages_of(&saved, &what));
        assert_eq!(
            diff("stages", &before, &after),
            "",
            "{what}: Zustand nach Speichern und Laden"
        );

        let first = run_and_save(&raw, 20, &what);
        let second = run_and_save(&first, 0, &what);
        assert_eq!(first, second, "{what}: zweites Speichern weicht ab");
        let (a, b) = (stages_of(&first, &what), stages_of(&second, &what));
        assert_eq!(
            diff("stages", &a, &b),
            "",
            "{what}: Zustand nach 20 Takten, Speichern und Laden"
        );
    }
}

// B-1448, B-1449: Stände der Versionen 1 bis 14 lehnt der Raum mit einer Meldung ab, ihre Datei bleibt, wie sie ist.
#[test]
fn aeltere_versionen_lehnt_der_raum_ab() {
    for version in 1..=14 {
        let raw = fixture(version);
        let (mut m, _) = manager();
        m.store.data.insert("familie".into(), raw.clone());
        let (p, _i) = peer(1);
        let err = m.create("xbox", p, "familie", false, 0, &[0], Options::default());
        let err = err.expect_err("alter Stand").to_string();
        assert!(err.contains("älteren Spielversion"), "v{version}: {err}");
        assert!(
            logged(&m, "🚫 Spielstand nicht geladen"),
            "v{version}: {:?}",
            m.log.lines
        );
        assert_eq!(m.store.data["familie"], raw, "v{version}: Datei");
        assert!(m.rooms.is_empty(), "v{version}: kein Raum");
    }
}
