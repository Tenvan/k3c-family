//! Mindestzahl an Chunks je Art (B-1380, Biom-Feld `minChunks`; nur mit `Options::min_chunks`, Go kennt sie nicht).
//! Gilt nicht für eine Art, deren Natur-Anteil die Welt fest auf 0 setzt. Ein gewürfelter Anteil 0 wird zu 1: So sagen
//! die Werte im Spielstand beim Laden dasselbe wie beim Anlegen (dort gelten alle Werte als fest).

use k3c_rng::Rng;

use crate::biome::Biome;
use crate::level::Gen;
use crate::types::NatureValues;

/// Hebt jeden gewürfelten Anteil 0 einer Pflicht-Art auf 1; feste Werte aus `fixed` bleiben.
pub(crate) fn raise_traits(b: &Biome, fixed: &NatureValues, nature: &mut NatureValues) {
    for need in b.min_chunks.0.iter().filter(|e| e.value > 0) {
        for t in b.traits.0.iter().filter(|t| t.value.chunks.contains(&need.key)) {
            if !fixed.traits.contains_key(&t.key) && nature.traits.get(&t.key) == Some(&0) {
                nature.set_trait(&t.key, 1);
            }
        }
    }
}

impl Gen {
    /// Wandelt frei gewürfelte Chunks (`free`) um, bis jede Pflicht-Art ihre Mindestzahl hat. Die Auswahl kommt aus
    /// dem eigenen Strom `<biom>:<seed>:min:<art>`; Chunks anderer Pflicht-Arten bleiben.
    pub(crate) fn fill_min_chunks(&mut self, free: &[i64], nature: &NatureValues) {
        for need in &self.b.min_chunks.0 {
            let off = self
                .b
                .traits
                .0
                .iter()
                .any(|t| t.value.chunks.contains(&need.key) && nature.traits.get(&t.key) == Some(&0));
            let have = self.kinds.iter().filter(|k| **k == need.key).count() as i64;
            if off || have >= need.value {
                continue;
            }
            let others: Vec<i64> = free
                .iter()
                .copied()
                .filter(|&i| self.b.min_chunks.get(&self.kinds[i as usize]).is_none())
                .collect();
            let mut r = Rng::new(&format!("{}:{}:min:{}", self.b.id, self.seed, need.key));
            for i in k3c_rng::shuffle(&mut r, others)
                .into_iter()
                .take((need.value - have) as usize)
            {
                self.kinds[i as usize].clone_from(&need.key);
            }
        }
    }
}
