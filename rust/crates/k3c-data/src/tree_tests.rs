//! RU3/AC-04: Je Datei ist der JSON-Baum der Rust-Struktur gleich dem der Go-Struktur.

use std::collections::BTreeMap;

use crate::testutil::{raw, same_as_go, same_as_go_zahlen_aus_daten};
use crate::{
    Fehler, balance_hints, balance_targets, biome, bosses, buildings, difficulty, economy, enemies, events, goals,
    guards, hub,
};

fn enemies() -> BTreeMap<String, enemies::EnemyData> {
    enemies::load(&raw(enemies::FILE)).expect("enemies.json")
}

/// Biome der Platte (wie der Go-Test `biomes/*.json`), sortiert nach Namen.
fn biome_ids() -> Vec<String> {
    crate::data::biome_ids(&crate::Source::Dir(crate::testutil::data_dir())).expect("biomes/")
}

fn biomes() -> Vec<biome::Biome> {
    biome_ids()
        .iter()
        .map(|id| biome::load(id, &raw(&format!("biomes/{id}.json"))).expect("Biom"))
        .collect()
}

#[test]
fn balance_hints_wie_go() {
    let h = balance_hints::load_hints(&raw(balance_hints::FILE)).expect("laden");
    same_as_go(balance_hints::FILE, &h);
}

#[test]
fn balance_targets_wie_go() {
    let t = balance_targets::load_targets(&raw(balance_targets::FILE)).expect("laden");
    same_as_go(balance_targets::FILE, &t);
}

#[test]
fn bosses_wie_go() {
    let depths: Vec<i64> = biomes().iter().map(|b| b.depth).collect();
    let b = bosses::load(&raw(bosses::FILE), &enemies(), &depths).expect("laden");
    // B-1323: `nameEn` (englischer Name) ist neu, Go kennt ihn nicht; Schlüssel und Texte bleiben wie Go.
    same_as_go_zahlen_aus_daten(bosses::FILE, &b, &[]);
}

/// B-1419: Einschlafen darf nicht näher am Bau beginnen als der Hinweis, 0 s schaltet es ab.
#[test]
fn einschlafen_der_endbosse_wird_geprueft() {
    let depths: Vec<i64> = biomes().iter().map(|b| b.depth).collect();
    let load = |units: f64, seconds: f64| {
        let mut v: serde_json::Value = serde_json::from_str(&raw(bosses::FILE)).expect("json");
        for b in v["endBosses"].as_array_mut().expect("Endbosse") {
            (b["lair"]["sleepUnits"], b["lair"]["sleepSeconds"]) = (units.into(), seconds.into());
        }
        bosses::load(&v.to_string(), &enemies(), &depths).map(drop)
    };
    assert!(load(40.0, 20.0).is_ok() && load(0.0, 0.0).is_ok());
    for (units, seconds) in [(39.0, 20.0), (100.0, -1.0)] {
        let e = load(units, seconds).expect_err("abgelehnt").to_string();
        assert!(e.contains("lair.sleepSeconds"), "{e}");
    }
}

#[test]
fn buildings_wie_go() {
    // B-1469: `foundation` (neuer Anfang) kennt Go nicht
    let got = buildings::load(&raw(buildings::FILE)).expect("laden");
    let mut got = serde_json::to_value(got).expect("Wert");
    got.as_object_mut().expect("Objekt").remove("foundation");
    // B-1431: das Ninja-Dojo von Sengoku kennt Go nicht
    assert!(got.as_object_mut().expect("Objekt").remove("ninjaDojo").is_some());
    // B-1418: die besonderen Bauten je Welt kennt Go nicht
    let special = "sphinx nileGauge sunTemple drumTower teaHouse swordStone roundTable wizardTower";
    for kind in special.split(' ') {
        assert!(got.as_object_mut().expect("Objekt").remove(kind).is_some(), "{kind}");
    }
    // B-1558: Preis der Gäste der Taverne
    if let Some(v) = got.pointer_mut("/tavern/Vagrants").and_then(|v| v.as_object_mut()) {
        assert_eq!(v.remove("Cost"), Some(5.into()));
    }
    same_as_go(buildings::FILE, &got);
}

#[test]
fn difficulty_wie_go() {
    same_as_go(
        difficulty::FILE,
        &difficulty::load(&raw(difficulty::FILE)).expect("laden"),
    );
}

