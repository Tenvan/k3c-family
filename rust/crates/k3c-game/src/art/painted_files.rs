//! Gemalte Blätter auf der Platte: Manifeste einmal beim Start, die Bilder erst, wenn ein Paket sie braucht. Lesen und
//! Verkleinern laufen in jedem Faden, die Zeichenfläche kennt dieses Modul nicht.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Display;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use k3c_platform::{Pixels, TexId};
use serde::Deserialize;

use super::arms::ARMS;
use super::pack_homes::Homes;
use super::painted::{Clip, Points};
use super::png::{Rgba, read_png, read_png_raw};
use super::regrid::regrid;
use super::riders::RIDERS;
use cut::shrink;

#[path = "painted_files_check.rs"]
mod check;
#[path = "painted_files_cut.rs"]
mod cut;
#[cfg(test)]
#[path = "painted_files_plan.rs"]
mod plan;

/// Unterordner der gemalten Blätter im Grafik-Ordner.
pub const DIR: &str = "gemalt";
/// Rahmen-Einheiten je Unit (wie beim Papierschnitt).
const FRAME_PER_UNIT: f32 = 32.0;
/// Gruppen mit Figuren und die Dichte (Punkte je Unit), ab der ihre Normalen in halber Auflösung genügen.
const FIGURES: [&str; 4] = ["figuren/", "gegner/", "reittiere/", "truppen/"];
const FINE: f32 = 40.0;
/// Gruppen, deren Glut dann ebenfalls in halber Auflösung genügt.
const SOFT: [&str; 5] = ["effekte/", "gebaeude", "objekte/", "reittiere/", "zauber/"];

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
struct AnimRow {
    frames: i64,
    fps: f64,
    datei: String,
    rahmen: [f32; 4],
    #[serde(rename = "frameW")]
    frame_w: i64,
    #[serde(rename = "frameH")]
    frame_h: i64,
    spalten: i64,
    normalen: Option<String>,
    glut: Option<String>,
    weg: f64,
    punkte: Points,
    treffer: Option<f64>,
    /// Die Deckkraft der Normalen trägt den Stoff in Spielerfarbe.
    maske: bool,
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct ManifestRow {
    /// Datenbild: Die Deckkraft trägt einen Wert, Farben bleiben unverändert.
    roh: bool,
    /// Ordner des Malers (`tools/paint/assets/<quelle>`)
    quelle: String,
    animationen: BTreeMap<String, AnimRow>,
}

/// Eine Bewegung eines Stücks vor dem Lesen.
#[derive(Clone, Debug)]
pub struct Job {
    /// `gruppe/id`
    pub id: String,
    pub anim: String,
    dir: PathBuf,
    raw: bool,
    row: AnimRow,
    /// Bewegung der Grundfarbe, deren Normalen und Glut bytegleich sind: Sie liegen dann nur einmal auf der Karte
    shares: Option<String>,
    /// Dicht gepackt laden (`painted_files_cut.rs`)
    tight: bool,
}

/// Die Bilder einer Bewegung, fertig zum Hochladen.
pub struct Images {
    pub color: Arc<Pixels>,
    pub normal: Option<Arc<Pixels>>,
    pub glow: Option<Arc<Pixels>>,
}

impl Images {
    /// Belegter Texturspeicher in Byte samt Verkleinerungsstufen.
    pub fn bytes(&self) -> u64 {
        let light = [&self.normal, &self.glow].into_iter().flatten();
        self.color.bytes() + light.map(|p| p.bytes()).sum::<u64>()
    }
}

impl Job {
    /// Liest Farbe, Normalen und Glut, prüft sie gegen das Manifest und rechnet die Verkleinerungsstufen.
    pub fn read(&self) -> Result<Images, String> {
        let open = |name: &str, raw: bool| {
            let path = self.dir.join(name);
            let img = if raw { read_png_raw(&path) } else { read_png(&path) };
            img.map_err(|e| format!("{}: {e}", path.display()))
        };
        let optional = |name: &Option<String>, raw| {
            let own = name.as_deref().filter(|_| self.lit());
            own.map(|n| open(n, raw)).transpose()
        };
        let color = open(&self.row.datei, self.raw)?;
        // Mit Maske trägt die Deckkraft der Normalen den Stoff, ihre Werte sind gerade
        let (normal, glow) = (
            optional(&self.row.normalen, self.row.maske)?,
            optional(&self.row.glut, false)?,
        );
        if !self.fits(&color, [&normal, &glow]) {
            return Err(format!("{}/{}: Maße passen nicht zum Manifest", self.id, self.anim));
        }
        let r = &self.row;
        let (frames, frame, from, to) = (r.frames, (r.frame_w, r.frame_h), r.spalten, self.columns());
        let even = |i: Rgba| regrid(i, frames, frame, from, to);
        let (color, normal, glow) = (even(color), normal.map(even), glow.map(even));
        // Die Glut liegt für sich: Meist leuchten nur Augen und Klinge
        let (body, light) = (self.cut(&color), glow.as_ref().and_then(|g| self.cut(g)));
        let (half_normal, half_glow) = self.halves();
        Ok(Images {
            color: shrink(color, false, body.as_ref()),
            normal: normal.map(|i| shrink(i, half_normal, body.as_ref())),
            glow: glow.map(|i| shrink(i, half_glow, light.as_ref())),
        })
    }

