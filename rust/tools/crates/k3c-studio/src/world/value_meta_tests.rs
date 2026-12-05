use std::collections::BTreeSet;

use serde_json::{Value, json};

use super::world_tests::{checkout, entry, failing, fixture};
use super::{Editor, Limit, ValueEntry, ValuesView};

/// Engine, die für op values die Basis `base` meldet.
fn answering(base: Value) -> impl FnOnce(&std::path::Path) -> super::Engine {
    move |_| {
        let report = json!({"extends": "", "base": base, "overrides": {}}).to_string();
        std::sync::Arc::new(move |_| Ok(serde_json::value::RawValue::from_string(report.clone()).ok()))
    }
}

fn view() -> ValuesView {
    let base = json!({
        "buildings": {"wall": {"cost": {"wood": 7}, "buildSeconds": 3, "plain": 2, "name": "Mauer"}},
        "enemies": {"wolf": {"gold": [3, 5]}},
        "events": {"events": [{"id": "bloodMoon", "damageFactor": 1.3}, {"id": "fullMoon", "everyNights": 7}]},
        "hub": {"levels": [{}, {}, {}], "sites": [{"offsetUnits": -16, "hubLevel": 1}]},
        "waves": {"perExtraPlayer": 0.5},
    });
    checkout(answering(base)).editor.values("standard")
}

fn meta(v: &ValuesView, file: &str, path: &[&str]) -> Value {
    serde_json::to_value(&entry(v, file, path).meta).unwrap()
}

// B-1177/AC-01: Zahlenfelder tragen ihre Einheit; ohne bekannte Metadaten fehlt `meta` ganz.
#[test]
fn einheit_je_feld() {
    let v = view();
    assert_eq!(
        meta(&v, "buildings", &["wall", "cost", "wood"]),
        json!({"unit": "Holz"})
    );
    assert_eq!(
        meta(&v, "buildings", &["wall", "buildSeconds"]),
        json!({"unit": "Sekunden"})
    );
    assert_eq!(meta(&v, "enemies", &["wolf", "gold"]), json!({"unit": "Gold"}));
    for path in [["wall", "plain"], ["wall", "name"]] {
        let bare = entry(&v, "buildings", &path);
        assert!(bare.meta.is_none(), "{path:?}");
        assert!(!serde_json::to_string(bare).unwrap().contains("meta"));
    }
}

// B-1177/AC-02: Min und Max nur, wo die Engine eine Grenze prüft; Hub-Stufen aus der Basis, Hub-Breite aus den Biomen.
#[test]
fn bereich_je_feld() {
    let v = view();
    assert_eq!(meta(&v, "waves", &["perExtraPlayer"]), json!({"min": {"value": 0.0}}));
    assert_eq!(
        meta(&v, "events", &["events", "bloodMoon", "damageFactor"]),
        json!({"unit": "Faktor", "min": {"value": 0.0, "exclusive": true}})
    );
    assert_eq!(
        meta(&v, "events", &["events", "fullMoon", "everyNights"]),
        json!({"unit": "Nächte", "min": {"value": 0.0}})
    );
    assert_eq!(
        meta(&v, "hub", &["sites", "0", "hubLevel"]),
        json!({"min": {"value": 1.0}, "max": {"value": 3.0}})
    );
    let offset = entry(&v, "hub", &["sites", "0", "offsetUnits"]).meta.clone().unwrap();
    let (min, max) = (offset.min.unwrap(), offset.max.unwrap());
    assert!(min.exclusive && max.exclusive && max.value > 0.0 && min.value == -max.value);
}

// Ohne Engine bleibt die Ansicht leer wie bisher.
#[test]
fn hub_stufen_aus_dem_override_zaehlen() {
    let base = json!({"hub": {"levels": [{"x": 1}], "sites": [{"offsetUnits": -16, "hubLevel": 1}]}});
    let over = json!({"hub": {"levels": [{"x": 1}, {"x": 2}]}});
    let report = json!({"extends": "", "base": base, "overrides": over}).to_string();
    let engine = move |_: &std::path::Path| -> super::Engine {
        std::sync::Arc::new(move |_| Ok(serde_json::value::RawValue::from_string(report.clone()).ok()))
    };
    let v = checkout(engine).editor.values("standard");
    assert_eq!(meta(&v, "hub", &["sites", "0", "hubLevel"])["max"]["value"], json!(2.0));
}

#[test]
fn ohne_engine_keine_felder() {
    let f = checkout(|_| failing("k3c-game.exe fehlt"));
    assert!(f.editor.values("standard").entries.is_empty());
}

/// Ein Wert, der die Grenze verletzt: eine exklusive Grenze selbst, sonst einer jenseits davon.
fn outside(limit: Limit, direction: f64) -> f64 {
    if limit.exclusive {
        limit.value
    } else {
        limit.value + direction
    }
}

fn set(e: &Editor, field: &ValueEntry, value: f64) -> String {
    let text = if value.fract() == 0.0 {
        format!("{value:.0}")
    } else {
        value.to_string()
    };
    e.set_override("standard", &field.file, &field.path, &text).error
}

// B-1177/AC-03: Jede gemeldete Grenze ist eine der Engine: Werte jenseits davon lehnt die Spiel-EXE beim Schreiben ab,
// eine eingeschlossene Untergrenze von Wellen und Events nimmt sie an.
#[test]
fn grenzen_wie_engine() {
    let Some(f) = fixture() else { return };
    let e = &f.editor;
    let fields = e.values("standard").entries;
    let (mut checked, mut seen) = (0, BTreeSet::new());
    for field in &fields {
        let Some(meta) = &field.meta else { continue };
        // Hub-Plätze teilen sich die Grenzen je Feldname: ein Platz genügt.
        let skip = if field.file == "hub" { field.path.len() - 1 } else { 0 };
        if !seen.insert((field.file.as_str(), &field.path[skip..])) {
            continue;
        }
        for (limit, direction) in [(meta.min, -1.0), (meta.max, 1.0)] {
            let Some(limit) = limit else { continue };
            let bad = outside(limit, direction);
            let error = set(e, field, bad);
            assert!(!error.is_empty(), "{} {:?} = {bad} angenommen", field.file, field.path);
            checked += 1;
            if !limit.exclusive && field.file != "hub" {
                let error = set(e, field, limit.value);
                assert!(error.is_empty(), "{} {:?}: {error}", field.file, field.path);
                assert!(set(e, field, f64_base(field)).is_empty());
            }
        }
    }
    assert!(checked >= 15, "nur {checked} Grenzen geprüft");
}

fn f64_base(field: &ValueEntry) -> f64 {
    field.base.get().parse().unwrap()
}
