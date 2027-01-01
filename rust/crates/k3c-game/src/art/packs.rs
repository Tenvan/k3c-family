//! Ebenen-Pakete der gemalten Grafik: Gemeinsames bleibt immer geladen, dazu höchstens zwei Ebenen. Ein Stück, das mehrere
//! brauchen, liegt einmal. Der Takt sagt, welche Ebenen gebraucht werden ([`Packs::want`]), das Zeichnen lädt häppchenweise
//! hoch und gibt frei ([`Packs::run`]). Eine Ebene erscheint erst, wenn ihr ganzes Paket auf der Grafikkarte liegt.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use k3c_platform::{Canvas, log};

use super::pack_load::Load;
use super::pack_need::GROUND;
pub(crate) use super::pack_need::shared;
pub use super::pack_need::{Book, Lair, Need, Pack};
pub use super::pack_river::River;
use super::painted::{Painted, Piece, Shelf};
use super::painted_files::Files;
use super::riders::HORSE;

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
    /// gemeinsame Stücke, die manche Welt ersetzt; jede Ebene bringt sie oder das eigene Bild ihrer Welt mit
    dressed: BTreeSet<String>,
    pieces: BTreeMap<String, Rc<Piece>>,
    /// in der Reihenfolge der Dringlichkeit
    levels: Vec<Level>,
    broken: Broken,
    /// Ebenen, deren eigener Fluss kaputt ist
    dry: BTreeSet<String>,
    /// Ebenen, deren Boss-Gebiet kaputt ist: Sie laden ohne es, `props` zeigt den alten Bau
    razed: BTreeSet<String>,
    /// einzelne kaputte Stücke: Jede Ebene lädt ohne sie, und niemand versucht es noch einmal
    lost: BTreeSet<String>,
    stable: Stable,
    load: Option<Load>,
    /// Ebenen oder Inhalte haben sich geändert: überzählige Stücke suchen
    dirty: bool,
    epoch: u64,
    shelf: Shelf,
}

impl Packs {
    /// Lädt Gemeinsames und die Ebene `first` in einem Zug. Ist davon etwas kaputt, ohne das nichts geht, nennt der Fehler es,
    /// und der Speicher ist wieder frei.
    pub(crate) fn start(files: Files, book: Box<dyn Book>, first: Need, c: &mut dyn Canvas) -> Result<Packs, String> {
        let mut p = Packs::empty(files, book);
        p.ride(&[HORSE]);
        p.want(std::slice::from_ref(&first), &[]);
        p.advance(START_THREADS, c, None);
        let unread = |id: String| p.files.jobs(&id).err().unwrap_or_else(|| format!("{id} nicht lesbar"));
        let why = p.first_missing().map(unread);
        let Some(why) = why.or_else(|| p.fault(&first.level).map(String::from)) else {
            return Ok(p);
        };
        p.free_all(c);
        Err(why)
    }

    /// [`Packs::start`] mit den Blättern unter `grafik`; `None` ohne gemalte Blätter.
    #[cfg(test)]
    pub fn open(
        grafik: &std::path::Path,
        book: Box<dyn Book>,
        first: Need,
        c: &mut dyn Canvas,
    ) -> Result<Option<Packs>, String> {
        let files = Files::scan(grafik)?;
        files.map(|f| Packs::start(f, book, first, c)).transpose()
    }