    /// Ob der Job Normalen und Glut selbst lädt.
    fn lit(&self) -> bool {
        self.shares.is_none()
    }

    /// Ob Normalen und Glut in halber Auflösung genügen. Bei Figuren in voller Dichte sieht man den Unterschied auch bei Full HD
    /// nicht (verglichen bei Tag, Nacht und am Feuer); grob gemalte Wesen streckt das Bild schon, dort würde er sichtbar. Ihre
    /// Glut bleibt ganz, sonst verlieren kleine Augen und Kristalle ihre Zeichnung. Bauten, Dinge und Zauber halten es wie die
    /// Reiter (B-1373): Ihr Licht ist weich gemalt, scharf ist nur die Farbe.
    fn halves(&self) -> (bool, bool) {
        let of = |groups: &[&str]| groups.iter().any(|g| self.id.starts_with(g));
        let fine = self.density() >= FINE;
        let soft = of(&[RIDERS, ARMS]) || of(&SOFT);
        (fine && (soft || of(&FIGURES)), fine && soft)
    }

    /// Gemalte Punkte je Unit.
    #[allow(clippy::cast_precision_loss)]
    fn density(&self) -> f32 {
        self.row.frame_w as f32 / self.row.rahmen[2].max(1e-3) * FRAME_PER_UNIT
    }

    /// Ob die Bilder zum Manifest passen: Raster samt aller Zeilen, Rahmen mit Größe, alle gleich groß.
    fn fits(&self, color: &Rgba, light: [&Option<Rgba>; 2]) -> bool {
        let r = &self.row;
        let (w, h) = self.grid();
        r.frame_w > 0
            && r.frame_h > 0
            && r.rahmen[2] > 0.0
            && r.rahmen[3] > 0.0
            && i64::from(color.width) >= w
            && i64::from(color.height) >= h
            && light
                .into_iter()
                .flatten()
                .all(|i| (i.width, i.height) == (color.width, color.height))
    }

    /// Die Bewegung, deren Normalen und Glut diese mitnutzt.
    pub fn shares(&self) -> Option<&str> {
        self.shares.as_deref()
    }

    /// Ob die Normalen den Stoff in Spielerfarbe tragen.
    pub fn has_cloth(&self) -> bool {
        self.row.maske && self.row.normalen.is_some()
    }

    pub fn hit(&self) -> Option<f64> {
        self.row.treffer.filter(|t| *t >= 0.0)
    }

    pub fn points(&self) -> &Points {
        &self.row.punkte
    }

