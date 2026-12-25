//! Port von `native/k3c-game/hud/icons_test.go`.

use super::icons::*;
use super::values::{RESOURCE_ORDER, StockKey};
use k3c_data::hub::Stock;

/// AC-01 (B-890): Jeder Rohstoff der Sim (Felder von `Stock`) hat ein Icon; jedes Icon der Pause steht
/// in der Stückliste der gemalten Grafik.
#[test]
fn every_resource_has_icon() {
    // Alle fünf Felder von Stock, mit Wert, damit auch `omitempty`-Felder in der JSON-Sicht stehen.
    let Stock {
        wood,
        stone,
        copper,
        iron,
        crystal,
    } = Stock::default();
    let all = Stock {
        wood: wood + 1,
        stone: stone + 1,
        copper: copper + 1,
        iron: iron + 1,
        crystal: crystal + 1,
    };
    let json = serde_json::to_value(&all).expect("Stock als JSON");
    let tags: Vec<&String> = json.as_object().expect("Objekt").keys().collect();
    assert_eq!(
        tags.len(),
        RESOURCE_ORDER.len(),
        "Stock hat {} Rohstoffe, HUD kennt {}",
        tags.len(),
        RESOURCE_ORDER.len()
    );
    for r in RESOURCE_ORDER {
        assert!(tags.iter().any(|t| *t == r), "Rohstoff {r} fehlt in Stock");
        assert!(!resource_icon(r).is_empty(), "Rohstoff {r}: kein Icon");
    }
    for (i, (r, _)) in RESOURCE_ICONS.iter().enumerate() {
        assert_eq!(RESOURCE_ORDER[i], *r, "Reihenfolge");
    }
    let pieces = crate::art::complete::wanted();
    for a in RESOURCE_ICONS.iter().map(|(_, a)| *a).chain([GOLD_ICON]) {
        assert!(pieces.contains(a), "{a} fehlt in der Stückliste");
    }
}

fn key(primary: &str, stock: [i64; 5], max: i64) -> StockKey {
    StockKey {
        primary: primary.to_string(),
        stock,
        max,
    }
}

fn part(res: &'static str, text: &str, full: bool) -> StockPart {
    StockPart {
        res,
        text: text.to_string(),
        full,
    }
}

/// AC-02 (B-890): Die Vorrats-Anzeige hat je Rohstoff mit Vorrat (oder dem Primärrohstoff) Icon und Zahl statt Namen;
/// ein volles Lager ist markiert.
#[test]
fn stock_parts_zeigt_icon_und_zahl() {
    let mut got = Vec::new();
    stock_parts(&mut got, &key("stone", [12, 0, 0, 3, 0], 12));
    let want = [
        part("wood", "12", true),
        part("stone", "0", false),
        part("iron", "3", false),
    ];
    assert_eq!(got, want);
    stock_parts(&mut got, &key("stone", [12, 0, 0, 0, 0], 0));
    assert_eq!(
        got,
        [part("wood", "12", false), part("stone", "0", false)],
        "ohne Maximum"
    );
}
