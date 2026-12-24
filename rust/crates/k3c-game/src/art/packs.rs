//! Ebenen-Pakete der gemalten Grafik: Gemeinsames bleibt immer geladen, dazu höchstens zwei Ebenen. Ein Stück, das mehrere
//! brauchen, liegt einmal. Der Takt sagt, welche Ebenen gebraucht werden ([`Packs::want`]), das Zeichnen lädt häppchenweise
//! hoch und gibt frei ([`Packs::run`]). Eine Ebene erscheint erst gemalt, wenn ihr ganzes Paket auf der Grafikkarte liegt.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;
use std::rc::Rc;

use k3c_platform::{Canvas, log};

use super::pack_load::Load;
use super::painted::{Painted, Piece, Shelf};
use super::painted_files::Files;

/// So viel lädt ein Bild höchstens hoch, in Byte (AC-08 erlaubt 8 MiB; mit der Hälfte bleibt Luft für schwere Bilder).
pub const ROOM: u64 = 4 << 20;
/// Höchstens so viele Ebenen liegen geladen: zwei Spieler, zwei Ansichten.
pub const LEVELS: usize = 2;
/// Takte, die eine verlassene Ebene liegen bleibt (20 s).
pub const IDLE: u32 = 600;
/// Fäden zum Lesen, im Spiel und beim Start.
const THREADS: usize = 3;
const START_THREADS: usize = 8;

/// Gruppen, die jede Ebene braucht; Quellgruppen aus `data/painted-packs.json` gehören stattdessen ihren Ebenen.
const SHARED_GROUPS: [&str; 8] = [
    "anzeige/",
    "effekte/",
    "figuren/",
    "gebaeude-paper/",
    "icons/",
    "objekte/",
    "truppen/",
    "zauber/",
];
/// Gemeinsame Landschaftsstücke; mit Bindestrich am Ende alle Spielarten.
const SHARED_PIECES: [&str; 5] = [
    "landschaft/himmel-striche",
    "landschaft/jungbaum-",
    "landschaft/nebel",
    "landschaft/schatten",
    "landschaft/wasser-striche",
];

/// Der Bau in der tiefsten Stufe der Insel.
#[derive(Clone, Debug, Default, PartialEq, Eq, PartialOrd, Ord)]
pub enum Lair {
    #[default]
    None,
    /// Kennung des Endbosses
    Boss(String),
    /// Es gibt einen Bau, der Boss ist noch nicht bekannt: der übliche der Tiefe.
    Usual,
}

/// Eine Ebene, wie die Insel sie braucht.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Need {
    pub level: String,
    pub lair: Lair,
    /// Welt-Skins (Basis → Ersatz)
    pub skins: Rc<BTreeMap<String, String>>,
}

/// Weiß, was zu einer Ebene gehört.
pub trait Book {
    /// Alle Stücke der Ebene außer den gemeinsamen als `gruppe/id`; mit Bindestrich am Ende alle, die so beginnen. Stücke, die
    /// es nicht gibt, überspringt das Laden.
    fn pieces(&self, need: &Need) -> Result<Vec<String>, String>;
    /// Prüft das geladene Paket; der Fehler nennt, was fehlt.
    fn check(&self, level: &str, art: &Painted) -> Result<(), String>;
}

/// Wie weit das Paket einer Ebene ist.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Pack {
    /// nicht verlangt
    Absent,
    Loading,
    Ready,
    /// fehlt oder ist kaputt: Papierschnitt
    Broken,
}

