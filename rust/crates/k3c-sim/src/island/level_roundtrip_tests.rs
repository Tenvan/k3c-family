//! B-1380: Dieselbe Welt ergibt beim Anlegen, beim Vergleichen (Speichern) und beim Laden dasselbe Level, auch mit der
//! Mindestzahl an Lava-Chunks und mit gewürfelter Natur.

use std::collections::BTreeMap;

use k3c_data::Data;
use k3c_level::types::NatureValues;

use crate::island::testutil::*;
use crate::island::{CreateOptions, Island, add_island_player, create_island};
use crate::state::World;
use crate::state::save::key;

const AT: &str = "2026-12-24T09:00:00Z";

fn island(data: &Data, seed: &str, depths: &[i64], opts: CreateOptions) -> Island {
    let mut isl = create_island(data, &standard_world(data), seed, depths, ISLAND_SPEED, opts).expect("Insel");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    isl
}

fn chunks(w: &World) -> Vec<String> {
    w.level.chunks.iter().map(|c| c.kind.clone()).collect()
}

fn nodes(w: &World) -> Vec<String> {
    w.nodes.iter().map(|n| key(&n.kind, n.x)).collect()
}

fn lava(w: &World) -> usize {
    w.level.chunks.iter().filter(|c| c.kind == "lava").count()
}

/// Entfernt jeden dritten Knoten, speichert, lädt und vergleicht Chunks und Knoten jeder Stufe. Entfernt wird je
/// Schlüssel: Zwei Bäume an derselben Stelle unterscheidet der Spielstand nicht (wie in Go).
fn roundtrip(data: &Data, mut isl: Island, seed: &str) {
    for w in &mut isl.stages {
        let gone: Vec<String> = nodes(w).into_iter().step_by(3).collect();
        w.nodes.retain(|n| !gone.contains(&key(&n.kind, n.x)));
    }
    let loaded = load_island(data, &save_json(&isl, AT));
    for (a, b) in isl.stages.iter().zip(&loaded.stages) {
        assert_eq!(chunks(a), chunks(b), "Seed {seed}, Tiefe {}: Chunks", a.biome.depth);
        assert_eq!(nodes(a), nodes(b), "Seed {seed}, Tiefe {}: Knoten", a.biome.depth);
    }
}

#[test]
fn eisenstollen_hat_lava_und_bleibt_beim_laden_gleich() {
    let data = test_data();
    let mut rolled_zero = false;
    for n in 0..30 {
        let seed = format!("lava{n}");
        let isl = island(&data, &seed, &[3], CreateOptions::default());
        assert!(lava(&isl.stages[0]) >= 1, "Seed {seed}: keine Lava");
        // der gewürfelte Anteil 0 steht als 1 im Stand, sonst gälte er beim Laden als von der Welt gesetzt
        rolled_zero |= isl.stages[0].level.nature.traits.get("lavaShare") == Some(&1);
        roundtrip(&data, isl, &seed);
    }
    assert!(rolled_zero, "kein Seed mit Anteil 1 dabei");
}

#[test]
fn fester_anteil_null_bleibt_ohne_lava_auch_nach_dem_laden() {
    let data = test_data();
    for n in 0..10 {
        let seed = format!("ohne{n}");
        let mut fixed = NatureValues::default();
        fixed.set_trait("lavaShare", 0);
        let opts = CreateOptions {
            nature: Some(BTreeMap::from([(3, fixed)])),
            ..CreateOptions::default()
        };
        let isl = island(&data, &seed, &[3], opts);
        assert_eq!(lava(&isl.stages[0]), 0, "Seed {seed}");
        roundtrip(&data, isl, &seed);
    }
}

/// Der Anteil 0 aus der Welt-Datei (`natureByDepth`) kommt bis ins Level durch.
#[test]
fn anteil_null_aus_der_welt_datei_bleibt_ohne_lava() {
    let data = test_data();
    let raw = r#"{"id":"test","name":"Test","islands":[{"id":"a","name":"Insel","depths":[3],
        "depthScaling":{"hp":1,"damage":1,"speed":1},"natureByDepth":{"3":{"traits":{"lavaShare":0}}}}]}"#;
    let world = parse_world_in(raw, "test").expect("Welt-Datei");
    for n in 0..10 {
        let seed = format!("datei{n}");
        let isl = create_island(&data, &world, &seed, &[3], ISLAND_SPEED, CreateOptions::default()).expect("Insel");
        assert_eq!(lava(&isl.stages[0]), 0, "Seed {seed}");
    }
}

/// Offen: Biome ohne `minChunks` vergleichen wie Go mit einer anderen Welt. Die Behebung ändert die Welt nach dem
/// Laden und damit die eingefrorene Referenz e2e/flow.json.
#[test]
#[ignore = "bekannter Fehler, B-1407 (neue Referenz e2e/flow.json)"]
fn alle_stufen_verlieren_abgebautes_nach_dem_laden_nicht() {
    let data = test_data();
    for seed in ["familie", "hafen", "wald7"] {
        let isl = island(&data, seed, &[0, 1, 2, 3, 4], CreateOptions::default());
        roundtrip(&data, isl, seed);
    }
}
