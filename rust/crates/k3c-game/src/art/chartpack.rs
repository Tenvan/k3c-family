//! Eigenes Bildpaket der gemalten Seekarte (B-1382, NW8.3): alle Blätter unter `gemalt/seekarte/` (rund 60 MiB). Es lädt,
//! solange jemand es anfragt (Monarch nahe am Schiff, offene Karte, Fahrt), in Fäden und häppchenweise, und wird frei,
//! wenn [`KEEP`] Bilder lang niemand fragt. Fehlt ein Blatt, bleibt die Karte aus Flächen.

use std::collections::BTreeMap;

use k3c_platform::{Canvas, log};

use super::pack_load::Load;
use super::packs::free;
use super::painted::{Clip, Piece};
use super::painted_files::Files;

/// Ordner der Stücke der Karte.
const PREFIX: &str = "seekarte/";
/// Bilder ohne Anfrage, nach denen das Paket frei wird (2 s bei 60 Hz): Wer am Schiff hin und her geht, lädt nicht neu.
pub const KEEP: u32 = 120;
/// Fäden zum Lesen.
const READERS: usize = 4;

#[derive(Default)]
pub struct ChartPack {
    load: Option<Load>,
    pieces: BTreeMap<String, Piece>,
    idle: u32,
    broken: bool,
}

impl ChartPack {
    pub(super) fn request(&mut self, files: &Files, c: &mut dyn Canvas, room: Option<&mut u64>) -> bool {
        self.idle = 0;
        if self.broken {
            return false;
        }
        if self.load.is_none() && self.pieces.is_empty() {
            let ids: Vec<String> = files
                .ids()
                .filter(|id| id.starts_with(PREFIX))
                .map(String::from)
                .collect();
            if ids.is_empty() {
                self.broken = true;
                return false;
            }
            self.load = Some(Load::start("", ids.iter(), files, READERS));
        }
        if self.load.as_mut().is_some_and(|l| l.step(c, room))
            && let Some(load) = self.load.take()
        {
            let (_, pieces, errs) = load.done(c);
            self.pieces = pieces;
            if let Some((id, e)) = errs.iter().next() {
                log::warn(
                    "🤒 Gemalte Seekarte unvollständig, Karte aus Flächen",
                    &[("bild", id), ("err", e)],
                );
                self.clear(c);
                self.broken = true;
            } else {
                let mib = self.pieces.values().map(|p| p.bytes).sum::<u64>() >> 20;
                log::info("📂 Seekarte geladen", &[("mib", &mib)]);
            }
        }
        self.ready()
    }

    /// Ein neues Bild: zählt die Bilder ohne Anfrage und gibt danach frei.
    pub(super) fn turn(&mut self, c: &mut dyn Canvas) {
        if self.load.is_none() && self.pieces.is_empty() {
            return;
        }
        self.idle += 1;
        if self.idle > KEEP {
            self.clear(c);
            log::info("🧹 Seekarte freigegeben", &[]);
        }
    }

    fn clear(&mut self, c: &mut dyn Canvas) {
        if let Some(load) = self.load.take() {
            load.abort(c);
        }
        self.pieces.values().for_each(|p| free(p, c));
        self.pieces.clear();
    }

    /// Legt die Blätter ohne Laden bereit.
    #[cfg(test)]
    pub(super) fn lay(&mut self, pieces: impl Iterator<Item = (String, Piece)>) {
        self.pieces = pieces.collect();
    }

    /// Ob alle Blätter auf der Grafikkarte liegen.
    pub fn ready(&self) -> bool {
        self.load.is_none() && !self.pieces.is_empty()
    }

    /// Ob etwas geladen ist oder lädt.
    pub fn held(&self) -> bool {
        self.load.is_some() || !self.pieces.is_empty()
    }

    /// Bewegung `anim` des Stücks `id`, solange das Paket ganz liegt.
    pub fn clip(&self, id: &str, anim: &str) -> Option<Clip> {
        if !self.ready() {
            return None;
        }
        self.pieces.get(id)?.clips.get(anim).copied()
    }
}

#[cfg(test)]
#[path = "chartpack_tests.rs"]
mod chartpack_tests;