    /// Noch ohne geladene Stücke.
    pub(super) fn empty(files: Files, book: Box<dyn Book>) -> Packs {
        Packs {
            shared: shared(&files),
            dressed: files.dressed(),
            files,
            book,
            pieces: BTreeMap::new(),
            levels: Vec::new(),
            broken: Broken::default(),
            dry: BTreeSet::new(),
            razed: BTreeSet::new(),
            lost: BTreeSet::new(),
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
        if let Some(n) = here.first() {
            self.visit(n.world.as_ref());
        }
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
        if self.fault(&n.level).is_some() {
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
            Err(e) => return self.give_up(&n.level, &e),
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
            ids.extend(self.files.of_level(world, &n.level));
        }
        let here = |id: &&String| self.files.homes.lives_in(id, &n.level);
        ids.extend(self.dressed.iter().filter(here).cloned());
        ids = self.files.dress(&ids, n.world.as_deref(), &self.lost); // vorher: Ist ein Ersatz kaputt, lädt das Grundtier
        self.files.drop_replaced(&mut ids, &n.skins);
        if self.razed.contains(&n.level) {
            ids.retain(|id| !id.starts_with(GROUND));
        }
        let river = self.book.river(n);
        let river = river.map(|r| r.settle(&mut ids, &self.files, self.dry.contains(&n.level)));
        Ok((ids, river.unwrap_or_default()))
    }

    pub fn state(&self, level: &str) -> Pack {
        if self.fault(level).is_some() {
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
        changed |= self.run_wishes(threads, c, room.as_deref_mut());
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
            self.trim(c);
            self.publish();
        }
        changed
    }

    /// Beginnt das dringendste fehlende Paket samt Gemeinsamem; `false`, wenn nichts fehlt. Reiter und Zauber laden daneben.
    fn begin(&mut self, threads: usize) -> bool {
        let l = self.levels.iter().find(|l| l.ready.is_none());
        let always = self.shared.iter().filter(|id| !self.stable.lost.contains(*id));
        let all = always.chain(l.iter().flat_map(|l| &l.ids));
        let mut missing = all.filter(|id| !self.pieces.contains_key(*id)).peekable();
        if l.is_none() && missing.peek().is_none() {
            return false;
        }
        let level = l.map_or("", |l| l.need.level.as_str());
        self.load = Some(Load::start(level, missing, &self.files, threads));
        true
    }

    /// Übernimmt ein fertiges Laden. War etwas der Ebene kaputt, lädt sie ohne es weiter; sonst entscheidet das Buch, ob ihre
    /// Landschaft ganz ist.
    fn finish(&mut self, c: &mut dyn Canvas) {
        let Some(load) = self.load.take() else { return };
        let (level, pieces, errs) = load.done(c);
        self.dirty = true; // was nur dieses Laden wollte
        let mib = pieces.values().map(|p| p.bytes).sum::<u64>() >> 20;
        self.shelve(pieces, c);
        self.unhorse(errs.iter());
        if !self.cut(&level, &errs) {
            self.judge(&level, mib, c);
        }
        self.trim(c);
    }

    /// Prüft die fertig geladene Ebene: Sie ist bereit, versucht es mit dem bisherigen Fluss oder ist kaputt.
    fn judge(&mut self, level: &str, mib: u64, c: &dyn Canvas) {
        let Some(l) = self.levels.iter_mut().find(|l| l.need.level == level) else {
            return;
        };
        let art = Painted {
            pieces: self.files.named(&self.pieces),
            levels: None,
        };
        match self.book.check(&l.need, &art) {
            Ok(()) => {
                self.epoch += 1;
                l.ready = Some(self.epoch);
                let all = c.memory() >> 20; // alle Texturen des Spiels
                log::info(
                    "📂 Gemalte Ebene geladen",
                    &[("ebene", &level), ("mib", &mib), ("texturen_mib", &all)],
                );
            }
            Err(e) if !l.river.is_empty() => self.run_dry(level, &e),
            Err(e) => self.give_up(level, &e),
        }
    }

    /// Gibt Stücke frei, die keine Ebene mehr braucht, und bricht ein überholtes Laden ab.
    fn trim(&mut self, c: &mut dyn Canvas) -> bool {
        if !std::mem::take(&mut self.dirty) {
            return false;
        }
        let stale = |load: &mut Load| {
            if load.level.is_empty() {
                return false; // nur Gemeinsames: gleich fertig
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
        let s = &self.stable;
        let ridden = |id: &String| s.ids.contains(id) || s.former.contains(id);
        let used = |id: &String| used.contains(id) || self.shared.contains(id) || ridden(id);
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
            pieces: self.files.named(&self.pieces),
            levels: Some(self.levels.iter().filter_map(ready).collect()),
        });
    }

    fn free_all(&mut self, c: &mut dyn Canvas) {
        let loads = self.load.take().into_iter().chain(self.stable.loads.drain(..));
        loads.for_each(|load| load.abort(c));
        self.pieces.values().for_each(|p| free(p, c));
        self.pieces.clear();
    }
}

/// Gibt die Texturen eines Stücks frei.
pub(super) fn free(p: &Piece, c: &mut dyn Canvas) {
    let lights = p.lights.values().flat_map(|l| [l.normal, l.glow]).flatten();
    let colors = p.clips.values().map(|clip| clip.tex);
    colors.chain(lights).for_each(|t| c.free_texture(t));
}

#[cfg(test)]
#[path = "packs_tests.rs"]
mod packs_tests;