struct Level {
    need: Need,
    ids: BTreeSet<String>,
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
    broken: BTreeSet<String>,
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
        let mut p = Packs {
            shared: shared(&files),
            files,
            book,
            pieces: BTreeMap::new(),
            levels: Vec::new(),
            broken: BTreeSet::new(),
            load: None,
            dirty: false,
            epoch: 0,
            shelf: Shelf::default(),
        };
        p.want(&[first], &[]);
        if p.levels.is_empty() {
            // Schon die Tabelle der Ebene ist kaputt; Gemeinsames lädt sonst nur mit einer Ebene
            (p.dirty, p.load) = (false, Some(Load::start("", p.shared.iter(), &p.files, START_THREADS)));
        }
        p.advance(START_THREADS, c, None);
        match p.shared.iter().find(|id| !p.pieces.contains_key(*id)) {
            None => Ok(Some(p)),
            Some(id) => {
                let why = p.files.jobs(id).err().unwrap_or_else(|| format!("{id} nicht lesbar"));
                p.free_all(c);
                Err(why)
            }
        }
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
        let is = |list: &[Need], l: &Level| list.iter().any(|n| n.need_of(l));
        here.iter().take(LEVELS).for_each(|n| self.hold(n));
        // Was schon liegt, geht vor: Zwischen zwei Reisepunkten lüde sonst jeder Schritt um
        let (known, new): (Vec<&Need>, Vec<&Need>) = near
            .iter()
            .filter(|n| here.iter().all(|h| h.level != n.level))
            .partition(|n| self.levels.iter().any(|l| n.need_of(l)));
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
            .is_some_and(|load| self.urgent() != Some(&load.level));
    }

    /// Die Ebene, deren Paket als nächstes fehlt.
    fn urgent(&self) -> Option<&String> {
        self.levels.iter().find(|l| l.ready.is_none()).map(|l| &l.need.level)
    }

    /// Gibt alle Ebenen auf, die niemand mehr betritt (Inselwechsel).
    pub fn forget(&mut self, here: &[Need]) {
        let before = self.levels.len();
        self.levels.retain(|l| here.iter().any(|n| n.need_of(l)));
        self.dirty |= self.levels.len() != before;
    }

    /// Nimmt die Ebene auf bzw. frischt sie auf; ein anderer Endboss oder andere Skins ändern nur den Unterschied.
    fn hold(&mut self, n: &Need) {
        if self.broken.contains(&n.level) {
            return;
        }
        let at = self.levels.iter().position(|l| n.need_of(l));
        if let Some(l) = at.and_then(|i| self.levels.get_mut(i)) {
            l.idle = 0;
            if l.need == *n {
                return;
            }
        }
        let names = match self.book.pieces(n) {
            Ok(names) => names,
            Err(e) => return self.give_up(&n.level, &e),
        };
        let mut ids = self.files.matching(&names);
        ids.extend(self.files.at_home(&n.level).map(String::from));
        self.dirty = true;
        let Some(l) = at.and_then(|i| self.levels.get_mut(i)) else {
            self.levels.push(Level {
                need: n.clone(),
                ids,
                ready: None,
                idle: 0,
            });
            return;
        };
        if !ids.iter().all(|id| self.pieces.contains_key(id)) {
            l.ready = None;
        }
        (l.need, l.ids) = (n.clone(), ids);
    }

    /// Diese Ebene bleibt für den Rest des Programms beim Papierschnitt.
    fn give_up(&mut self, level: &str, err: &str) {
        log::warn(
            "🤒 Gemalte Ebene fehlt, Papierschnitt statt dessen",
            &[("ebene", &level), ("err", &err)],
        );
        self.levels.retain(|l| l.need.level != level);
        self.broken.insert(level.to_string());
        self.dirty = true;
    }

    pub fn state(&self, level: &str) -> Pack {
        if self.broken.contains(level) {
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

    /// Beginnt das dringendste fehlende Paket; `false`, wenn nichts fehlt.
    fn begin(&mut self, threads: usize) -> bool {
        let Some(l) = self.levels.iter().find(|l| l.ready.is_none()) else {
            return false;
        };
        let missing = self.shared.union(&l.ids).filter(|id| !self.pieces.contains_key(*id));
        self.load = Some(Load::start(&l.need.level, missing, &self.files, threads));
        true
    }

    /// Übernimmt ein fertiges Laden; fehlt der Ebene etwas, bleibt sie beim Papierschnitt.
    fn finish(&mut self, c: &mut dyn Canvas) {
        let Some(load) = self.load.take() else { return };
        let (level, pieces, errs) = load.done(c);
        self.dirty = true; // was nur dieses Laden wollte
        let mib = pieces.values().map(|p| p.bytes).sum::<u64>() >> 20;
        self.pieces.extend(pieces.into_iter().map(|(id, p)| (id, Rc::new(p))));
        let Some(l) = self.levels.iter_mut().find(|l| l.need.level == level) else {
            return;
        };
        let bad = errs.iter().find(|(id, _)| l.ids.contains(*id)).map(|(_, e)| e.clone());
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
            Err(e) => self.give_up(&level, &e),
        }
        self.trim(c);
    }

    /// Gibt Stücke frei, die keine Ebene mehr braucht, und bricht ein überholtes Laden ab.
    fn trim(&mut self, c: &mut dyn Canvas) -> bool {
        if !std::mem::take(&mut self.dirty) {
            return false;
        }
        let stale = |load: &mut Load| {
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
        let used: BTreeSet<&String> = self.levels.iter().flat_map(|l| &l.ids).chain(&self.shared).collect();
        self.pieces.retain(|id, p| {
            let keep = used.contains(id);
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
            pieces: self.pieces.clone(),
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

impl Need {
    fn need_of(&self, l: &Level) -> bool {
        self.level == l.need.level
    }
}

/// Gibt die Texturen eines Stücks frei.
pub(super) fn free(p: &Piece, c: &mut dyn Canvas) {
    for clip in p.clips.values() {
        c.free_texture(clip.tex);
        if let Some(g) = clip.glow {
            c.free_texture(g);
        }
    }
}

/// Die gemeinsamen Stücke unter allen vorhandenen.
pub(crate) fn shared(files: &Files) -> BTreeSet<String> {
    let mut out = files.matching(&SHARED_PIECES.map(String::from));
    let group = |id: &&str| SHARED_GROUPS.iter().any(|g| id.starts_with(g));
    out.extend(files.ids().filter(group).map(String::from));
    out.retain(|id| files.homes(id).is_none());
    out
}

#[cfg(test)]
#[path = "packs_tests.rs"]
mod packs_tests;
