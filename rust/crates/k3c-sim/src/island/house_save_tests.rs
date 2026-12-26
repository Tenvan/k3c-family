//! B-1437 AC-02, AC-03, B-1448: Häuser über Speichern und Laden; ältere Stände lehnt das Spiel ab.

use super::super::house_testutil::*;
use super::*;
use crate::island::testutil::*;
use crate::island::{ISLAND_SAVE_VERSION, NATIVE_SAVE_VERSION};
use crate::state::common::destroy_site;

const WHEN: &str = "2026-01-01T00:00:00Z";

/// Der Rundlauf: gleiche Orte, gleiche fehlende Häuser, gleicher Text beim zweiten Speichern.
fn round(isl: &Island) -> Island {
    let data = test_data();
    let text = save_json(isl, WHEN);
    let loaded = load_island(&data, &text);
    for (a, b) in isl.stages.iter().zip(&loaded.stages) {
        assert_eq!(standing(a), standing(b));
        assert_eq!(a.parked, b.parked);
    }
    assert_eq!(save_json(&loaded, WHEN), text);
    loaded
}

/// Regale, Aufträge am Arbeitsplatz und Häuser ohne Platz kommen über Speichern und Laden.
#[test]
fn haeuser_mit_regal_und_ohne_platz_ueber_den_spielstand() {
    let mut isl = island();
    for w in &mut isl.stages {
        w.hub_level = 3;
        for ids in both_sides(w, "wall") {
            build(w, *ids.last().expect("Mauern"));
        }
        settle(w);
    }
    let w = &mut isl.stages[0];
    let shop = house(w, "workshop", -1.0).expect("Werkstatt").id;
    w.site_mut(shop).expect("Werkstatt").hammers = 2;
    let loaded = round(&isl);
    let s = house(&loaded.stages[0], "workshop", -1.0).expect("Werkstatt");
    assert_eq!(
        (s.state.as_str(), s.level, s.hammers),
        ("built", isl.stages[0].site(shop).expect("W").level, 2)
    );
}

/// B-1437 AC-03: Wer nachts zwischen gefallener Mauer und Morgen speichert, findet die Häuser unverändert; am Morgen rücken
/// sie auch nach dem Laden.
#[test]
fn nachts_nach_gefallener_mauer_gespeichert() {
    let mut isl = island();
    let w = &mut isl.stages[1];
    w.hub_level = 2;
    let walls = plots(w, "wall", 1.0);
    let outer = *walls.last().expect("Mauern");
    build(w, walls[0]);
    build(w, outer);
    settle(w);
    let before = standing(w);
    destroy_site(w, outer);
    settle(w);
    let mut loaded = round(&isl);
    let w = &mut loaded.stages[1];
    assert_eq!(standing(w), before);
    w.fallen.clear(); // wie `dawn_break`
    settle(w);
    assert_ne!(standing(w), before);
}

/// Alte Stände (vor B-1448) lädt das Spiel nicht: deutsche Meldung, kein Absturz.
#[test]
fn aeltere_staende_werden_abgelehnt() {
    let data = test_data();
    let text = save_json(&island(), WHEN);
    let now = format!("\"version\":{NATIVE_SAVE_VERSION}");
    let compact: serde_json::Value = serde_json::from_str(&text).expect("JSON");
    let compact = compact.to_string();
    assert!(
        compact.contains(&now),
        "neue Stände tragen Version {NATIVE_SAVE_VERSION}"
    );
    let old = compact.replacen(&now, &format!("\"version\":{ISLAND_SAVE_VERSION}"), 1);
    let err = try_load(&data, &old).expect_err("abgelehnt").to_string();
    assert!(err.contains("älteren Spielversion"), "{err}");
}
