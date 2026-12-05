//! B-1318: Eine Welt-Datei schaltet Welt-Events über `overrides › welt-events` ein; der Wert gilt vom Lesen der Datei
//! bis in die angelegte und die wieder geladene Insel (Weg des Raums: `load_world`, `resolve_world`,
//! `create_island_in`, `from_island_save_in`).

use std::collections::BTreeMap;

use k3c_data::Source;
use serde_json::{Value, json};

use super::base::base;
use super::values_room::resolve_world;
use crate::events::values::night;
use crate::island::testutil::{ISLAND_SPEED, save_json, standard_world, test_data};
use crate::island::worlds::{STANDARD_WORLD_ID, load_world};
use crate::island::{
    CreateOptions, Island, SaveTables, WorldDef, add_island_player, create_island_in, from_island_save_in,
    parse_island_save,
};
use crate::state::links::values_of;

const EVERY: i64 = 4;

/// Die Standard-Welt als Datei `worlds/sturm.json`, die nur den Abstand des Überfalls übersteuert.
fn storm_source() -> Source {
    let raw = Source::Embedded.read("worlds/standard.json").expect("Standard-Welt");
    let mut file: Value = serde_json::from_str(&raw).expect("JSON");
    file["id"] = json!("sturm");
    file["name"] = json!("Sturm");
    file["extends"] = json!(STANDARD_WORLD_ID);
    file["overrides"] = json!({"welt-events": {"events": {"raid": {"everyNights": EVERY}}}});
    Source::Mem(BTreeMap::from([("worlds/sturm.json".to_string(), file.to_string())]))
}

fn storm_world() -> WorldDef {
    let data = test_data();
    let b = base().expect("Basis");
    let world = load_world(&storm_source(), "sturm", &data, &b.rules).expect("Welt lädt");
    let lookup = |_: &str| Ok(standard_world(&data));
    resolve_world(&world, &Source::Embedded, &data, &b.rules, &lookup).expect("Welt löst auf")
}

fn assert_raid(isl: &Island) {
    assert!(!isl.stages.is_empty());
    for w in &isl.stages {
        let raid = night(w, "raid").expect("raid");
        assert_eq!(raid.every_nights, EVERY);
        assert_eq!(raid.kind, "wolf", "die übrigen Werte bleiben die der Basis");
        assert_eq!(night(w, "fog").expect("fog").every_nights, 0);
    }
}

#[test]
fn welt_events_override_gilt_in_angelegter_und_geladener_insel() {
    let data = test_data();
    let world = storm_world();
    let depths = world.islands[0].depths.clone();
    let mut isl =
        create_island_in(&data, &world, "sturm", &depths, ISLAND_SPEED, CreateOptions::default()).expect("Insel");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    assert_raid(&isl);

    let standard = standard_world(&data);
    let defaults = values_of(&standard).expect("Basis-Wertesatz");
    let tables = SaveTables {
        data: &data,
        defaults: &defaults,
        standard_world: &standard,
    };
    let saved = parse_island_save(&save_json(&isl, "2026-12-05"), &tables).expect("Spielstand lesen");
    assert_eq!(saved.world, "sturm");
    let loaded = from_island_save_in(&tables, &saved, ISLAND_SPEED, &world).expect("Insel laden");
    assert_raid(&loaded);
}
