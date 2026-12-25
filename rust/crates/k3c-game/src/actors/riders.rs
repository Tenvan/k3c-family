//! Blatt des Monarchen: sein Reittier in seiner Farbe. Solange es noch lädt, bleibt das bisherige Bild stehen.

use k3c_sim::state::Player;

use super::Actors;
use super::figures::Key;
use crate::art::{HORSE, RIDER_SHEETS, rider_sheet};

impl Actors {
    /// Das Reiterblatt von `p` in der gerade abgeglichenen Stufe; `None`: Sein Reittier ist nicht gemalt oder kein Blatt liegt.
    pub(super) fn rider_of(&self, k: &Key, p: &Player) -> Option<&'static str> {
        if !self.stage_painted {
            return None;
        }
        let plain = || self.cat.as_ref().is_some_and(|c| c.mount_of(&p.mount) == c.mount);
        let own = rider_sheet(&p.mount).or_else(|| plain().then_some(HORSE))?;
        let lib = self.lib.as_ref()?.borrow();
        let art = lib.painted.as_deref()?;
        let there = |sheet: &&&str| art.has_rider(sheet, p.index % 2 == 1);
        let before = self.figs.get(k).map(|fg| fg.look.asset.as_str());
        let before = RIDER_SHEETS.iter().find(|s| Some(**s) == before);
        [Some(&own), before, Some(&HORSE)]
            .into_iter()
            .flatten()
            .find(there)
            .copied()
    }
}
