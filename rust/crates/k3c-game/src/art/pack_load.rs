//! Ein Paket unterwegs: Fäden lesen und verkleinern die Blätter, der Hauptfaden lädt sie in Streifen hoch.

use std::collections::{BTreeMap, BTreeSet, VecDeque};
use std::rc::Rc;
use std::sync::Arc;

use k3c_platform::{Canvas, Pixels, Strip, TexId};

use super::background::{Background, Next};
use super::packs::free;
use super::painted::{Light, Piece};
use super::painted_files::{Files, Images, Job, Part as Loads};
use super::riders::light_of;

/// Ein Bild auf dem Weg zur Grafikkarte, von der größten Stufe zur kleinsten.
struct Part {
    tex: TexId,
    pixels: Arc<Pixels>,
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
    /// Farben, deren Licht noch nicht angekommen ist
    waiting: Vec<(usize, Images)>,
    /// gelesene Blätter
    read: usize,
    /// schon geladenes Licht der Reiter, deren Farbe dieses Laden bringt
    lights: BTreeMap<String, Rc<Piece>>,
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
            waiting: Vec::new(),
            read: 0,
            lights: BTreeMap::new(),
        }
    }

    /// Leiht den Farben der Reiter das Licht aus `have`.
    pub fn lit_by(mut self, have: &BTreeMap<String, Rc<Piece>>) -> Load {
        let lights = self.ids.iter().filter_map(|id| have.get_key_value(light_of(id)?));
        self.lights = lights.map(|(id, p)| (id.clone(), Rc::clone(p))).collect();
        self
    }

    /// Ob mit diesem Laden alles aus `ids` da ist.
    pub fn covers(&self, ids: &BTreeSet<String>, have: &BTreeMap<String, Rc<Piece>>) -> bool {
        ids.iter().all(|id| have.contains_key(id) || self.ids.contains(id))
    }

    /// Wie viel schon da ist (0 … 1): Das nächste Blatt kommt erst, wenn das vorige ganz oben liegt.
    #[allow(clippy::cast_precision_loss)]
    pub fn share(&self) -> f64 {
        let up = self.read.saturating_sub(usize::from(!self.parts.is_empty()));
        up as f64 / self.jobs.len().max(1) as f64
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
                Next::Got(i, images) => {
                    self.read += 1;
                    self.arrive(i, images, c);
                }
                Next::Later => return false,
                Next::End => {
                    let lost = self.waiting.drain(..).map(|(i, _)| self.jobs[i].id.clone());
                    self.errs
                        .extend(lost.map(|id| (id, "Normalen und Glut fehlen".to_string())));
                    return true;
                }
                Next::Lost => {
                    let why = "Lesefaden abgebrochen".to_string();
                    self.errs.extend(self.ids.iter().map(|id| (id.clone(), why.clone())));
                    return true;
                }
            }
        }
    }

    /// Ein gelesenes Blatt ist da; wer auf es gewartet hat, kommt gleich mit.
    fn arrive(&mut self, i: usize, images: Result<Images, String>, c: &mut dyn Canvas) {
        let job = Arc::clone(&self.jobs[i]);
        let images = match images {
            Ok(images) => images,
            Err(e) => {
                self.errs.insert(job.id.clone(), e);
                return;
            }
        };
        if lender(&job).is_some_and(|(id, anim)| self.light(id, anim).is_none()) {
            self.waiting.push((i, images));
            return;
        }
        self.take(&job, images, c);
        let ready = |(i, _): &mut (usize, Images)| lender(&self.jobs[*i]) == Some((job.id.as_str(), job.anim.as_str()));
        let twins: Vec<_> = self.waiting.extract_if(.., ready).collect();
        for (i, images) in twins {
            let twin = Arc::clone(&self.jobs[i]);
            self.take(&twin, images, c);
        }
    }

    /// Normalen und Glut der Bewegung, aus diesem Laden oder schon da.
    fn light(&self, id: &str, anim: &str) -> Option<Light> {
        let piece = self.pieces.get(id).or_else(|| self.lights.get(id).map(Rc::as_ref));
        piece?.lights.get(anim).copied()
    }

    /// Legt die Texturen eines gelesenen Blatts an; der Inhalt folgt in Streifen.
    fn take(&mut self, job: &Job, images: Images, c: &mut dyn Canvas) {
        let bytes = images.bytes();
        let mut fresh = Vec::new();
        let mut space = |pixels: Option<Arc<Pixels>>, normal| {
            let pixels = pixels?;
            let tex = c.texture_space(&pixels, normal);
            fresh.push((tex, pixels));
            Some(tex)
        };
        let lent = lender(job).and_then(|(id, anim)| self.light(id, anim));
        let own = Light {
            normal: space(images.normal, None),
            glow: space(images.glow, None),
        };
        let light = lent.unwrap_or(own);
        let tex = space(images.color, light.normal);
        let piece = self.pieces.entry(job.id.clone()).or_default();
        piece.bytes += bytes;
        if lent.is_none() {
            piece.lights.insert(job.anim.clone(), own);
        }
        if let Some(tex) = tex {
            piece.clips.insert(job.anim.clone(), job.clip(tex, light.glow));
        }
        if !job.points().is_empty() {
            piece.points.insert(job.anim.clone(), job.points().clone());
        }
        if let Some(at) = job.hit() {
            piece.hits.insert(job.anim.clone(), at);
        }
        for (tex, pixels) in fresh {
            self.parts.push_back(Part {
                tex,
                pixels,
                level: 0,
                row: 0,
            });
        }
    }

    /// Ebene, vollständige Stücke und die Fehler je Stück; halbe Stücke gibt es frei.
    pub fn done(mut self, c: &mut dyn Canvas) -> (String, BTreeMap<String, Piece>, BTreeMap<String, String>) {
        // Ohne sein Licht ist auch die Farbe eines Reiters verloren
        let dark = |id: &&String| light_of(id).is_some_and(|light| self.errs.contains_key(light));
        let dark: Vec<String> = self.pieces.keys().filter(dark).cloned().collect();
        self.errs
            .extend(dark.into_iter().map(|id| (id, "Normalen und Glut fehlen".to_string())));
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

/// Stück und Bewegung, deren Normalen und Glut der Job mitnutzt.
fn lender(job: &Job) -> Option<(&str, &str)> {
    match job.part {
        Loads::Color => Some((light_of(&job.id)?, job.anim.split('@').next()?)),
        Loads::Whole | Loads::Light => Some((&job.id, job.shares()?)),
    }
}
