//! Reiter in den Paketen: Geladen sind die Tiere, die jemand reitet oder gleich reiten kann. Ein nicht mehr gewünschtes Blatt
//! bleibt die Frist einer verlassenen Ebene liegen, darum hat eine Figur beim Umsteigen immer noch ihr altes Bild.

use std::collections::btree_map::Entry;
use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use k3c_platform::{Canvas, log};

use super::{IDLE, Packs, free};
use crate::art::pack_load::Load;
use crate::art::painted::Piece;
use crate::art::riders::{HORSE, rider_sheets, trail_of};

/// Was die Pakete über Reiter wissen.
#[derive(Default)]
pub(super) struct Stable {
    held: Vec<Held>,
    /// Kennungen der gehaltenen Reiter samt ihrer Spur, die es auf der Platte gibt
    pub ids: BTreeSet<String>,
    /// Blätter, die nicht laden: Ihr Reiter bleibt auf dem üblichen Pferd, das darum geladen bleibt
    lame: Vec<&'static str>,
    /// Stücke, deren Laden scheiterte; niemand versucht es noch einmal
    pub lost: BTreeSet<String>,
    /// Wünsche unterwegs: Jeder neue lädt sofort neben den anderen und dem Ebenen-Paket
    pub loads: Vec<Load>,
}

struct Held {
    sheet: &'static str,
    /// Takte seit dem letzten Wunsch
    idle: u32,
}

/// Was für die gewünschten Reiter wirklich lädt, wenn die Blätter von `lame` kaputt sind.
fn mounts(lame: &[&'static str], wanted: &[&'static str]) -> impl Iterator<Item = &'static str> {
    let own = wanted.iter().map(|r| if lame.contains(r) { HORSE } else { *r });
    own.filter(|r| !lame.contains(r))
}

impl Packs {
    /// Sagt je Takt, welche Reiter gebraucht werden.
    pub fn ride(&mut self, wanted: &[&'static str]) {
        let s = &mut self.stable;
        s.held.iter_mut().for_each(|h| h.idle = h.idle.saturating_add(1));
        let mut changed = false;
        for sheet in mounts(&s.lame, wanted) {
            match s.held.iter_mut().find(|h| h.sheet == sheet) {
                Some(h) => h.idle = 0,
                None => {
                    s.held.push(Held { sheet, idle: 0 });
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
        let held = self.stable.held.iter().map(|h| h.sheet);
        let names: Vec<String> = held
            .clone()
            .chain(held.flat_map(trail_of).copied())
            .map(String::from)
            .collect();
        self.stable.ids = self.files.matching(&names);
        self.dirty = true;
    }

    /// Lädt die Wünsche und gibt ihnen den Platz `room` vor dem Ebenen-Paket: Sie sind klein, und ihr Spieler steht schon im Bild.
    /// Meldet einen neuen Stand.
    pub(super) fn run_wishes(&mut self, threads: usize, c: &mut dyn Canvas, mut room: Option<&mut u64>) -> bool {
        let mut changed = false;
        loop {
            self.begin_wish(threads);
            let done = |l: &mut Load| l.step(c, room.as_deref_mut());
            let Some(at) = self.stable.loads.iter_mut().position(done) else {
                return changed;
            };
            let (_, pieces, errs) = self.stable.loads.remove(at).done(c);
            self.shelve(pieces, c);
            self.unhorse(errs.iter());
            (self.dirty, changed) = (true, true); // was inzwischen niemand mehr wünscht
        }
    }

    /// Beginnt die Wünsche, die weder liegen noch unterwegs sind.
    fn begin_wish(&mut self, threads: usize) {
        let s = &self.stable;
        let coming = |id: &String| s.loads.iter().chain(&self.load).any(|l| l.brings(id));
        let ids = s
            .ids
            .iter()
            .filter(|id| !self.pieces.contains_key(*id) && !s.lost.contains(*id));
        let mut new = ids.filter(|id| !coming(id)).peekable();
        if new.peek().is_some() {
            let load = Load::start("", new, &self.files, threads);
            self.stable.loads.push(load);
        }
    }

    /// Stellt geladene Stücke auf; was schon liegt (Wunsch und Ebene zugleich), gibt die zweite Ladung frei.
    pub(super) fn shelve(&mut self, pieces: BTreeMap<String, Piece>, c: &mut dyn Canvas) {
        for (id, p) in pieces {
            match self.pieces.entry(id) {
                Entry::Occupied(_) => free(&p, c),
                Entry::Vacant(e) => {
                    e.insert(Rc::new(p));
                }
            }
        }
    }

    /// Ob jeder gewünschte Reiter geladen ist oder nie laden wird.
    pub fn seated(&self, wanted: &[&'static str]) -> bool {
        let there = |r: &'static str| self.pieces.contains_key(r) || self.files.jobs(r).is_err();
        mounts(&self.stable.lame, wanted).all(there)
    }

    /// Gibt sofort frei, was niemand mehr reitet, sobald alle `wanted` liegen: Ein großes Bild daneben braucht den Platz. Läuft
    /// neben dem Bild in jedem Takt, darum kommt der billige Blick zuerst.
    pub fn unsaddle(&mut self, wanted: &[&'static str]) {
        if self.stable.held.iter().all(|h| h.idle == 0) || !self.seated(wanted) {
            return;
        }
        self.stable.held.retain(|h| h.idle == 0);
        self.count_riders();
    }

    /// Nimmt die Reiter aus den Paketen, deren Blätter unter `errs` stehen, auch wenn sie gerade niemand hält: Das Blatt lädt nie
    /// wieder.
    pub(super) fn unhorse<'a>(&mut self, errs: impl Iterator<Item = (&'a String, &'a String)>) {
        for (id, e) in errs {
            let s = &mut self.stable;
            s.lost.insert(id.clone());
            let Some(bad) = rider_sheets().find(|r| r == id && !s.lame.contains(r)) else {
                continue;
            };
            s.held.retain(|h| h.sheet != bad);
            s.lame.push(bad);
            log::warn(
                "🤒 Gemalter Reiter fehlt, das vorige Reittier bleibt",
                &[("bild", id), ("err", e)],
            );
            self.count_riders();
        }
    }

    /// Was beim Start da sein muss: Gemeinsames und das übliche Pferd.
    pub(super) fn first_missing(&self) -> Option<String> {
        let home = self.files.matching(&[HORSE.to_string()]);
        let mut all = self.shared.iter().chain(&home);
        all.find(|id| !self.pieces.contains_key(*id)).cloned()
    }
}

#[cfg(test)]
#[path = "pack_riders_tests.rs"]
mod pack_riders_tests;
