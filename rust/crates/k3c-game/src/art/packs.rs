//! Ebenen-Pakete der gemalten Grafik: Gemeinsames bleibt immer geladen, dazu höchstens zwei Ebenen. Ein Stück, das mehrere
//! brauchen, liegt einmal. Der Takt sagt, welche Ebenen gebraucht werden ([`Packs::want`]), das Zeichnen lädt häppchenweise
//! hoch und gibt frei ([`Packs::run`]). Eine Ebene erscheint erst gemalt, wenn ihr ganzes Paket auf der Grafikkarte liegt.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;
use std::rc::Rc;

use k3c_platform::{Canvas, log};

use super::pack_load::Load;
use super::pack_need::GROUND;
pub(crate) use super::pack_need::shared;
pub use super::pack_need::{Book, Lair, Need, Pack};
pub use super::pack_river::River;
use super::painted::{Painted, Piece, Shelf};
use super::painted_files::Files;
use super::riders::{HOME, joined};

#[path = "pack_faults.rs"]
mod faults;
#[path = "pack_riders.rs"]
mod stable;
use faults::Broken;
use stable::Stable;

/// So viel lädt ein Bild höchstens hoch, in Byte (AC-08 erlaubt 8 MiB; mit der Hälfte bleibt Luft für schwere Bilder).
pub const ROOM: u64 = 4 << 20;
/// Höchstens so viele Ebenen liegen geladen: zwei Spieler, zwei Ansichten.
pub const LEVELS: usize = 2;
/// Takte, die eine verlassene Ebene liegen bleibt (20 s).
pub const IDLE: u32 = 600;
/// Fäden zum Lesen, im Spiel und beim Start.
const THREADS: usize = 3;
const START_THREADS: usize = 8;

struct Level {
    need: Need,
    ids: BTreeSet<String>,
    /// was davon nur der eigene Fluss braucht; leer: die Ebene lädt den bisherigen
    river: BTreeSet<String>,
    /// Nummer des Ladens, sobald alles liegt
    ready: Option<u64>,
    /// Takte seit dem Verlassen
    idle: u32,
}

pub struct Packs {
    files: Files,
    book: Box<dyn Book>,
    shared: BTreeSet<String>,
    pieces: BTreeMap<String, Rc<Piece>>,
    /// in der Reihenfolge der Dringlichkeit
    levels: Vec<Level>,
    broken: Broken,
    /// Ebenen, deren eigener Fluss kaputt ist
    dry: BTreeSet<String>,
    /// Ebenen, deren Boss-Gebiet kaputt ist: Sie laden ohne es, `props` zeigt den alten Bau
    razed: BTreeSet<String>,
    stable: Stable,
    load: Option<Load>,
    /// Ebenen oder Inhalte haben sich geändert: überzählige Stücke suchen
    dirty: bool,
    epoch: u64,
    shelf: Shelf,
}

impl Packs {
    /// Lädt Gemeinsames und die Ebene `first` in einem Zug; `None`, wenn es keine gemalten Blätter gibt.
    pub fn open(grafik: &Path, book: Box<dyn Book>, first: Need, c: &mut dyn Canvas) -> Result<Option<Packs>, String> {
        let Some(files) = Files::scan(grafik)? else {
            return Ok(None);
        };
        let mut p = Packs::empty(files, book);
        p.ride(&HOME);
        p.want(&[first], &[]);
        p.advance(START_THREADS, c, None);
        match p.first_missing() {
            None => Ok(Some(p)),
            Some(id) => {
                let why = p.files.jobs(&id).err().unwrap_or_else(|| format!("{id} nicht lesbar"));
                p.free_all(c);
                Err(why)
            }
        }
    }

    /// Noch ohne geladene Stücke.
    pub(super) fn empty(files: Files, book: Box<dyn Book>) -> Packs {
        Packs {
            shared: shared(&files),
            files,
            book,
            pieces: BTreeMap::new(),
            levels: Vec::new(),
            broken: Broken::default(),
            dry: BTreeSet::new(),
            razed: BTreeSet::new(),
            stable: Stable::default(),
            load: None,
            dirty: false,
            epoch: 0,
            shelf: Shelf::default(),
        }
    }

