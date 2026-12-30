//! Wahrzeichen der Spielebene (`landmarks` in `data/painted/<ebene>.json`, B-1394): große Stücke in festen Abständen über die
//! ganze Breite, unabhängig von der Chunk-Art. Nachbarn sind nie gleich, und was der Spieler braucht, bleibt frei.

use k3c_sim::state::World as SimWorld;

use super::places::{LAVA, Places, SEED, Site, Spot, free};
use super::regions::{rounds, seed_of};
use crate::art::brush::Luck;

/// Mittlerer Abstand zweier Wahrzeichen und Freiheit der Suche um den Sollplatz in Units.
const EVERY: f64 = 38.0;
const ROOM: f64 = 34.0;
/// So weit bleiben zwei Wahrzeichen mindestens auseinander, mehr als eine halbe Bildbreite.
const APART: f64 = 24.0;
/// Rand der Insel ohne Wahrzeichen.
const BORDER: f64 = 12.0;
const SALT: u32 = 0x1A_2D_3A;

impl Places {
    /// Alles, dem ein Wahrzeichen ausweicht: `keep`, die Orte der Chunk-Arten und die Lava; aufsteigend.
    pub(super) fn beside(&self, sites: &[Site], keep: &[f64]) -> Vec<f64> {
        let mut out = keep.to_vec();
        for s in &self.spots {
            let need = sites.get(s.site).and_then(Site::need).unwrap_or_default();
            out.extend([s.x - need / 2.0, s.x, s.x + need / 2.0]);
        }
        for r in self
            .runs
            .iter()
            .filter(|r| sites.get(r.site).is_some_and(|s| s.chunk == LAVA))
        {
            out.extend((0..).map(|i| r.from + f64::from(i)).take_while(|x| *x <= r.to));
        }
        out.sort_unstable_by(f64::total_cmp);
        out
    }

    /// Verteilt die Wahrzeichen, wenn die Welt neu ist; nur dann fragt sie `taken`, was belegt ist (`beside`). Wo kein Platz ist,
    /// entfällt eines.
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        clippy::cast_precision_loss
    )]
    pub(super) fn landmarks(&mut self, wd: &SimWorld, sites: &[Site], taken: impl FnOnce() -> Vec<f64>) {
        if self.seed.as_deref() == Some(wd.seed.as_str()) {
            return;
        }
        self.seed = Some(wd.seed.clone());
        let taken = taken();
        self.spots.clear();
        let n = (wd.width_units / EVERY) as usize;
        let mut open = rounds(seed_of(&wd.seed, SALT), sites.len(), n + sites.len() * 2);
        for i in 0..n {
            let goal = (i as f64 + 0.5) / n as f64 * wd.width_units;
            let (from, last) = self
                .spots
                .last()
                .map_or((BORDER, None), |s| (s.x + APART, Some(s.site)));
            // Das nächste der Runde, das hier Platz findet; ein schmales rückt vor, das breite wartet auf die nächste Lücke
            let fits = |kind: usize| {
                let need = sites.get(kind)?.need()?;
                let (low, high) = ((goal - ROOM).max(from), (goal + ROOM).min(wd.width_units - BORDER));
                let (mid, wide) = ((low + high) / 2.0, high - low);
                (wide > 0.0).then(|| free(&taken, mid, wide + 2.0 * need, need))?
            };
            let found = (0..open.len().min(sites.len() * 2))
                .filter(|k| Some(open[*k]) != last)
                .find_map(|k| Some((k, fits(open[k])?)));
            if let Some((k, x)) = found {
                let site = open.remove(k);
                self.spots.push(Spot {
                    site,
                    chunk: i as i64,
                    x,
                    flip: sites[site].placed().all(|d| d.row.flip) && Luck::of(SEED, i as i64).chance(0.5),
                });
            }
        }
    }
}

#[cfg(test)]
#[path = "landmarks_tests.rs"]
mod landmarks_tests;
