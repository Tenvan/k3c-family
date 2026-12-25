//! Gemalte Grafik ohne Bilder für Tests: Maße, Merkpunkte und Treffer kommen aus den Manifesten, die Texturen sind
//! erfunden. So lässt sich in Sekunden zeichnen, was eine Ebene des Spiels lädt, ohne ein Blatt zu lesen.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use k3c_platform::TexId;

use super::Library;
use super::packs::{Book, Packs};
use super::painted::{Light, Painted, Piece};
use super::painted_files::{Files, Job, Part};
use super::riders::joined;

/// Alle Blätter von der Platte.
pub struct Dry {
    pieces: BTreeMap<String, Rc<Piece>>,
}

impl Dry {
    pub fn read(files: &Files) -> Dry {
        let mut next = 0;
        let mut fresh = || {
            next += 1;
            TexId(next + 1_000_000)
        };
        let mut whole = |id: &str| {
            let mut out = Piece::default();
            for job in files.jobs(id).unwrap() {
                lay(&mut out, job, &mut fresh);
            }
            Rc::new(out)
        };
        let pieces = files.ids().map(|id| (id.to_string(), whole(id))).collect();
        Dry { pieces }
    }

    /// Der Stand, in dem nur `ids` liegen und nur `level` vollständig geladen ist (zum `epoch`-ten Mal).
    pub fn painted(&self, ids: &BTreeSet<String>, level: &str, epoch: u64) -> Rc<Painted> {
        let pieces = ids.iter().map(|id| (id.clone(), Rc::clone(&self.pieces[id])));
        Rc::new(Painted {
            pieces: joined(&pieces.collect()),
            levels: Some(BTreeMap::from([(level.to_string(), epoch)])),
        })
    }

    fn whole(&self, prefix: &str) -> impl Iterator<Item = (String, Piece)> {
        let own = self.pieces.iter().filter(move |(id, _)| id.starts_with(prefix));
        own.map(|(id, p)| (id.clone(), Piece::clone(p)))
    }
}

/// Nur die Stücke `ids` aus den Blättern des Repos, alles geladen; `None` ohne gerenderte Grafik (die CI verlangt sie).
pub fn sheets(ids: &[&str]) -> Option<Rc<Painted>> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik");
    let files = Files::scan(&dir).unwrap();
    let Some(files) = files.filter(|f| f.ids().next().is_some()) else {
        let must = std::env::var_os("K3C_PAINTED_REQUIRE").is_some();
        assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return None;
    };
    let mut next = 0;
    let mut fresh = || {
        next += 1;
        TexId(next + 2_000_000)
    };
    let mut pieces = BTreeMap::new();
    for id in ids {
        let mut piece = Piece::default();
        let jobs = files.jobs(id).unwrap_or_else(|e| panic!("{id}: {e}"));
        jobs.iter().for_each(|job| lay(&mut piece, job, &mut fresh));
        pieces.insert((*id).to_string(), Rc::new(piece));
    }
    Some(Rc::new(Painted { pieces, levels: None }))
}

fn lay(out: &mut Piece, job: &Job, fresh: &mut dyn FnMut() -> TexId) {
    let glow = job.glows().then(&mut *fresh);
    if job.part != Part::Light {
        out.clips.insert(job.anim.clone(), job.clip(fresh(), glow));
    }
    if job.part != Part::Color {
        out.lights.insert(job.anim.clone(), Light { normal: None, glow });
    }
    if !job.points().is_empty() {
        out.points.insert(job.anim.clone(), job.points().clone());
    }
    if let Some(at) = job.hit() {
        out.hits.insert(job.anim.clone(), at);
    }
}

impl Library {
    /// Legt alle Einzelbilder und die Seekarte bereit; die Ebenen kommen mit [`Dry::painted`].
    pub fn lay_dry(&mut self, dry: &Dry, files: Files, book: Box<dyn Book>) {
        self.packs = Some(Packs::empty(files, book));
        self.stills.lay(dry.whole("weltbilder/"));
        self.stills.chart.lay(dry.whole("seekarte/"));
    }
}
