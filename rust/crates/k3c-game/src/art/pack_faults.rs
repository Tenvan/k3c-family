//! Kaputte Blätter beim Laden: Ein einzelnes Stück fehlt nur im Bild, ein Boss-Gebiet oder eigener Fluss weicht dem bisherigen.
//! Erst eine kaputte Tabelle oder Landschaft macht die Ebene kaputt; den Grund meldet das Spiel ([`Packs::fault`]).

use std::collections::BTreeMap;

use k3c_platform::log;

use super::Packs;
use crate::art::pack_need::GROUND;

/// Ebenen, die nicht laden, und der Grund; für den Rest des Programms.
pub(super) type Broken = BTreeMap<String, String>;

impl Packs {
    /// Warum die Ebene kaputt ist; `None`, solange sie es nicht ist.
    pub fn fault(&self, level: &str) -> Option<&str> {
        self.broken.get(level).map(String::as_str)
    }

    /// Nimmt die Stücke unter `errs` aus der Ebene und stellt sie ohne sie neu zusammen; `false`, wenn nichts von ihr kaputt
    /// ist. Boss-Gebiet und eigener Fluss gehen ganz, sonst stünden sie halb da.
    pub(super) fn cut(&mut self, level: &str, errs: &BTreeMap<String, String>) -> bool {
        let Some(l) = self.levels.iter().find(|l| l.need.level == level) else {
            return false;
        };
        let bad: Vec<_> = errs.iter().filter(|(id, _)| l.ids.contains(*id)).collect();
        if bad.is_empty() {
            return false;
        }
        let river: Vec<bool> = bad.iter().map(|(id, _)| l.river.contains(*id)).collect();
        for ((id, e), river) in bad.into_iter().zip(river) {
            if id.starts_with(GROUND) {
                self.raze(level, e);
            } else if river {
                self.dry_up(level, e);
            } else {
                log::warn(
                    "🤒 Gemaltes Stück ist kaputt, es fehlt im Bild",
                    &[("bild", id), ("err", e)],
                );
                self.lost.insert(id.clone());
            }
        }
        // Fehlt das eigene Bild einer Welt, lädt jede Ebene das gemeinsame nach
        let worn = |id: &String| self.lost.contains(id) && self.files.stands_for(id).is_some();
        let bare = self
            .levels
            .iter()
            .filter(|l| l.need.level != level && l.ids.iter().any(worn));
        let bare: Vec<String> = bare.map(|l| l.need.level.clone()).collect();
        for l in &mut self.levels {
            l.ids.retain(|id| !self.lost.contains(id));
        }
        self.recast(level);
        bare.iter().for_each(|l| self.recast(l));
        true
    }

    /// Der eigene Fluss der Ebene ist kaputt: Für den Rest des Programms lädt sie den bisherigen.
    pub(super) fn run_dry(&mut self, level: &str, err: &str) {
        self.dry_up(level, err);
        self.recast(level);
    }

    fn dry_up(&mut self, level: &str, err: &str) {
        if self.dry.insert(level.to_string()) {
            log::warn(
                "🤒 Eigener Fluss der Ebene ist kaputt, der bisherige statt dessen",
                &[("ebene", &level), ("err", &err)],
            );
        }
    }

    fn raze(&mut self, level: &str, err: &str) {
        if self.razed.insert(level.to_string()) {
            log::warn(
                "🤒 Gemaltes Boss-Gebiet ist kaputt, der alte Bau statt dessen",
                &[("ebene", &level), ("err", &err)],
            );
        }
    }

    /// Stellt die Ebene neu zusammen; was noch fehlt, lädt gleich nach.
    fn recast(&mut self, level: &str) {
        self.dirty = true;
        let Some(at) = self.levels.iter().position(|l| l.need.level == level) else {
            return;
        };
        match self.pick(&self.levels[at].need) {
            Ok((ids, river)) => {
                let l = &mut self.levels[at];
                (l.ids, l.river, l.ready) = (ids, river, None);
            }
            Err(e) => self.give_up(level, &e),
        }
    }

    /// Diese Ebene lädt für den Rest des Programms nicht mehr.
    pub(super) fn give_up(&mut self, level: &str, err: &str) {
        log::error("🤒 Gemalte Ebene ist kaputt", &[("ebene", &level), ("err", &err)]);
        self.levels.retain(|l| l.need.level != level);
        self.broken.insert(level.to_string(), err.to_string());
        self.dirty = true;
    }
}

#[cfg(test)]
#[path = "pack_faults_tests.rs"]
mod pack_faults_tests;
