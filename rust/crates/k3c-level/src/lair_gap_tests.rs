//! B-1428: Mindestabstand zwischen dem Bau und den Portalen (`Options::lair_gap`, nur native Regeln).

use crate::lair_gap::LAIR_PORTAL_GAP_UNITS;
use crate::planned_gen::Options;
use crate::testutil::{biome, biome_ids, data, generate_with, p, validate_with};
use crate::types::Layout;

const SEEDS: i64 = 40;

fn opts(chunk_count: i64, lair_gap: bool) -> Options {
    Options {
        chunk_count,
        lair: Some(true),
        min_chunks: true,
        lair_gap,
        ..Options::default()
    }
}

/// Jede Inselgröße, dazu 0 = Länge des Bioms.
fn sizes() -> Vec<i64> {
    let mut out: Vec<i64> = data().island_sizes.sizes.iter().map(|s| s.chunk_count).collect();
    out.push(0);
    out
}

fn xs(l: &Layout, kind: &str) -> Vec<f64> {
    l.entities.iter().filter(|e| e.kind == kind).map(|e| e.x).collect()
}

fn lair(l: &Layout) -> f64 {
    xs(l, "lair")[0]
}

/// Der größte Abstand zum Bau, den ein Portal auf dessen Seite mit gültigem Burgabstand haben kann.
fn widest(l: &Layout, min_hub: f64) -> f64 {
    let (hub, lair) = (l.hub_center_units, lair(l));
    let mids = l.chunks.iter().map(|c| c.start_units + l.chunk_width_units / 2.0);
    mids.filter(|x| (x - hub) * (lair - hub) > 0.0 && (x - hub).abs() >= min_hub)
        .map(|x| (x - lair).abs())
        .fold(0.0, f64::max)
}

/// AC-01: Kein Portal der Bau-Seite steht näher als 60 Units am Bau. Auf zu kleinen Inseln steht es am weitesten
/// möglichen Platz, und nur dann, wenn auf der anderen Seite der Burg kein Platz mehr frei ist.
#[test]
fn portale_halten_abstand_zum_bau() {
    let mut tight = 0;
    for id in biome_ids() {
        let b = biome(&id);
        for n in sizes() {
            for seed in 0..SEEDS {
                let at = format!("{id}, {n} Chunks, Seed {seed}");
                let l = generate_with(&b, &seed.to_string(), &opts(n, true)).unwrap_or_else(|e| panic!("{at}: {e}"));
                let (hub, lair) = (l.hub_center_units, lair(&l));
                let near: Vec<f64> = xs(&l, "portal")
                    .into_iter()
                    .filter(|x| (x - hub) * (lair - hub) > 0.0 && (x - lair).abs() < LAIR_PORTAL_GAP_UNITS)
                    .collect();
                if near.is_empty() {
                    continue;
                }
                tight += 1;
                let far = widest(&l, b.portals.min_distance_from_hub_units);
                assert!(
                    far < LAIR_PORTAL_GAP_UNITS,
                    "{at}: Platz für {far} Units, Portale {near:?}, Bau {lair}"
                );
                assert_eq!(near.len(), 1, "{at}: nur eines findet keinen Platz: {near:?}");
                assert!(
                    (near[0] - lair).abs() >= far,
                    "{at}: {near:?} statt {far} Units vom Bau {lair}"
                );
            }
        }
    }
    println!("{tight} Level zu klein für 60 Units");
}

/// AC-02: Zahl der Portale, Burgabstand und alle übrigen Prüfungen bleiben gültig; es gibt immer ein Portal, durch das ein
/// Dieb flieht. Ein Level ohne zu nahes Portal bleibt Bit für Bit gleich, also kostet der Abstand keinen Wurf.
#[test]
fn level_bleiben_gueltig_und_sonst_gleich() {
    let (mut same, mut moved) = (0, 0);
    for id in biome_ids() {
        let b = biome(&id);
        for n in sizes() {
            for seed in 0..SEEDS {
                let at = format!("{id}, {n} Chunks, Seed {seed}");
                let o = opts(n, true);
                let new = generate_with(&b, &seed.to_string(), &o).unwrap_or_else(|e| panic!("{at}: {e}"));
                let findings = validate_with(&new, &b, &o);
                assert!(findings.is_empty(), "{at}: {findings:?}");
                assert_eq!(xs(&new, "portal").len() as i64, b.portals.count, "{at}");
                let old = generate_with(&b, &seed.to_string(), &opts(n, false)).unwrap_or_else(|e| panic!("{at}: {e}"));
                if xs(&old, "portal")
                    .iter()
                    .any(|x| (x - lair(&old)).abs() < LAIR_PORTAL_GAP_UNITS)
                {
                    moved += 1;
                } else {
                    assert_eq!(old, new, "{at}: kein Portal zu nah, trotzdem ein anderes Level");
                    same += 1;
                }
            }
        }
    }
    assert!(same > 0 && moved > 0, "{same} gleich, {moved} geändert");
}

/// Beispiel des Tickets: Kristallhöhle, Bau bei 375. Das Portal rückt nur so weit wie nötig zur Burg.
#[test]
fn portal_rueckt_nur_so_weit_wie_noetig() {
    let b = biome("crystal");
    for seed in 0..400 {
        let s = seed.to_string();
        let old = generate_with(&b, &s, &opts(24, false)).unwrap();
        let near: Vec<f64> = xs(&old, "portal")
            .into_iter()
            .filter(|x| (x - lair(&old)).abs() < LAIR_PORTAL_GAP_UNITS)
            .collect();
        if near.len() != 1 {
            continue;
        }
        let new = generate_with(&b, &s, &opts(24, true)).unwrap();
        let gaps: Vec<f64> = xs(&new, "portal").iter().map(|x| (x - lair(&new)).abs()).collect();
        let nearest = gaps.iter().copied().fold(f64::INFINITY, f64::min);
        assert!(
            (60.0..60.0 + 2.0 * new.chunk_width_units).contains(&nearest),
            "Seed {seed}: {gaps:?}"
        );
        return;
    }
    panic!("kein Seed mit genau einem nahen Portal");
}

/// Ein geplantes Portal steht, wo die Welt es hinstellt; ohne Bau gilt kein Abstand.
#[test]
fn geplante_portale_und_level_ohne_bau_bleiben() {
    let b = biome("crystal");
    let slots = 24 / 2 - crate::level::hub_chunks_of(&b) / 2 - 1; // der äußerste Platz vor dem Ausgang
    let slot = if b.exit_side == "right" { slots } else { -slots };
    for seed in 0..20 {
        let s = seed.to_string();
        let mut o = opts(24, true);
        o.planned = vec![p(slot, "portal", &[])];
        let l = generate_with(&b, &s, &o).unwrap_or_else(|e| panic!("Seed {seed}: {e}"));
        let near = xs(&l, "portal")
            .iter()
            .any(|x| (x - lair(&l)).abs() < LAIR_PORTAL_GAP_UNITS);
        assert!(near, "Seed {seed}: das geplante Portal fehlt am Bau");
        let (mut with, mut without) = (opts(24, true), opts(24, false));
        (with.lair, without.lair) = (Some(false), Some(false));
        assert_eq!(
            generate_with(&b, &s, &with),
            generate_with(&b, &s, &without),
            "Seed {seed}"
        );
    }
}