#[test]
fn economy_wie_go() {
    // B-1388 (Ansage 🧑 2026-12-24): Startgold und Beutel 100 statt 14 und 30; alle übrigen Werte bleiben wie Go.
    let mut e = economy::load(&raw(economy::FILE)).expect("laden");
    assert_eq!((e.purse.start_gold, e.purse.max_gold), (100, 100));
    (e.purse.start_gold, e.purse.max_gold) = (14, 30);
    // B-1550, B-1553, B-1559 (Abnahme 2026-12-28): Randbäume sind neu, Banner und Adern geändert
    e.markable_edge_trees = 0;
    e.native_vein_workers = 0;
    (e.second_builder_seconds, e.third_builder_seconds) = (0.0, 0.0);
    // B-1545: Schnellreiseportale kennt Go nicht
    (e.combat.gate_cost, e.combat.gate_offset_units) = (0, 0.0);
    (e.combat.gate_travel_min, e.combat.gate_travel_max) = (0, 0);
    same_as_go(economy::FILE, &e);
}

#[test]
fn enemies_wie_go() {
    // B-1370: `windupSeconds` ist neu, Go kennt es nicht; alle übrigen Werte bleiben wie Go.
    let mut e = enemies();
    for d in e.values_mut() {
        d.aoe.windup_seconds = 0.0;
    }
    same_as_go(enemies::FILE, &e);
}

#[test]
fn events_wie_go() {
    let e = events::load(&raw(events::FILE)).expect("laden");
    events::check_night_events(&e.events, &enemies()).expect("Prüfung");
    same_as_go(events::FILE, &e);
}

#[test]
fn goals_wie_go() {
    same_as_go(goals::FILE, &goals::load(&raw(goals::FILE)).expect("laden"));
}

#[test]
fn guards_wie_go() {
    same_as_go(guards::FILE, &guards::load(&raw(guards::FILE)).expect("laden"));
}

#[test]
fn hub_wie_go() {
    let mut h = hub::load(&raw(hub::FILE)).expect("laden");
    // B-1385: `topHubLevel` ist neu, Go kennt es nicht.
    h.sites.iter_mut().for_each(|s| s.top_hub_level = 0);
    h.camp_offset_units = None;
    same_as_go(hub::FILE, &h);
}

#[test]
fn biome_wie_go() {
    let en = enemies();
    for (id, b) in biome_ids().iter().zip(biomes()) {
        biome::check_pool(&b, &en).expect("Pool");
        let name = format!("biomes/{id}.json");
        if b.min_chunks.is_empty() {
            same_as_go(&name, &b);
        } else {
            // B-1380: `minChunks` ist neu, Go kennt es nicht.
            same_as_go_zahlen_aus_daten(&name, &b, &[]);
        }
    }
}

/// Prüfungen beim Laden: Texte wie in Go.
#[test]
fn pruefungen_wie_go() {
    let cases: [(Result<(), Fehler>, &str); 5] = [
        (
            guards::load(r#"{"aggroRadiusUnits": 0, "maxPerChunk": 1, "minGapUnits": 1}"#).map(drop),
            "guards.json: aggroRadiusUnits 0 ist nicht positiv",
        ),
        (
            difficulty::load(r#"{"grades": {"dev": {}}}"#).map(drop),
            "data/difficulty.json: Grad \"easy\" fehlt",
        ),
        (
            enemies::load(r#"{"wolf": {"name": "Wolf", "traits": ["fliegt"]}}"#).map(drop),
            "data/enemies.json: wolf: unbekanntes Trait \"fliegt\"",
        ),
        (
            balance_hints::load_hints(r#"{"version": 2}"#).map(drop),
            "balance-hints: version 2 unbekannt, erwartet 1",
        ),
        (
            events::check_night_events(&[], &BTreeMap::new()),
            "data/events.json: fullMoon, bloodMoon und merchantRaid fehlen",
        ),
    ];
    for (got, want) in cases {
        assert_eq!(got.expect_err(want).to_string(), want);
    }
}

#[test]
fn balance_lehnt_unbekannte_felder_ab() {
    let e = balance_hints::load_hints(r#"{"version": 1, "neu": 1}"#).expect_err("unbekanntes Feld");
    assert!(matches!(e, Fehler::Json(_)), "{e}");
}

#[test]
fn biom_mit_fehlender_nacht_wie_go() {
    let mut v: serde_json::Value = serde_json::from_str(&raw("biomes/forest.json")).expect("json");
    v["cycle"]["nightMinutes"] = serde_json::json!(0);
    let e = biome::load("forest", &v.to_string()).expect_err("Fehler");
    assert_eq!(
        e.to_string(),
        "biomes/forest.json: cycle.nightMinutes fehlt oder ist nicht positiv (0)"
    );
}