    #[allow(clippy::cast_precision_loss)]
    pub fn clip(&self, tex: TexId, glow: Option<TexId>) -> Clip {
        let r = &self.row;
        let (w, h, f) = (r.frame_w as f32, r.frame_h as f32, r.rahmen);
        let density = w / f[2].max(1e-3);
        Clip {
            tex,
            glow,
            frames: r.frames.max(1),
            fps: r.fps,
            w,
            h,
            columns: self.columns(),
            foot: (-f[0] * density, -f[1] * density),
            density: density * FRAME_PER_UNIT,
            stride: r.weg.max(0.0),
        }
    }
}

type Jobs = Vec<Arc<Job>>;

/// Alle Stücke unter `<grafik>/gemalt`; ein kaputtes Manifest betrifft nur sein Stück.
#[derive(Debug, Default)]
pub struct Files {
    pieces: BTreeMap<String, Result<Jobs, String>>,
    /// Stück → Quellgruppe
    sources: BTreeMap<String, String>,
    pub(crate) homes: Homes,
}

impl Files {
    /// Liest alle Manifeste; `None`, wenn es den Ordner nicht gibt.
    pub fn scan(grafik: &Path) -> Result<Option<Files>, String> {
        let root = grafik.join(DIR);
        if !root.is_dir() {
            return Ok(None);
        }
        let mut out = Files {
            homes: Homes::load(),
            ..Files::default()
        };
        for group in folders(&root)? {
            for dir in folders(&group)? {
                let path = dir.join("manifest.json");
                if path.is_file() {
                    // sonst halb geschriebener Ordner eines laufenden Malers
                    let id = format!("{}/{}", name(&group), name(&dir));
                    out.add(id, &dir, &path);
                }
            }
        }
        Ok(Some(out))
    }

    /// Liest das Manifest des Stücks `id`. Zeigt niemand eine Bewegung, fehlt das Stück
    /// ganz: Jedes vorhandene hat etwas zu laden oder einen Fehler, sonst käme das Laden nie ans Ende.
    fn add(&mut self, id: String, dir: &Path, path: &Path) {
        match manifest(&id, dir, path) {
            Ok((source, jobs)) if jobs.is_empty() => {
                let e = format!("{}: keine Bewegung", path.display());
                self.sources.insert(id.clone(), source); // der Fehler trifft nur die Ebenen seiner Gruppe
                self.pieces.insert(id, Err(e));
            }
            Ok((source, mut jobs)) => {
                jobs.retain(|j| self.homes.shows(&id, &j.anim));
                if !jobs.is_empty() {
                    self.sources.insert(id.clone(), source);
                    self.pieces.insert(id, Ok(jobs.into_iter().map(Arc::new).collect()));
                }
            }
            Err(e) => {
                self.pieces.insert(id, Err(e));
            }
        }
    }

    pub fn ids(&self) -> impl Iterator<Item = &str> {
        self.pieces.keys().map(String::as_str)
    }

    /// Die vorhandenen Stücke zu `names`: `gruppe/id`, mit Bindestrich am Ende alle, die so beginnen.
    pub fn matching(&self, names: &[String]) -> BTreeSet<String> {
        let mut out = BTreeSet::new();
        for n in names {
            if n.ends_with('-') {
                let family = self.pieces.range(n.clone()..).map(|(id, _)| id);
                out.extend(family.take_while(|id| id.starts_with(n.as_str())).cloned());
            } else if self.pieces.contains_key(n) {
                out.insert(n.clone());
            }
        }
        out
    }

    /// Streicht die Grundgegner, die der Ersatz der Welt (`skins`) verdrängt, wenn dessen gemaltes Blatt dabei ist.
    pub fn drop_replaced(&self, ids: &mut BTreeSet<String>, skins: &BTreeMap<String, String>) {
        for (base, to) in skins.iter().filter(|(base, _)| base.starts_with("gegner/")) {
            if ids.contains(to) {
                ids.remove(base);
            }
        }
    }

    /// Die Ebenen, denen die Daten das Stück zuordnen; ohne Zuordnung `None`.
    pub fn homes(&self, id: &str) -> Option<&[String]> {
        let levels = self.homes.groups.get(self.sources.get(id)?)?;
        Some(levels)
    }

