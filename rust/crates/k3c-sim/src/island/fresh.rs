//! Vergleichslisten fürs Speichern (B-1369): Der Spielstand nennt nur, was gegenüber der frischen Welt fehlt. Diese hängt
//! allein an Seed und Biom; sie bei jedem Speichern neu zu bauen, kostete je Stufe rund 1 ms im Takt.

use std::cell::RefCell;
use std::sync::Arc;

use k3c_data::biome::Biome;
use k3c_level::nature::neutral_nature;

use crate::state::Fehler;
use crate::state::save::Fresh;
use crate::world::{Options, create_world};

#[derive(Debug, Clone)]
struct Known {
    seed: String,
    biome: Biome,
    fresh: Arc<Fresh>,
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
    /// Die Liste der Stufe `biome`, beim ersten Mal gerechnet.
    pub fn of(&self, biome: &Biome, seed: &str) -> Result<Arc<Fresh>, Fehler> {
        let mut known = self.0.borrow_mut();
        if let Some(k) = known.iter().find(|k| k.seed == seed && k.biome == *biome) {
            return Ok(Arc::clone(&k.fresh));
        }
        // Go: `newWorld(depth, seed, Options{})`: die Vergleichswelt frisch aus dem Seed, mit neutraler Natur.
        let opts = Options {
            nature: neutral_nature(biome),
            ..Options::default()
        };
        let world = create_world(biome, seed, &opts).map_err(Fehler::Spielstand)?;
        let fresh = Arc::new(Fresh::of(&world));
        known.retain(|k| k.seed == seed && k.biome.depth != biome.depth);
        known.push(Known {
            seed: seed.to_string(),
            biome: biome.clone(),
            fresh: Arc::clone(&fresh),
        });
        Ok(fresh)
    }
}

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
        let (a, b) = (isl.stages[0].biome.clone(), isl.stages[1].biome.clone());
        let f = FreshStages::default();
        let first = f.of(&a, "familie").expect("Stufe 0");
        f.of(&b, "familie").expect("Stufe 1");
        assert!(Arc::ptr_eq(&first, &f.of(&a, "familie").expect("wieder Stufe 0")));
        let mut other = a.clone();
        other.name.push('x');
        assert!(!Arc::ptr_eq(&first, &f.of(&other, "familie").expect("anderes Biom")));
        assert_eq!(f.0.borrow().len(), 2, "je Stufe eine Liste");
        assert_ne!(first, f.of(&a, "anders").expect("anderer Seed"));
        assert_eq!(f.0.borrow().len(), 1, "alte Seeds fallen weg");
    }
}
