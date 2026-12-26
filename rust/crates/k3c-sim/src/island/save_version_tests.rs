//! Major, Minor und Patch der Spielstände (B-1449).
use serde_json::{Map, Value, json};

use super::save_version::{SaveAge, save_age, upgrade_with};
use super::testutil::{load_go, must_island, save_json, test_data, try_load};
use super::{NATIVE_SAVE_MINOR, NATIVE_SAVE_PATCH, NATIVE_SAVE_VERSION};

/// Zwei Beispiele, die nur in dieser Reihenfolge gelingen: Das zweite rechnet mit dem Feld, das das erste anlegt.
fn first(m: &mut Map<String, Value>) {
    let old = m.remove("alt").expect("Feld des Stands 16.0");
    m.insert("mitte".into(), old);
}

fn second(m: &mut Map<String, Value>) {
    let mid = m
        .remove("mitte")
        .and_then(|v| v.as_i64())
        .expect("Feld des Stands 16.1");
    m.insert("neu".into(), json!(mid * 2));
}

/// AC-02: Spiel 16.2.0, Stand 16.0.3: erst auf 16.1, dann auf 16.2.
#[test]
fn aeltere_minor_version_durchlaeuft_alle_anpassungen_der_reihe_nach() {
    let up = |v: Value| upgrade_with(v, &[first, second]);
    let got = up(json!({"version": 16, "patch": 3, "alt": 5})).expect("16.0.3");
    assert_eq!(got, json!({"version": 16, "minor": 2, "patch": 3, "neu": 10}));
    let got = up(json!({"version": 16, "minor": 1, "mitte": 5})).expect("16.1.0");
    assert_eq!(
        got,
        json!({"version": 16, "minor": 2, "neu": 10}),
        "nur der letzte Schritt"
    );
    let same = json!({"version": 16, "minor": 2, "patch": 9, "neu": 1});
    assert_eq!(up(same.clone()).expect("16.2.9"), same, "Patch ändert nichts");
    let err = up(json!({"version": 16, "minor": 3})).expect_err("16.3").to_string();
    assert!(err.contains("neueren Spielversion (16.3)"), "{err}");
}

/// AC-02: Jeder native Stand trägt alle drei Stellen; eine andere Patch-Version lädt denselben Stand, eine neuere Minor nicht.
#[test]
fn patch_laedt_unveraendert_neuere_minor_nicht() {
    let data = test_data();
    let raw = save_json(&must_island(&data, "version", &[0, 1]), "x");
    let head: Value = serde_json::from_str(&raw).expect("JSON");
    let parts = [&head["version"], &head["minor"], &head["patch"]];
    assert_eq!(parts, [NATIVE_SAVE_VERSION, NATIVE_SAVE_MINOR, NATIVE_SAVE_PATCH]);
    let with = |key: &str, v: i64| {
        let mut m = head.clone();
        m[key] = json!(v);
        m.to_string()
    };
    let loaded = try_load(&data, &with("patch", NATIVE_SAVE_PATCH + 7)).expect("andere Patch-Version");
    assert_eq!(save_json(&loaded, "x"), raw);
    let Err(err) = try_load(&data, &with("minor", NATIVE_SAVE_MINOR + 1)) else {
        panic!("eine neuere Minor-Version lädt");
    };
    assert!(err.to_string().contains("neueren Spielversion"), "{err}");
}

#[test]
fn einordnung_eines_stands_beim_start() {
    let cases = [
        ("{", SaveAge::Damaged),
        ("", SaveAge::Damaged),
        ("[]", SaveAge::Damaged),
        (r#"{"campaignId":"a"}"#, SaveAge::Damaged),
        (r#"{"version":null}"#, SaveAge::Damaged),
        (r#"{"version":1}"#, SaveAge::Older),
        (r#"{"version":15,"minor":9}"#, SaveAge::Older),
        (r#"{"version":16}"#, SaveAge::Current),
        (r#"{"version":16,"patch":9}"#, SaveAge::Current),
        (r#"{"version":16,"minor":99}"#, SaveAge::Newer),
        (r#"{"version":16,"minor":"x"}"#, SaveAge::Newer),
        (r#"{"version":17}"#, SaveAge::Newer),
        (r#"{"version":"17.0.0"}"#, SaveAge::Newer),
    ];
    for (raw, want) in cases {
        assert_eq!(save_age(raw.as_bytes()), want, "{raw}");
    }
}

/// AC-03: Alle eingefrorenen Stände laden ohne native Regeln; mit ihnen sind sie zu alt.
#[test]
fn alle_eingefrorenen_staende_laden_wie_bisher() {
    let data = test_data();
    for version in 1..=14 {
        let raw = super::save_tests::fixture(version);
        let isl = load_go(&data, &raw);
        assert!(!isl.stages.is_empty() && !isl.players().is_empty(), "Version {version}");
        assert_eq!(save_age(raw.as_bytes()), SaveAge::Older, "Version {version}");
        assert!(try_load(&data, &raw).is_err(), "Version {version} mit nativen Regeln");
    }
}