    /// Die Blätter auf der Platte (auch für die einzeln geladenen Bilder).
    pub(super) fn files(&self) -> &Files {
        &self.files
    }

    /// Der jüngste Stand zum Mitlesen.
    pub fn shelf(&self) -> Shelf {
        Rc::clone(&self.shelf)
    }

    /// Der jüngste Stand.
    pub fn art(&self) -> Rc<Painted> {
        Rc::clone(&self.shelf.borrow())
    }

    /// Sagt je Takt, was gebraucht wird: `here` sind die Ebenen mit Spielern, `near` die hinter nahen Reisepunkten, die nächste
    /// zuerst. Verlassene bleiben [`IDLE`] Takte, weichen aber sofort einer dritten Ebene.
    pub fn want(&mut self, here: &[Need], near: &[Need]) {
        self.levels.iter_mut().for_each(|l| l.idle = l.idle.saturating_add(1));
        let is = |list: &[Need], l: &Level| list.iter().any(|n| n.level == l.need.level);
        here.iter().take(LEVELS).for_each(|n| self.hold(n));
        // Was schon liegt, geht vor: Zwischen zwei Reisepunkten lüde sonst jeder Schritt um
        let (known, new): (Vec<&Need>, Vec<&Need>) = near
            .iter()
            .filter(|n| here.iter().all(|h| h.level != n.level))
            .partition(|n| self.levels.iter().any(|l| n.level == l.need.level));
        let free = LEVELS.saturating_sub(here.len());
        known.into_iter().chain(new).take(free).for_each(|n| self.hold(n));
        let before = self.levels.len();
        self.levels.retain(|l| l.idle < IDLE);
        while self.levels.len() > LEVELS {
            let Some(old) = (0..self.levels.len()).max_by_key(|i| self.levels[*i].idle) else {
                break;
            };
            self.levels.remove(old);
        }
        self.dirty |= self.levels.len() != before;
        self.levels.sort_by_key(|l| !is(here, l));
        self.dirty |= self
            .load
            .as_ref()
            .is_some_and(|load| !load.level.is_empty() && self.urgent() != Some(&load.level));
    }

    /// Die Ebene, deren Paket als nächstes fehlt.
    fn urgent(&self) -> Option<&String> {
        self.levels.iter().find(|l| l.ready.is_none()).map(|l| &l.need.level)
    }

    /// Gibt alle Ebenen auf, die niemand mehr betritt (Inselwechsel).
    pub fn forget(&mut self, here: &[Need]) {
        let before = self.levels.len();
        self.levels.retain(|l| here.iter().any(|n| n.level == l.need.level));
        self.dirty |= self.levels.len() != before;
    }

    /// Nimmt die Ebene auf bzw. frischt sie auf; ein anderer Endboss oder andere Skins ändern nur den Unterschied.
    fn hold(&mut self, n: &Need) {
        if self.broken.holds(n) {
            return;
        }
        let at = self.levels.iter().position(|l| n.level == l.need.level);
        if let Some(l) = at.and_then(|i| self.levels.get_mut(i)) {
            l.idle = 0;
            if l.need == *n {
                return;
            }
        }
        let (ids, river) = match self.pick(n) {
            Ok(picked) => picked,
            Err(e) => return self.give_up(&n.level, None, &e),
        };
        self.dirty = true;
        let Some(l) = at.and_then(|i| self.levels.get_mut(i)) else {
            self.levels.push(Level {
                need: n.clone(),
                ids,
                river,
                ready: None,
                idle: 0,
            });
            return;
        };
        if !ids.iter().all(|id| self.pieces.contains_key(id)) {
            l.ready = None;
        }
        (l.need, l.ids, l.river) = (n.clone(), ids, river);
    }

