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

fn sorted(mut keys: Vec<String>) -> Vec<String> {
    keys.sort();
    keys
}

fn pickups(w: &World) -> Vec<String> {
    w.pickups.iter().map(|p| key(&p.kind, p.x)).collect()
}

/// Entfernt jeden dritten Knoten, speichert, lädt und vergleicht Chunks und Knoten jeder Stufe. Welcher von zwei Knoten am
/// selben Ort fehlt, ist gleich, darum sortiert.
fn roundtrip(data: &Data, mut isl: Island, seed: &str) {
    for w in &mut isl.stages {
        let mut i = 0;
        w.nodes.retain(|_| {
            i += 1;
            i % 3 != 1
        });
    }
    let loaded = load_island(data, &save_json(&isl, AT));
    for (a, b) in isl.stages.iter().zip(&loaded.stages) {
        assert_eq!(chunks(a), chunks(b), "Seed {seed}, Tiefe {}: Chunks", a.biome.depth);
        assert_eq!(
            sorted(nodes(a)),
            sorted(nodes(b)),
            "Seed {seed}, Tiefe {}: Knoten",
            a.biome.depth
        );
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

/// B-1407: auch Biome ohne `minChunks` vergleichen mit der gespielten Stufe.
#[test]
fn alle_stufen_verlieren_abgebautes_nach_dem_laden_nicht() {
    let data = test_data();
    for seed in ["familie", "hafen", "wald7"] {
        let isl = island(&data, seed, &[0, 1, 2, 3, 4], CreateOptions::default());
        roundtrip(&data, isl, seed);
    }
}

/// Truhen und Skill-Punkte: Zwei Spieler nehmen in jeder Tiefe je eines, der Rest bleibt; danach ändert Speichern und Laden
/// nichts mehr.
#[test]
fn genommene_truhen_und_skill_punkte_bleiben_weg() {
    let data = test_data();
    let mut kinds = std::collections::BTreeSet::new();
    for seed in ["familie", "hafen", "wald7"] {
        let mut isl = island(&data, seed, &[0, 1, 2, 3, 4], CreateOptions::default());
        assert_eq!(isl.stages[0].players.len(), 2);
        for w in &mut isl.stages {
            for kind in ["chest", "skillPoint"] {
                for _ in 0..2 {
                    if let Some(i) = w.pickups.iter().position(|p| p.kind == kind) {
                        kinds.insert(kind);
                        w.pickups.remove(i);
                    }
                }
            }
        }
        let first = save_json(&isl, AT);
        let loaded = load_island(&data, &first);
        for (a, b) in isl.stages.iter().zip(&loaded.stages) {
            let depth = a.biome.depth;
            assert_eq!(sorted(pickups(a)), sorted(pickups(b)), "Seed {seed}, Tiefe {depth}");
        }
        assert_eq!(first, save_json(&loaded, AT), "Seed {seed}: zweites Speichern");
    }
    assert_eq!(kinds.len(), 2, "Truhen und Skill-Punkte sind dabei: {kinds:?}");
}

/// Von zwei Knoten am selben Ort fehlt nach dem Laden genau der eine abgebaute; ebenso zählt die Markierung nur einmal.
#[test]
fn von_zwillingen_fehlt_nur_der_abgebaute() {
    let data = test_data();
    let mut found = 0;
    for n in 0..20 {
        let mut isl = island(
            &data,
            &format!("zwilling{n}"),
            &[0, 1, 2, 3, 4],
            CreateOptions::default(),
        );
        for w in &mut isl.stages {
            let all = nodes(w);
            let twins: Vec<usize> = (0..all.len()).filter(|&i| all[..i].contains(&all[i])).collect();
            found += twins.len();
            if let Some(&i) = twins.first() {
                w.nodes.remove(i);
            }
            if let Some(&i) = twins.get(1) {
                w.nodes[i - 1].marked = true;
            }
        }
        let loaded = load_island(&data, &save_json(&isl, AT));
        for (a, b) in isl.stages.iter().zip(&loaded.stages) {
            assert_eq!(sorted(nodes(a)), sorted(nodes(b)), "Seed {n}, Tiefe {}", a.biome.depth);
            let marked = |w: &World| w.nodes.iter().filter(|n| n.marked).count();
            assert_eq!(marked(a), marked(b), "Seed {n}: Markierungen");
        }
    }
    assert!(found > 0, "kein Seed mit zwei Knoten am selben Ort");
}
