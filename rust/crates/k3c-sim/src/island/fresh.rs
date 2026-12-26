//! Vergleichslisten fürs Speichern (B-1369): Der Spielstand nennt nur, was gegenüber der frischen Welt fehlt. Mit nativen
//! Regeln (B-1407) und in Biomen mit Mindestzahlen (`minChunks`, B-1380) entsteht sie wie die gespielte Stufe, sonst hängt
//! sie wie in Go an Seed, Biom und neutraler Natur. Sie bei jedem Speichern neu zu bauen, kostete je Stufe rund
//! 1 ms im Takt.

use std::cell::RefCell;
use std::sync::Arc;

use k3c_data::biome::Biome;
use k3c_level::nature::neutral_nature;
use k3c_level::types::{NatureValues, PlannedChunk};

use crate::state::save::Fresh;
use crate::state::{Fehler, World, WorldValues};
use crate::world::{Options, create_world, vals};

#[derive(Debug, Clone)]
struct Known {
    seed: String,
    biome: Biome,
    /// Natur, mit der die Stufe gebaut wurde; beim Laden gilt sie als fest.
    nature: NatureValues,
    planned: Vec<PlannedChunk>,
    chunk_count: i64,
    lair: bool,
    vals: Arc<WorldValues>,
    fresh: Arc<Fresh>,
}

impl Known {
    fn matches(&self, w: &World, seed: &str, lair: bool, vals: &Arc<WorldValues>) -> bool {
        self.seed == seed
            && self.biome == w.biome
            && self.nature == w.level.nature
            && self.planned == w.planned
            && self.chunk_count == w.chunk_count
            && self.lair == lair
            && Arc::ptr_eq(&self.vals, vals)
    }
}

/// Die Listen der schon gespeicherten Stufen. Kein Zustand der Insel: Zwei Inseln sind auch mit anderem Gedächtnis gleich.
#[derive(Debug, Clone, Default)]
pub struct FreshStages(RefCell<Vec<Known>>);

impl PartialEq for FreshStages {
    fn eq(&self, _: &Self) -> bool {
        true
    }
}

impl FreshStages {
    /// Die Liste der Stufe `w`, beim ersten Mal gerechnet.
    pub fn of(&self, w: &World, seed: &str) -> Result<Arc<Fresh>, Fehler> {
        let mut known = self.0.borrow_mut();
        let lair = w.level.entities.iter().any(|e| e.kind == "lair");
        let vals = vals(w);
        if let Some(k) = known.iter().find(|k| k.matches(w, seed, lair, &vals)) {
            return Ok(Arc::clone(&k.fresh));
        }
        let fresh = Arc::new(build(w, seed, lair, &vals)?);
        known.retain(|k| k.seed == seed && k.biome.depth != w.biome.depth);
        known.push(Known {
            seed: seed.to_string(),
            biome: w.biome.clone(),
            nature: w.level.nature.clone(),
            planned: w.planned.clone(),
            chunk_count: w.chunk_count,
            lair,
            vals,
            fresh: Arc::clone(&fresh),
        });
        Ok(fresh)
    }
}

/// Die Vergleichsstufe frisch aus dem Seed.
fn build(w: &World, seed: &str, lair: bool, vals: &Arc<WorldValues>) -> Result<Fresh, Fehler> {
    let exact = vals.native_rules || !w.biome.min_chunks.is_empty();
    let opts = if !exact {
        // Go: `newWorld(depth, seed, Options{})`. Weicht von der gespielten Stufe ab; nur für alte Regeln.
        Options {
            nature: neutral_nature(&w.biome),
            ..Options::default()
        }
    } else {
        Options {
            nature: w.level.nature.clone(), // beim Laden gelten alle Werte als fest
            planned: w.planned.clone(),
            chunk_count: w.chunk_count,
            lair: Some(lair),
            hub: w.hub_data.clone(),
            spread: vals.native_rules,
            vals: Some(Arc::clone(vals)),
            ..Options::default()
        }
    };
    let mut world = create_world(&w.biome, seed, &opts).map_err(Fehler::Spielstand)?;
    if exact {
        super::create::finish_stage(&mut world, vals);
    }
    Ok(Fresh::of(&world))
}

#[cfg(test)]
#[path = "level_roundtrip_tests.rs"]
mod level_roundtrip_tests;

#[cfg(test)]
mod tests {
    use super::super::testutil::*;
    use super::*;

    const AT: &str = "2026-12-24T09:00:00Z";

    /// Mit Gedächtnis entsteht derselbe Stand wie ohne, auch wenn seit dem ersten Speichern etwas verschwand.
    #[test]
    fn stand_mit_gedaechtnis_ist_gleich() {
        let data = test_data();
        let mut isl = must_island(&data, "familie", &[0, 1]);
        let first = isl.to_save(AT).expect("erster Stand");
        isl.stages.iter_mut().for_each(|w| w.nodes.clear());
        let later = isl.to_save(AT).expect("zweiter Stand");
        for (a, b) in first.stages.iter().zip(&later.stages) {
            assert!(b.nodes_gone.len() > a.nodes_gone.len(), "das Abgebaute fehlt im Stand");
        }
        isl.fresh = FreshStages::default();
        assert_eq!(later, isl.to_save(AT).expect("ohne Gedächtnis"));
    }

    /// Gemerkt wird je Stufe eine Liste; ein anderer Seed oder ein geändertes Biom rechnet neu.
    #[test]
    fn neuer_seed_und_neues_biom_rechnen_neu() {
        let data = test_data();
        let isl = must_island(&data, "familie", &[0, 1]);
        let (a, b) = (&isl.stages[0], &isl.stages[1]);
        let f = FreshStages::default();
        let first = f.of(a, "familie").expect("Stufe 0");
        f.of(b, "familie").expect("Stufe 1");
        assert!(Arc::ptr_eq(&first, &f.of(a, "familie").expect("wieder Stufe 0")));
        let mut other = a.clone();
        other.biome.name.push('x');
        assert!(!Arc::ptr_eq(&first, &f.of(&other, "familie").expect("anderes Biom")));
        assert_eq!(f.0.borrow().len(), 2, "je Stufe eine Liste");
        assert_ne!(first, f.of(a, "anders").expect("anderer Seed"));
        assert_eq!(f.0.borrow().len(), 1, "alte Seeds fallen weg");
    }
}