    /// Die vorhandenen Stücke der Ebene und welche davon nur ihr eigener Fluss braucht.
    fn pick(&self, n: &Need) -> Result<(BTreeSet<String>, BTreeSet<String>), String> {
        let mut ids = self.files.matching(&self.book.pieces(n)?);
        ids.extend(self.files.at_home(&n.level).map(String::from));
        if let Some(world) = n.world.as_deref() {
            ids.extend(self.files.of_world(world));
        }
        self.files.drop_replaced(&mut ids, &n.skins);
        if self.razed.contains(&n.level) {
            ids.retain(|id| !id.starts_with(GROUND));
        }
        let river = self.book.river(&n.level);
        let river = river.map(|r| r.settle(&mut ids, &self.files, self.dry.contains(&n.level)));
        Ok((ids, river.unwrap_or_default()))
    }

    pub fn state(&self, level: &str) -> Pack {
        if self.broken.has(level) {
            return Pack::Broken;
        }
        match self.levels.iter().find(|l| l.need.level == level) {
            None => Pack::Absent,
            Some(l) if l.ready.is_some() => Pack::Ready,
            Some(_) => Pack::Loading,
        }
    }

    /// Die Ebenen mit geladenem oder ladendem Paket.
    pub fn levels(&self) -> impl Iterator<Item = &str> {
        self.levels.iter().map(|l| l.need.level.as_str())
    }

    /// Wie weit das Paket der Ebene ist, die als nächstes fehlt (0 … 1); 1, wenn keine fehlt.
    pub fn share(&self) -> f64 {
        let Some(level) = self.urgent() else { return 1.0 };
        let load = self.load.as_ref().filter(|l| l.level == *level);
        load.map_or(0.0, Load::share)
    }

    /// Lädt und gibt frei: höchstens `room` Byte in diesem Bild, mit `None` alles in einem Zug. Meldet einen neuen Stand.
    pub fn run(&mut self, c: &mut dyn Canvas, room: Option<&mut u64>) -> bool {
        self.advance(THREADS, c, room)
    }

    fn advance(&mut self, threads: usize, c: &mut dyn Canvas, mut room: Option<&mut u64>) -> bool {
        let mut changed = self.trim(c);
        loop {
            if self.load.is_none() && !self.begin(threads) {
                break;
            }
            let Some(load) = self.load.as_mut() else { break };
            if !load.step(c, room.as_deref_mut()) {
                break;
            }
            self.finish(c);
            changed = true;
        }
        if changed {
            self.publish();
        }
        changed
    }

    /// Beginnt das dringendste fehlende Paket samt der Reiter, ohne Ebene nur sie; `false`, wenn nichts fehlt.
    fn begin(&mut self, threads: usize) -> bool {
        let l = self.levels.iter().find(|l| l.ready.is_none());
        let always: BTreeSet<&String> = self.shared.union(&self.stable.ids).collect();
        let always = always.into_iter().filter(|id| !self.stable.lost.contains(*id));
        let all = always.chain(l.iter().flat_map(|l| &l.ids));
        let mut missing = all.filter(|id| !self.pieces.contains_key(*id)).peekable();
        if l.is_none() && missing.peek().is_none() {
            return false;
        }
        let level = l.map_or("", |l| l.need.level.as_str());
        self.load = Some(Load::start(level, missing, &self.files, threads).lit_by(&self.pieces));
        true
    }

