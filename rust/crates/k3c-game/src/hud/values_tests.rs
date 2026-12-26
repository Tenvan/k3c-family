//! Tests zu `values.rs` (Port von `values_test.go`).

use super::values::*;
use crate::props::pending::{Economy, HubUpgrade};
use k3c_data::hub::Stock;
use k3c_sim::state::{CycleInfo, Merchant, Travel};
use std::cell::Cell;

fn check(cases: &[(&str, String, &str)]) {
    for (name, got, want) in cases {
        assert_eq!(got, want, "{name}");
    }
}

fn cycle(phase: &str, day: i64, left: f64) -> CycleInfo {
    CycleInfo {
        phase: phase.to_string(),
        day,
        seconds_left: left,
        ..CycleInfo::default()
    }
}

#[test]
fn uhr_und_zeit() {
    let clock = |lang, c: CycleInfo, speed| clock_text(&new_clock_key(lang, &c, speed, None));
    check(&[
        ("m:ss", format_time(90.0), "1:30"),
        ("aufgerundet", format_time(60.2), "1:01"),
        ("nie negativ", format_time(-3.0), "0:00"),
        (
            "Tag",
            clock("de", cycle("day", 2, 125.0), 1.0),
            "Tag 2  ·  Dämmerung in 2:05",
        ),
        (
            "Zeitraffer",
            clock("de", cycle("night", 1, 120.0), 2.0),
            "Nacht 1  ·  Morgen in 1:00",
        ),
        (
            "englisch",
            clock("en", cycle("dawn", 3, 61.0), 1.0),
            "Day 3  ·  Sunrise in 1:01",
        ),
    ]);
}

/// Die Pause nennt Gold und Maximum.
#[test]
fn gold_mit_maximum() {
    let k = GoldKey {
        lang: "de".into(),
        gold: 12,
        max: 30,
    };
    check(&[("Gold/Maximum", gold_text(&k), "12/30")]);
}

#[test]
fn stock_of_liest_in_fester_reihenfolge() {
    assert_eq!(stock_of(None), [0; 5]);
    let s = Stock {
        wood: 1,
        stone: 2,
        copper: 3,
        iron: 4,
        crystal: 5,
    };
    assert_eq!(stock_of(Some(&s)), [1, 2, 3, 4, 5]);
}

#[test]
fn new_hub_key_liest_wirtschaft_und_haendler() {
    let e = Economy {
        hub_level: 2,
        hub_step: 1,
        fighters: 4,
        troop_limit: 9,
        hub_upgrade: Some(HubUpgrade {
            gold: 40,
            paid: 15,
            steps: 3,
            material: Stock {
                stone: 100,
                ..Stock::default()
            },
            ..HubUpgrade::default()
        }),
        ..Economy::default()
    };
    let m = Merchant {
        resource: "wood".into(),
        leaves: 7,
        buy_paid: 2,
        ..Merchant::default()
    };
    let k = new_hub_key("de", &e, Some(&m));
    assert!(k.has && k.merchant);
    assert_eq!((k.level, k.step, k.steps, k.gold, k.paid), (2, 1, 3, 40, 15));
    assert_eq!((k.material, k.fighters, k.limit), ([0, 100, 0, 0, 0], 4, 9));
    assert_eq!((k.m_resource.as_str(), k.m_leaves, k.m_paid), ("wood", 7, 2));
    let ohne = new_hub_key("de", &Economy::default(), None);
    assert!(!ohne.has && !ohne.merchant);
}

#[test]
fn beruf_und_reise() {
    let travel = Travel {
        to_depth: 1,
        via: "stairsDown".into(),
        progress: 0.31,
        ..Travel::default()
    };
    check(&[
        ("Beruf", profession_text("de", "miner"), "Bergmann"),
        ("Beruf englisch", profession_text("en", "builder"), "Builder"),
        ("Beruf unbekannt", profession_text("de", "wizard"), "Beruf"),
        ("kein Beruf", profession_text("de", ""), ""),
        (
            "Reise",
            travel_text(&new_travel_key("de", Some(&travel))),
            "Abstieg in Tiefe 1  ■■■■□□□□□□",
        ),
        ("keine Reise", travel_text(&new_travel_key("de", None)), ""),
    ]);
}

thread_local! {
    static BUILDS: Cell<u32> = const { Cell::new(0) };
}

fn counting_build(k: &GoldKey) -> String {
    BUILDS.with(|n| n.set(n.get() + 1));
    gold_text(k)
}

#[test]
fn memo_baut_nur_bei_neuem_schluessel() {
    let mut m: Memo<GoldKey> = Memo::new();
    let key = |gold| GoldKey {
        lang: "de".into(),
        gold,
        max: 30,
    };
    let a = m.get(key(3), counting_build).to_string();
    let b = m.get(key(3), counting_build).to_string();
    assert!(
        a == b && BUILDS.with(Cell::get) == 1,
        "gleicher Schlüssel baut nicht neu"
    );
    m.get(key(4), counting_build);
    assert_eq!(BUILDS.with(Cell::get), 2, "neuer Schlüssel baut neu");
}
