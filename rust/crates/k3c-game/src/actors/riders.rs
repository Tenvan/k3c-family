//! Blatt des Monarchen: sein Reittier in seiner Farbe. Solange es noch lädt, bleibt das bisherige Bild stehen.

use k3c_sim::state::Player;

use super::Actors;
use super::figures::Key;
use crate::art::{HORSE, RIDER_SHEETS, rider_sheet};

impl Actors {
    /// Das Reiterblatt von `p` in der gerade abgeglichenen Stufe; ein Reittier ohne eigenes Blatt ist das gemalte Pferd.
    pub(super) fn rider_of(&self, k: &Key, p: &Player) -> &'static str {
        let own = rider_sheet(&p.mount).unwrap_or(HORSE);
        let Some(lib) = &self.lib else {
            return own;
        };
        let l = lib.borrow();
        let there = |sheet: &&str| l.painted.as_ref().is_some_and(|a| a.has_rider(sheet, p.index % 2 == 1));
        let before = self.figs.get(k).map(|fg| fg.look.asset.as_str());
        let before = RIDER_SHEETS.iter().copied().find(|s| Some(*s) == before);
        [Some(own), before].into_iter().flatten().find(there).unwrap_or(HORSE)
    }
}
