//! Ein Paket unterwegs: Fäden lesen und verkleinern die Blätter, der Hauptfaden lädt sie in Streifen hoch.

use std::collections::{BTreeMap, BTreeSet, VecDeque};
use std::rc::Rc;
use std::sync::Arc;

use k3c_platform::{Canvas, Pixels, Strip, TexId};

use super::background::{Background, Next};
use super::packs::free;
use super::painted::Piece;
use super::painted_files::{Files, Images, Job};

/// Ein Bild auf dem Weg zur Grafikkarte, von der größten Stufe zur kleinsten.
struct Part {
    tex: TexId,
    pixels: Arc<Pixels>,
    normal: bool,
    level: u32,
    row: u32,
}

impl Part {
    /// Schreibt so viele Zeilen, wie in `room` passen; `true`, wenn das Bild fertig ist.
    fn pump(&mut self, c: &mut dyn Canvas, room: &mut u64) -> bool {
        while (self.level as usize) < self.pixels.levels().len() {
            let (w, h) = self.pixels.level_size(self.level);
            let line = u64::from(w) * 4;
            let n = u32::try_from(*room / line).unwrap_or(u32::MAX).min(h - self.row);
            if n == 0 {
                return false;
            }
            *room -= u64::from(n) * line;
            let strip = Strip {
                pixels: Arc::clone(&self.pixels),
                normal: self.normal,
                level: self.level,
                rows: self.row..self.row + n,
            };
            c.texture_rows(self.tex, strip);
            self.row += n;
            if self.row == h {
                (self.level, self.row) = (self.level + 1, 0);
            }
        }
        true
    }
}

pub struct Load {
    pub level: String,
    /// alle Stücke dieses Ladens
    ids: BTreeSet<String>,
    jobs: Vec<Arc<Job>>,
    reader: Background<Result<Images, String>>,
    pieces: BTreeMap<String, Piece>,
    parts: VecDeque<Part>,
    errs: BTreeMap<String, String>,
}

impl Load {
    pub fn start<'a>(level: &str, ids: impl Iterator<Item = &'a String>, files: &Files, threads: usize) -> Load {
        let ids: BTreeSet<String> = ids.cloned().collect();
        let (mut jobs, mut errs) = (Vec::new(), BTreeMap::new());
        for id in &ids {
            match files.jobs(id) {
                Ok(list) => jobs.extend(list.iter().map(Arc::clone)),
                Err(e) => {
                    errs.insert(id.clone(), e);
                }
            }
        }
        let list = jobs.clone();
        Load {
            level: level.to_string(),
            ids,
            reader: Background::start(jobs.len(), threads, move |i| list[i].read()),
            jobs,
            pieces: BTreeMap::new(),
            parts: VecDeque::new(),
            errs,
        }
    }

    /// Ob mit diesem Laden alles aus `ids` da ist.
    pub fn covers(&self, ids: &BTreeSet<String>, have: &BTreeMap<String, Rc<Piece>>) -> bool {
        ids.iter().all(|id| have.contains_key(id) || self.ids.contains(id))
    }

    /// Lädt höchstens `room` Byte hoch, mit `None` alles; `true`, wenn das Paket ganz auf der Grafikkarte liegt.
    pub fn step(&mut self, c: &mut dyn Canvas, room: Option<&mut u64>) -> bool {
        let wait = room.is_none();
        let mut all = u64::MAX;
        let room = room.unwrap_or(&mut all);
        loop {
            while let Some(p) = self.parts.front_mut() {
                if !p.pump(c, room) {
                    return false;
                }
                self.parts.pop_front();
            }
            match self.reader.next(wait) {
                Next::Got(i, images) => self.take(i, images, c),
                Next::Later => return false,
                Next::End => return true,
                Next::Lost => {
                    let why = "Lesefaden abgebrochen".to_string();
                    self.errs.extend(self.ids.iter().map(|id| (id.clone(), why.clone())));
                    return true;
                }
            }
        }
    }

    /// Legt die Texturen eines gelesenen Blatts an; der Inhalt folgt in Streifen.
    fn take(&mut self, i: usize, images: Result<Images, String>, c: &mut dyn Canvas) {
        let job = Arc::clone(&self.jobs[i]);
        let images = match images {
            Ok(images) => images,
            Err(e) => {
                self.errs.insert(job.id.clone(), e);
                return;
            }
        };
        let bytes = images.bytes();
        let tex = c.texture_space(&images.color, images.normal.is_some());
        let glow = images.glow.map(|g| (c.texture_space(&g, false), g));
        let piece = self.pieces.entry(job.id.clone()).or_default();
        piece.bytes += bytes;
        piece
            .clips
            .insert(job.anim.clone(), job.clip(tex, glow.as_ref().map(|g| g.0)));
        if !job.points().is_empty() {
            piece.points.insert(job.anim.clone(), job.points().clone());
        }
        if let Some(at) = job.hit() {
            piece.hits.insert(job.anim.clone(), at);
        }
        let color = Some((tex, images.color, false));
        let normal = images.normal.map(|n| (tex, n, true));
        let glow = glow.map(|(t, g)| (t, g, false));
        for (tex, pixels, normal) in [color, normal, glow].into_iter().flatten() {
            self.parts.push_back(Part {
                tex,
                pixels,
                normal,
                level: 0,
                row: 0,
            });
        }
    }

    /// Ebene, vollständige Stücke und die Fehler je Stück; halbe Stücke gibt es frei.
    pub fn done(mut self, c: &mut dyn Canvas) -> (String, BTreeMap<String, Piece>, BTreeMap<String, String>) {
        for id in self.errs.keys() {
            if let Some(p) = self.pieces.remove(id) {
                free(&p, c);
            }
        }
        (self.level, self.pieces, self.errs)
    }

    /// Bricht ab und gibt frei, was schon angelegt ist.
    pub fn abort(self, c: &mut dyn Canvas) {
        self.pieces.values().for_each(|p| free(p, c));
    }
}
