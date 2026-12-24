//! Gemalte Blätter auf der Platte: Manifeste einmal beim Start, die Bilder erst, wenn ein Paket sie braucht. Lesen und
//! Verkleinern laufen in jedem Faden, die Zeichenfläche kennt dieses Modul nicht.

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Display;
use std::path::{Path, PathBuf};
use std::sync::Arc;

use k3c_platform::{Pixels, TexId, log};
use serde::Deserialize;

use super::painted::{Clip, Points};
use super::png::{Rgba, read_png, read_png_raw};

/// Unterordner der gemalten Blätter im Grafik-Ordner.
pub const DIR: &str = "gemalt";
/// Rahmen-Einheiten je Unit (wie beim Papierschnitt).
const FRAME_PER_UNIT: f32 = 32.0;

#[derive(Debug, Default, Deserialize)]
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
#[derive(Debug)]
pub struct Job {
    /// `gruppe/id`
    pub id: String,
    pub anim: String,
    dir: PathBuf,
    raw: bool,
    row: AnimRow,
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
        [Some(&self.color), self.normal.as_ref(), self.glow.as_ref()]
            .into_iter()
            .flatten()
            .map(|p| p.bytes())
            .sum()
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
        let optional = |name: &Option<String>| name.as_deref().map(|n| open(n, false)).transpose();
        let color = open(&self.row.datei, self.raw)?;
        let (normal, glow) = (optional(&self.row.normalen)?, optional(&self.row.glut)?);
        if !self.fits(&color, [&normal, &glow]) {
            return Err(format!("{}/{}: Maße passen nicht zum Manifest", self.id, self.anim));
        }
        let shrink = |i: Rgba| Arc::new(Pixels::shrunk(i.pix, i.width, i.height));
        Ok(Images {
            color: shrink(color),
            normal: normal.map(shrink),
            glow: glow.map(shrink),
        })
    }

    /// Ob die Bilder zum Manifest passen: Raster samt aller Zeilen, Rahmen mit Größe, Normalen und Glut so groß wie die Farbe.
    fn fits(&self, color: &Rgba, others: [&Option<Rgba>; 2]) -> bool {
        let r = &self.row;
        let (w, h) = self.grid();
        r.frame_w > 0
            && r.frame_h > 0
            && r.rahmen[2] > 0.0
            && r.rahmen[3] > 0.0
            && i64::from(color.width) >= w
            && i64::from(color.height) >= h
            && others
                .into_iter()
                .flatten()
                .all(|i| (i.width, i.height) == (color.width, color.height))
    }

    /// Maße des Rasters in Punkten.
    fn grid(&self) -> (i64, i64) {
        let r = &self.row;
        let (frames, columns) = (r.frames.max(1), r.spalten.max(1));
        let rows = (frames + columns - 1) / columns;
        (r.frame_w * columns.min(frames), r.frame_h * rows)
    }

    /// Texturspeicher der Bewegung in Byte laut Manifest, mit zwei Verkleinerungsstufen.
    #[cfg(test)]
    pub fn planned_bytes(&self) -> u64 {
        let (w, h) = self.grid();
        let sheets = 1 + i64::from(self.row.normalen.is_some()) + i64::from(self.row.glut.is_some());
        u64::try_from(w * h * 4 * sheets * 21 / 16).unwrap_or(0)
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
            columns: r.spalten.max(1),
            foot: (-f[0] * density, -f[1] * density),
            density: density * FRAME_PER_UNIT,
            stride: r.weg.max(0.0),
        }
    }
}

type Jobs = Vec<Arc<Job>>;

/// Daten: welche Quellgruppe zu welchen Ebenen gehört.
const HOMES: &str = "painted-packs.json";

#[derive(Debug, Default, Deserialize)]
pub struct Homes {
    /// Quellgruppe → Ebenen, deren Paket ihre Stücke trägt
    groups: BTreeMap<String, Vec<String>>,
    /// Quellgruppen, die mit Absicht gemeinsam sind (nur zur Prüfung)
    #[cfg(test)]
    pub shared: BTreeSet<String>,
}

impl Homes {
    /// Ohne die Datei bleiben alle Stücke, wo ihre Zielgruppe sie hinlegt.
    fn load() -> Homes {
        let text = super::datafile::read(HOMES);
        let homes = text.and_then(|t| serde_json::from_slice(&t).map_err(|e| format!("data/{HOMES}: {e}")));
        homes.unwrap_or_else(|e| {
            log::warn("🤒 Zuordnung der gemalten Gruppen fehlt", &[("err", &e)]);
            Homes::default()
        })
    }
}

/// Alle Stücke unter `<grafik>/gemalt`; ein kaputtes Manifest betrifft nur sein Stück.
#[derive(Debug, Default)]
pub struct Files {
    pieces: BTreeMap<String, Result<Jobs, String>>,
    /// Stück → Quellgruppe
    sources: BTreeMap<String, String>,
    homes: Homes,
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
                    let jobs = manifest(&id, &dir, &path).map(|(source, jobs)| {
                        out.sources.insert(id.clone(), source);
                        jobs
                    });
                    out.pieces.insert(id, jobs);
                }
            }
        }
        Ok(Some(out))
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

    /// Die Ebenen, denen die Daten das Stück zuordnen; ohne Zuordnung `None`.
    pub fn homes(&self, id: &str) -> Option<&[String]> {
        let levels = self.homes.groups.get(self.sources.get(id)?)?;
        Some(levels)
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

/// Quellgruppe und Bewegungen eines Stücks.
fn manifest(id: &str, dir: &Path, path: &Path) -> Result<(String, Jobs), String> {
    let bad = |e: &dyn Display| format!("{}: {e}", path.display());
    let text = std::fs::read(path).map_err(|e| bad(&e))?;
    let m: ManifestRow = serde_json::from_slice(&text).map_err(|e| bad(&e))?;
    let job = |(anim, row)| {
        Arc::new(Job {
            id: id.to_string(),
            anim,
            dir: dir.to_path_buf(),
            raw: m.roh,
            row,
        })
    };
    Ok((m.quelle, m.animationen.into_iter().map(job).collect()))
}