    /// Die vorhandenen Stücke, die nur die Welt `world` zeigt.
    pub fn of_world(&self, world: &str) -> BTreeSet<String> {
        self.homes
            .worlds
            .get(world)
            .map_or_else(BTreeSet::new, |n| self.matching(n))
    }

    /// Die Stücke der Welt `world`, die in ihrer Ebene `level` vorkommen können.
    pub fn of_level(&self, world: &str, level: &str) -> BTreeSet<String> {
        let mut out = self.of_world(world);
        out.retain(|id| self.homes.lives_in(id, level));
        out
    }

    /// Die vorhandenen Stücke aller Welten; keines davon ist gemeinsam.
    pub fn world_bound(&self) -> BTreeSet<String> {
        self.homes.worlds.keys().flat_map(|w| self.of_world(w)).collect()
    }

    /// Die Stücke, die die Daten der Ebene zuordnen.
    pub fn at_home(&self, level: &str) -> impl Iterator<Item = &str> {
        self.ids()
            .filter(move |id| self.homes(id).is_some_and(|l| l.iter().any(|l| l == level)))
    }

    /// Quellgruppe des Stücks und die Liste der absichtlich gemeinsamen.
    #[cfg(test)]
    pub fn source(&self, id: &str) -> (&str, &BTreeSet<String>) {
        (self.sources.get(id).map_or("", String::as_str), &self.homes.shared)
    }

    /// Die Bewegungen des Stücks.
    pub fn jobs(&self, id: &str) -> Result<&[Arc<Job>], String> {
        match self.pieces.get(id) {
            Some(Ok(jobs)) => Ok(jobs),
            Some(Err(e)) => Err(e.clone()),
            None => Err(format!("{id} fehlt")),
        }
    }
}

fn name(p: &Path) -> String {
    p.file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default()
}

fn folders(dir: &Path) -> Result<Vec<PathBuf>, String> {
    let fail = |e: std::io::Error| format!("{}: {e}", dir.display());
    let mut out = Vec::new();
    for e in std::fs::read_dir(dir).map_err(fail)? {
        let path = e.map_err(fail)?.path();
        if path.is_dir() {
            out.push(path);
        }
    }
    out.sort();
    Ok(out)
}

/// Die Grundfarbe zu einer Spielerfarbe (`hieb@spieler2` → `hieb`), wenn beide dasselbe Raster und bytegleiche Normalen und
/// Glut haben.
fn twin(dir: &Path, anims: &BTreeMap<String, AnimRow>, anim: &str) -> Option<String> {
    let (base, _) = anim.split_once('@')?;
    let (a, b) = (anims.get(base)?, anims.get(anim)?);
    let same = |x: &Option<String>, y: &Option<String>| match (x, y) {
        (Some(x), Some(y)) => std::fs::read(dir.join(x))
            .ok()
            .is_some_and(|x| std::fs::read(dir.join(y)).is_ok_and(|y| x == y)),
        (x, y) => x.is_none() && y.is_none(),
    };
    let grid = (a.frames, a.frame_w, a.frame_h, a.spalten) == (b.frames, b.frame_w, b.frame_h, b.spalten);
    (grid && a.normalen.is_some() && same(&a.normalen, &b.normalen) && same(&a.glut, &b.glut)).then(|| base.to_string())
}

/// Quellgruppe und Bewegungen eines Stücks.
fn manifest(id: &str, dir: &Path, path: &Path) -> Result<(String, Vec<Job>), String> {
    let bad = |e: &dyn Display| format!("{}: {e}", path.display());
    let text = std::fs::read(path).map_err(|e| bad(&e))?;
    let m: ManifestRow = serde_json::from_slice(&text).map_err(|e| bad(&e))?;
    let shares: Vec<Option<String>> = m.animationen.keys().map(|a| twin(dir, &m.animationen, a)).collect();
    let tight = cut::tight(id, m.roh, &shares);
    let job = |((anim, row), shares)| Job {
        id: id.to_string(),
        anim,
        dir: dir.to_path_buf(),
        raw: m.roh,
        row,
        shares,
        tight,
    };
    Ok((m.quelle, m.animationen.into_iter().zip(shares).map(job).collect()))
}
