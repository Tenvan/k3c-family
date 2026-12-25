//! Die Flaschenpost ist raus (B-1389, Ansage 🧑 2026-12-24): Auch nach vielen Tagen meldet keine Stufe eine Flasche, und
//! ein Spielstand, der noch das Feld `bottle` trägt, lädt wie einer ohne.

use serde_json::{Value, json};

use super::testutil::{DT, load_island, new_island, save_json, test_data};
use super::{add_island_player, step_island};

const SAVED_AT: &str = "2026-12-25T00:00:00Z";

/// Früher lag ab Tag 3 alle vier Tage eine Flasche am Strand; bis Tag 20 wären es fünf gewesen.
#[test]
fn nach_vielen_tagen_erscheint_keine_flaschenpost() {
    let data = test_data();
    let mut isl = new_island(&data, "strand", &[0, 1]);
    for _ in 0..2 {
        add_island_player(&mut isl, 0);
    }
    let mut kinds = std::collections::BTreeSet::new();
    for _ in 0..200_000 {
        if isl.stages[0].cycle.day >= 20 {
            break;
        }
        step_island(&mut isl, &[], &data.difficulty, DT);
        for e in isl.stages.iter().flat_map(|w| &w.events) {
            kinds.extend(e.get("type").and_then(Value::as_str).map(str::to_string));
        }
    }
    assert!(isl.stages[0].cycle.day >= 20, "Tag {}", isl.stages[0].cycle.day);
    assert!(kinds.len() > 3, "die Insel meldet nichts: {kinds:?}");
    assert!(!kinds.iter().any(|k| k.contains("bottle")), "{kinds:?}");
}

/// Der Stand trägt das Feld, wie es Version 14 geschrieben hat: liegende Flasche, Markierung, Tag und Zähler.
#[test]
fn alter_stand_mit_flaschenpost_laedt_weiter() {
    let data = test_data();
    let mut isl = new_island(&data, "strand", &[0, 1]);
    let p = add_island_player(&mut isl, 0);
    isl.stages[0].players[p].gold = 61;
    let plain = save_json(&isl, SAVED_AT);
    let mut old: Value = serde_json::from_str(&plain).expect("Stand");
    old["bottle"] = json!({ "ashore": 12.0, "target": 40.0, "targetStage": 1, "lastDay": 3, "found": 2 });
    let back = load_island(&data, &old.to_string());
    assert_eq!(back.stages[0].players[0].gold, 61);
    assert_eq!(
        save_json(&back, SAVED_AT),
        save_json(&load_island(&data, &plain), SAVED_AT)
    );
}
