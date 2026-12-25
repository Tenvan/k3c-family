//! Einzeln geladene gemalte Bilder, die in keinem Paket stehen (Ladebilder, Weltkarten, Trophäen; `weltbilder/`). Wer eins
//! zeichnet, fragt es in jedem Bild an; was ein Bild lang niemand angefragt hat, wird wieder freigegeben. So liegt ein
//! großes Bild (rund 26 MB) nur auf der Grafikkarte, solange es zu sehen ist. Gelesen und verkleinert wird in Fäden,
//! hochgeladen in Streifen wie bei den Paketen (`pack_load.rs`).

use std::collections::{BTreeMap, BTreeSet};

use k3c_platform::{Canvas, log};

use super::Library;
use super::chartpack::ChartPack;
use super::pack_load::Load;
use super::packs::{ROOM, free};
use super::painted::{Clip, Piece};
use super::painted_files::Files;

/// Fäden, die die Lagen eines Bilds lesen.
const READERS: usize = 3;

struct Held {
    load: Option<Load>,
    piece: Option<Piece>,
    /// in diesem Bild angefragt
    used: bool,
}

/// So viel eines Bilds bekommt ein ladendes Bild neben dem laufenden Spiel sicher; der Rest von [`ROOM`] gehört der Ebene.
const SHARE: u64 = 3 << 20;

/// Was gerade angefragt ist.
pub struct Stills {
    held: BTreeMap<String, Held>,
    broken: BTreeSet<String>,
    /// Rest des Hochlade-Budgets dieses Bilds in Byte
    room: u64,
    /// Aufnahmen: in einem Zug laden, damit das Bild nur vom Takt abhängt
    pub at_once: bool,
    /// Das Bildpaket der Seekarte (`chartpack.rs`)
    pub chart: ChartPack,
}

impl Default for Stills {
    fn default() -> Stills {
        Stills {
            held: BTreeMap::new(),
            broken: BTreeSet::new(),
            room: ROOM,
            at_once: false,
            chart: ChartPack::default(),
        }
    }
}

impl Stills {
    /// Fragt das Stück `id` für dieses Bild an und lädt daran weiter; `true`, wenn es ganz auf der Grafikkarte liegt.
    fn request(&mut self, id: &str, files: &Files, c: &mut dyn Canvas) -> bool {
        if self.broken.contains(id) {
            return false;
        }
        if !self.held.contains_key(id) {
            let ids = [id.to_string()];
            let load = Load::start("", ids.iter(), files, READERS);
            let held = Held {
                load: Some(load),
                piece: None,
                used: true,
            };
            self.held.insert(id.to_string(), held);
        }
        let room = (!self.at_once).then_some(&mut self.room);
        let Some(held) = self.held.get_mut(id) else {
            return false;
        };
        held.used = true;
        if held.load.as_mut().is_some_and(|l| l.step(c, room))
            && let Some(load) = held.load.take()
        {
            let (_, mut pieces, errs) = load.done(c);
            held.piece = pieces.remove(id);
            if let Some(e) = errs.get(id) {
                log::warn(
                    "🤒 Gemaltes Bild fehlt, der bisherige Weg gilt",
                    &[("bild", &id), ("err", e)],
                );
                self.broken.insert(id.to_string());
                self.held.remove(id);
                return false;
            }
        }
        self.held.get(id).is_some_and(|h| h.piece.is_some())
    }

    /// Legt fertige Bilder ohne Laden bereit.
    #[cfg(test)]
    pub(super) fn lay(&mut self, pieces: impl Iterator<Item = (String, Piece)>) {
        self.held.extend(pieces.map(|(id, p)| {
            let held = Held {
                load: None,
                piece: Some(p),
                used: true,
            };
            (id, held)
        }));
    }

    /// Beginnt ein neues Bild: gibt frei, was im letzten niemand angefragt hat.
    fn turn(&mut self, c: &mut dyn Canvas) {
        self.room = ROOM;
        self.chart.turn(c);
        self.held.retain(|_, h| {
            if std::mem::take(&mut h.used) {
                return true;
            }
            if let Some(load) = h.load.take() {
                load.abort(c);
            }
            if let Some(p) = &h.piece {
                free(p, c);
            }
            false
        });
    }
}

impl Library {
    /// Fragt das Paket der Seekarte für dieses Bild an und lädt häppchenweise weiter; `true`, sobald alles liegt.
    pub fn chart_request(&mut self, c: &mut dyn Canvas) -> bool {
        let Some(p) = self.packs.as_ref() else {
            return false;
        };
        let room = (!self.stills.at_once).then_some(&mut self.stills.room);
        self.stills.chart.request(p.files(), c, room)
    }

    /// Wie `chart_request`, aus dem Hochladebudget `room` des Aufrufers: Es bleibt der Rest darin, und spätere Anfragen
    /// dieses Bilds bekommen auch nur ihn.
    pub fn chart_share(&mut self, c: &mut dyn Canvas, room: &mut u64) -> bool {
        self.stills.room = self.stills.room.min(*room);
        let ready = self.chart_request(c);
        *room = (*room).min(self.stills.room);
        ready
    }

    /// Ob es das gemalte Bild `id` gibt (Manifest lesbar, noch nicht als kaputt erkannt).
    pub fn still_has(&self, id: &str) -> bool {
        !self.stills.broken.contains(id) && self.packs.as_ref().is_some_and(|p| p.files().jobs(id).is_ok())
    }

    /// Fragt das Bild für dieses Bild an; `true`, sobald es gezeichnet werden kann.
    pub fn still(&mut self, id: &str, c: &mut dyn Canvas) -> bool {
        let Some(p) = self.packs.as_ref() else {
            return false;
        };
        self.stills.request(id, p.files(), c)
    }

    /// Was das laufende Spiel in diesem Bild für das ladende Bild freihält.
    pub fn stills_share(&self) -> u64 {
        let loads = self.stills.held.values().any(|h| h.load.is_some());
        if loads { SHARE } else { 0 }
    }

    /// Alles, was in diesem Bild noch hochgeladen werden darf.
    pub fn leave_room(&mut self, room: u64) {
        self.stills.room = room;
    }

    /// Ob die Bilder der Seekarte liegen oder laden.
    pub fn chart_held(&self) -> bool {
        self.stills.chart.held()
    }

    /// Ob ein großes Bild neben den Ebenen liegt oder lädt; dann bleibt kein Platz für Vorgeladenes.
    pub fn stills_busy(&self) -> bool {
        self.chart_held() || !self.stills.held.is_empty()
    }

    /// Bewegung `anim` eines angefragten und fertig geladenen Bilds.
    pub fn still_clip(&self, id: &str, anim: &str) -> Option<Clip> {
        self.stills.held.get(id)?.piece.as_ref()?.clips.get(anim).copied()
    }

    /// Ids aller gerade gehaltenen Bilder (geladen oder unterwegs), für Tests und Protokoll.
    pub fn stills_held(&self) -> impl Iterator<Item = &str> {
        self.stills.held.keys().map(String::as_str)
    }

    /// Einmal je Bild vor dem Zeichnen: gibt nicht mehr gezeigte Bilder frei.
    pub fn turn_stills(&mut self, c: &mut dyn Canvas) {
        self.stills.turn(c);
    }
}
