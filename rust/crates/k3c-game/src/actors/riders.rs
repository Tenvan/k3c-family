//! Blatt des Monarchen: sein Reittier. Solange es noch lädt, bleibt das bisherige Bild stehen.

use k3c_sim::state::Player;

use super::Actors;
use super::figures::Key;
use crate::art::{HORSE, Monarch, rider_sheets};

impl Actors {
    /// Das Reiterblatt von `p` als `who` in der gerade abgeglichenen Stufe; ein Reittier ohne eigenes Blatt ist das
    /// gemalte Pferd, eine Königin ohne Bild der König.
    pub(super) fn rider_of(&self, k: &Key, p: &Player, who: Monarch) -> &'static str {
        let own = who.sheet(&p.mount).unwrap_or(who.horse());
        let Some(lib) = &self.lib else {
            return own;
        };
        let l = lib.borrow();
        let there = |sheet: &&str| l.painted.as_ref().is_some_and(|a| a.has(sheet));
        let before = self.figs.get(k).map(|fg| fg.look.asset.as_str());
        let before = rider_sheets().find(|s| Some(*s) == before);
        let all = [Some(own), before, Some(who.horse())];
        all.into_iter().flatten().find(there).unwrap_or(HORSE)
    }
}
