//! B-1380: Jeder Eisenstollen hat mit den nativen Regeln mindestens einen Lava-Chunk.

use crate::planned_gen::Options;
use crate::testutil::{biome, biome_ids, data, generate, generate_with, validate_with};
use crate::types::{Layout, NatureValues};

fn native(chunk_count: i64, lair: bool) -> Options {
    Options {
        chunk_count,
        lair: Some(lair),
        min_chunks: true,
        ..Options::default()
    }
}

fn lava(l: &Layout) -> usize {
    l.chunks.iter().filter(|c| c.kind == "lava").count()
}

fn share_fixed(value: i64) -> NatureValues {
    let mut v = NatureValues::default();
    v.set_trait("lavaShare", value);
    v
}

/// Jede Inselgröße (0 = Länge des Bioms), mit und ohne Bau des Endbosses; Lava trifft keinen Platz.
#[test]
fn jede_groesse_hat_lava_100_seeds() {
    let b = biome("ironhold");
    let mut sizes: Vec<i64> = data().island_sizes.sizes.iter().map(|s| s.chunk_count).collect();
    sizes.push(0);
    for n in sizes {
        for seed in 0..100 {
            let o = native(n, seed % 2 == 0);
            let l = generate_with(&b, &seed.to_string(), &o).unwrap_or_else(|e| panic!("{n} Chunks, Seed {seed}: {e}"));
            assert!(lava(&l) >= 1, "{n} Chunks, Seed {seed}: keine Lava");
            let findings = validate_with(&l, &b, &o);
            assert!(findings.is_empty(), "{n} Chunks, Seed {seed}: {findings:?}");
            for c in l.chunks.iter().filter(|c| c.kind == "lava") {
                let mid = c.start_units + l.chunk_width_units / 2.0;
                let clear = l.sites.iter().all(|s| (s.x - mid).abs() > b.lava.width_units / 2.0);
                assert!(clear, "{n} Chunks, Seed {seed}: Lava bei {mid} auf einem Platz");
            }
        }
    }
}

#[test]
fn fester_anteil_null_bleibt_ohne_lava() {
    let b = biome("ironhold");
    for seed in 0..100 {
        let o = Options {
            nature: share_fixed(0),
            ..native(0, false)
        };
        let l = generate_with(&b, &seed.to_string(), &o).unwrap_or_else(|e| panic!("Seed {seed}: {e}"));
        assert_eq!(lava(&l), 0, "Seed {seed}");
        assert_eq!(l.nature.traits.get("lavaShare"), Some(&0), "Seed {seed}");
    }
}

/// Wer schon genug Lava hat, bleibt bitgleich; die Werte des Levels ergeben als feste Werte wieder dasselbe Level.
#[test]
fn level_mit_genug_lava_bleibt_und_werte_wiederholen_das_level() {
    let b = biome("ironhold");
    let (mut same, mut changed) = (0, 0);
    for seed in 0..100 {
        let seed = seed.to_string();
        let old = generate(&b, &seed);
        let new = generate_with(&b, &seed, &native(0, b.lair)).unwrap_or_else(|e| panic!("Seed {seed}: {e}"));
        if lava(&old) >= 1 {
            assert_eq!(old, new, "Seed {seed}");
            same += 1;
        } else {
            changed += 1;
        }
        let again = Options {
            nature: new.nature.clone(),
            ..native(0, b.lair)
        };
        let again = generate_with(&b, &seed, &again).unwrap_or_else(|e| panic!("Seed {seed}: {e}"));
        assert_eq!(again, new, "Seed {seed}: mit festen Werten ein anderes Level");
    }
    assert!(same > 0 && changed > 0, "{same} gleich, {changed} geändert");
}

#[test]
fn biome_ohne_mindestzahl_bleiben_gleich() {
    for id in biome_ids() {
        let b = biome(&id);
        if !b.min_chunks.is_empty() {
            continue;
        }
        for seed in 0..20 {
            let seed = seed.to_string();
            let new = generate_with(&b, &seed, &native(0, b.lair)).unwrap_or_else(|e| panic!("{id} {seed}: {e}"));
            assert_eq!(generate(&b, &seed), new, "{id}, Seed {seed}");
        }
    }
}