    /// Übernimmt ein fertiges Laden; fehlt der Ebene etwas, bleibt sie beim Papierschnitt.
    fn finish(&mut self, c: &mut dyn Canvas) {
        let Some(load) = self.load.take() else { return };
        let (level, pieces, errs) = load.done(c);
        self.dirty = true; // was nur dieses Laden wollte
        let mib = pieces.values().map(|p| p.bytes).sum::<u64>() >> 20;
        self.pieces.extend(pieces.into_iter().map(|(id, p)| (id, Rc::new(p))));
        self.unhorse(errs.iter());
        let Some(l) = self.levels.iter_mut().find(|l| l.need.level == level) else {
            self.trim(c);
            return;
        };
        if let Some((_, e)) = errs.iter().find(|(id, _)| id.starts_with(GROUND)) {
            log::warn(
                "🤒 Gemaltes Boss-Gebiet ist kaputt, der alte Bau statt dessen",
                &[("ebene", &level), ("err", e)],
            );
            self.razed.insert(level.clone());
            l.ids.retain(|id| !id.starts_with(GROUND));
        }
        let bad: Vec<_> = errs.iter().filter(|(id, _)| l.ids.contains(*id)).collect();
        // Fehlt etwas anderes als der eigene Fluss, hilft der bisherige nicht
        let river = !l.river.is_empty() && bad.iter().all(|(id, _)| l.river.contains(*id));
        let names: Vec<String> = bad.iter().map(|(id, _)| (*id).clone()).collect();
        let (bad, need) = (bad.first().map(|(_, e)| (*e).clone()), l.need.clone());
        let art = Painted {
            pieces: self.pieces.clone(),
            levels: None,
        };
        match bad.map_or_else(|| self.book.check(&level, &art), Err) {
            Ok(()) => {
                self.epoch += 1;
                l.ready = Some(self.epoch);
                let all = c.memory() >> 20; // alle Texturen des Spiels
                log::info(
                    "📂 Gemalte Ebene geladen",
                    &[("ebene", &level), ("mib", &mib), ("texturen_mib", &all)],
                );
            }
            Err(e) if river => self.run_dry(&level, &e),
            Err(e) => self.give_up(&level, self.blamed(&need, &names), &e),
        }
        self.trim(c);
    }

    /// Gibt Stücke frei, die keine Ebene mehr braucht, und bricht ein überholtes Laden ab.
    fn trim(&mut self, c: &mut dyn Canvas) -> bool {
        if !std::mem::take(&mut self.dirty) {
            return false;
        }
        let stale = |load: &mut Load| {
            if load.level.is_empty() {
                return false; // nur Reiter: gleich fertig
            }
            // Eine Ebene mit Spieler geht dem Vorladen vor
            let l = self
                .levels
                .iter()
                .find(|l| l.ready.is_none())
                .filter(|l| l.need.level == load.level);
            !l.is_some_and(|l| load.covers(&l.ids, &self.pieces))
        };
        if let Some(load) = self.load.take_if(stale) {
            log::info("🛑 Gemaltes Laden abgebrochen", &[("ebene", &load.level)]);
            load.abort(c);
        }
        let used: BTreeSet<&String> = self.levels.iter().flat_map(|l| &l.ids).collect();
        let used = |id: &String| used.contains(id) || self.shared.contains(id) || self.stable.ids.contains(id);
        self.pieces.retain(|id, p| {
            let keep = used(id);
            if !keep {
                free(p, c);
            }
            keep
        });
        true
    }

    fn publish(&self) {
        let ready = |l: &Level| Some((l.need.level.clone(), l.ready?));
        *self.shelf.borrow_mut() = Rc::new(Painted {
            pieces: joined(&self.pieces),
            levels: Some(self.levels.iter().filter_map(ready).collect()),
        });
    }

    fn free_all(&mut self, c: &mut dyn Canvas) {
        if let Some(load) = self.load.take() {
            load.abort(c);
        }
        self.pieces.values().for_each(|p| free(p, c));
        self.pieces.clear();
    }
}

/// Gibt die Texturen eines Stücks frei; geliehenes Licht gehört einem anderen.
pub(super) fn free(p: &Piece, c: &mut dyn Canvas) {
    let lights = p.lights.values().flat_map(|l| [l.normal, l.glow]).flatten();
    let colors = p.clips.values().map(|clip| clip.tex);
    colors.chain(lights).for_each(|t| c.free_texture(t));
}

#[cfg(test)]
#[path = "packs_tests.rs"]
mod packs_tests;
