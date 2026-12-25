//! Reiter in den Paketen: Geladen sind die Farben, die jemand reitet oder gleich reiten kann. Ein nicht mehr gewünschtes Blatt
//! bleibt die Frist einer verlassenen Ebene liegen, darum hat eine Figur beim Umsteigen immer noch ihr altes Bild.

use std::collections::BTreeSet;

use k3c_platform::log;

use super::{IDLE, Packs};
use crate::art::riders::{HOME, HORSE, Rider, SHEETS};

/// Was die Pakete über Reiter wissen.
#[derive(Default)]
pub(super) struct Stable {
    held: Vec<Held>,
    /// Kennungen aller Stücke der gehaltenen Reiter, die es auf der Platte gibt
    pub ids: BTreeSet<String>,
    /// Blätter, die nicht laden: Ihr Reiter bleibt auf dem üblichen Pferd seiner Farbe, das darum geladen bleibt
    lame: Vec<Rider>,
    /// Stücke, deren Laden scheiterte; niemand versucht es noch einmal
    pub lost: BTreeSet<String>,
}

struct Held {
    rider: Rider,
    /// Takte seit dem letzten Wunsch
    idle: u32,
}

/// Was für die gewünschten Reiter wirklich lädt, wenn die Blätter von `lame` kaputt sind.
fn mounts(lame: &[Rider], wanted: &[Rider]) -> impl Iterator<Item = Rider> {
    let own = wanted.iter().map(|r| match lame.contains(r) {
        true => Rider { sheet: HORSE, ..*r },
        false => *r,
    });
    own.filter(|r| !lame.contains(r))
}

impl Packs {
    /// Sagt je Takt, welche Reiter gebraucht werden.
    pub fn ride(&mut self, wanted: &[Rider]) {
        let s = &mut self.stable;
        s.held.iter_mut().for_each(|h| h.idle = h.idle.saturating_add(1));
        let mut changed = false;
        for r in mounts(&s.lame, wanted) {
            match s.held.iter_mut().find(|h| h.rider == r) {
                Some(h) => h.idle = 0,
                None => {
                    s.held.push(Held { rider: r, idle: 0 });
                    changed = true;
                }
            }
        }
        let before = s.held.len();
        s.held.retain(|h| h.idle < IDLE);
        if changed || s.held.len() != before {
            self.count_riders();
        }
    }

    /// Schreibt die Kennungen der gehaltenen Reiter neu.
    fn count_riders(&mut self) {
        let names: Vec<String> = self.stable.held.iter().flat_map(|h| h.rider.ids()).collect();
        self.stable.ids = self.files.matching(&names);
        self.dirty = true;
    }

    /// Ob jeder gewünschte Reiter geladen ist oder nie laden wird.
    pub fn seated(&self, wanted: &[Rider]) -> bool {
        let there = |r: Rider| {
            self.files
                .matching(&r.ids())
                .iter()
                .all(|id| self.pieces.contains_key(id))
        };
        mounts(&self.stable.lame, wanted).all(there)
    }

    /// Gibt sofort frei, was niemand mehr reitet, sobald alle `wanted` liegen: Ein großes Bild daneben braucht den Platz. Läuft
    /// neben dem Bild in jedem Takt, darum kommt der billige Blick zuerst.
    pub fn unsaddle(&mut self, wanted: &[Rider]) {
        if self.stable.held.iter().all(|h| h.idle == 0) || !self.seated(wanted) {
            return;
        }
        self.stable.held.retain(|h| h.idle == 0);
        self.count_riders();
    }

    /// Nimmt die Reiter aus den Paketen, deren Blätter unter `errs` stehen. Lahm ist jeder, der ein solches Blatt braucht, auch wenn
    /// ihn gerade niemand hält: Das Blatt lädt nie wieder.
    pub(super) fn unhorse<'a>(&mut self, errs: impl Iterator<Item = (&'a String, &'a String)>) {
        for (id, e) in errs {
            let s = &mut self.stable;
            s.lost.insert(id.clone());
            let all = SHEETS
                .iter()
                .flat_map(|&sheet| [false, true].map(|second| Rider { sheet, second }));
            let bad: Vec<Rider> = all.filter(|r| !s.lame.contains(r) && r.ids().contains(id)).collect();
            if bad.is_empty() {
                continue;
            }
            s.held.retain(|h| !bad.contains(&h.rider));
            s.lame.extend(bad);
            log::warn(
                "🤒 Gemalter Reiter fehlt, das vorige Reittier bleibt",
                &[("bild", id), ("err", e)],
            );
            self.count_riders();
        }
    }

    /// Was beim Start da sein muss: Gemeinsames und das übliche Pferd in beiden Farben.
    pub(super) fn first_missing(&self) -> Option<String> {
        let home = self.files.matching(&HOME.map(Rider::ids).concat());
        let mut all = self.shared.iter().chain(&home);
        all.find(|id| !self.pieces.contains_key(*id)).cloned()
    }
}

#[cfg(test)]
#[path = "pack_riders_tests.rs"]
mod pack_riders_tests;
