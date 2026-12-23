//! Gemalte Grafik (Entscheidung 015): Blätter aus `<grafik>/gemalt/<gruppe>/<id>/`, erzeugt von `task gen:gemalt`
//! (`tools/paint`). Je Bewegung ein Raster aus Bildern, dazu optional Normalen (Licht auf Figuren) und Glut (Augen, Fenster,
//! wird addiert). Geladen einmal beim Start; fehlt der Ordner, bleibt das Spiel beim Papierschnitt.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::rc::Rc;

use k3c_platform::{Canvas, Rect, TexId};
use serde::Deserialize;

use super::png::{Rgba, read_png, read_png_raw};
use super::{ArtError, Library};

/// Unterordner der gemalten Blätter im Grafik-Ordner.
pub const DIR: &str = "gemalt";
/// Bewegung der Stücke, die nur ein Bild haben (Landschaft, Bauten).
pub const STILL: &str = "ruhe";
/// Rahmen-Einheiten je Unit (wie beim Papierschnitt).
const FRAME_PER_UNIT: f32 = 32.0;

/// Merkpunkte einer Bewegung: Name → Lage je Bild in Units ab Fußpunkt, y nach unten.
type Points = BTreeMap<String, Vec<[f64; 2]>>;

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
}

#[derive(Debug, Default, Deserialize)]
#[serde(default)]
struct ManifestRow {
    /// Datenbild: Die Deckkraft trägt einen Wert, Farben bleiben unverändert.
    roh: bool,
    animationen: BTreeMap<String, AnimRow>,
}

/// Eine Bewegung eines gemalten Stücks auf der Grafikkarte.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Clip {
    pub tex: TexId,
    pub glow: Option<TexId>,
    pub frames: i64,
    pub fps: f64,
    /// Größe eines Bildes in gemalten Punkten und Bilder je Zeile.
    pub w: f32,
    pub h: f32,
    pub columns: i64,
    /// Fußpunkt im Bild in Punkten.
    pub foot: (f32, f32),
    /// Gemalte Punkte je Unit.
    pub density: f32,
    /// Weg je Umlauf in Units: Gangarten laufen nach der Strecke statt nach der Zeit; 0 = nach der Zeit.
    pub stride: f64,
}

impl Clip {
    /// Ausschnitt des Bildes `i` (läuft um).
    #[allow(clippy::cast_precision_loss)]
    pub fn src(&self, i: i64) -> Rect {
        let i = i.rem_euclid(self.frames.max(1));
        let cols = self.columns.max(1);
        Rect::new((i % cols) as f32 * self.w, (i / cols) as f32 * self.h, self.w, self.h)
    }

    /// Bild einer Schleife zur Zeit `t` in Sekunden.
    #[allow(clippy::cast_possible_truncation)]
    pub fn at(&self, t: f64) -> i64 {
        (t * self.fps).floor() as i64
    }

    /// Bild eines einmaligen Ablaufs zur Zeit `t`; bleibt auf dem letzten stehen.
    pub fn once(&self, t: f64) -> i64 {
        self.at(t).clamp(0, self.frames.max(1) - 1)
    }

    /// Dauer eines Umlaufs in Sekunden.
    #[allow(clippy::cast_precision_loss)]
    pub fn seconds(&self) -> f64 {
        if self.fps > 0.0 {
            self.frames as f64 / self.fps
        } else {
            0.0
        }
    }
}

/// Alle geladenen gemalten Stücke: `gruppe/id` → Bewegung.
#[derive(Debug, Default)]
pub struct Painted {
    clips: BTreeMap<String, BTreeMap<String, Clip>>,
    points: BTreeMap<String, BTreeMap<String, Points>>,
    /// Belegter Texturspeicher in Byte (samt Verkleinerungsstufen).
    pub bytes: u64,
}

/// Eine Bewegung vor dem Hochladen.
struct Job {
    id: String,
    anim: String,
    dir: PathBuf,
    raw: bool,
    row: AnimRow,
}

type Images = Result<[Option<Rgba>; 3], ArtError>;

impl Job {
    /// Liest Farbe, Normalen und Glut.
    fn read(&self) -> Images {
        let open = |name: &str, raw: bool| {
            let path = self.dir.join(name);
            let img = if raw { read_png_raw(&path) } else { read_png(&path) };
            img.map(Some)
                .map_err(|e| ArtError::Broken(format!("{}: {e}", path.display())))
        };
        let optional = |name: &Option<String>| name.as_deref().map_or(Ok(None), |n| open(n, false));
        Ok([
            open(&self.row.datei, self.raw)?,
            optional(&self.row.normalen)?,
            optional(&self.row.glut)?,
        ])
    }

    /// Ob die Bilder zum Manifest passen: Raster samt aller Zeilen, Rahmen mit Größe, Normalen und Glut so groß wie die Farbe.
    fn fits(&self, color: &Rgba, others: [&Option<Rgba>; 2]) -> bool {
        let r = &self.row;
        let (frames, columns) = (r.frames.max(1), r.spalten.max(1));
        let rows = (frames + columns - 1) / columns;
        r.frame_w > 0
            && r.frame_h > 0
            && r.rahmen[2] > 0.0
            && r.rahmen[3] > 0.0
            && i64::from(color.width) >= r.frame_w * columns.min(frames)
            && i64::from(color.height) >= r.frame_h * rows
            && others
                .into_iter()
                .flatten()
                .all(|i| (i.width, i.height) == (color.width, color.height))
    }

    #[allow(clippy::cast_precision_loss)]
    fn clip(&self, tex: TexId, glow: Option<TexId>) -> Clip {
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

/// Sucht alle Stücke unter `root`, sortiert.
fn jobs(root: &Path) -> Result<Vec<Job>, ArtError> {
    let list = |dir: &Path| -> Result<Vec<PathBuf>, ArtError> {
        let fail = |e: std::io::Error| ArtError::Broken(format!("{}: {e}", dir.display()));
        let mut out = Vec::new();
        for e in std::fs::read_dir(dir).map_err(fail)? {
            let path = e.map_err(fail)?.path();
            if path.is_dir() {
                out.push(path);
            }
        }
        out.sort();
        Ok(out)
    };
    let name = |p: &Path| {
        p.file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_default()
    };
    let mut out = Vec::new();
    for group in list(root)? {
        for dir in list(&group)? {
            let path = dir.join("manifest.json");
            if !path.is_file() {
                continue; // halb geschriebener Ordner eines laufenden Malers
            }
            let bad = |e: &dyn std::fmt::Display| ArtError::Broken(format!("{}: {e}", path.display()));
            let text = std::fs::read(&path).map_err(|e| bad(&e))?;
            let m: ManifestRow = serde_json::from_slice(&text).map_err(|e| bad(&e))?;
            let id = format!("{}/{}", name(&group), name(&dir));
            out.extend(m.animationen.into_iter().map(|(anim, row)| Job {
                id: id.clone(),
                anim,
                dir: dir.clone(),
                raw: m.roh,
                row,
            }));
        }
    }
    Ok(out)
}

/// Liest alle Bilder auf mehreren Fäden (das Entpacken der PNG kostet die meiste Zeit), Reihenfolge wie `jobs`.
fn read_all(jobs: &[Job]) -> Vec<Images> {
    let n = std::thread::available_parallelism()
        .map_or(4, std::num::NonZero::get)
        .clamp(1, 8);
    let size = jobs.len().div_ceil(n).max(1);
    std::thread::scope(|s| {
        let parts: Vec<_> = jobs
            .chunks(size)
            .map(|part| s.spawn(move || part.iter().map(Job::read).collect::<Vec<_>>()))
            .collect();
        let lost = || vec![Err(ArtError::Broken("Lesefaden abgebrochen".to_string()))];
        parts
            .into_iter()
            .flat_map(|h| h.join().unwrap_or_else(|_| lost()))
            .collect()
    })
}

impl Painted {
    /// Lädt alle gemalten Stücke unter `<grafik>/gemalt`; `None`, wenn es den Ordner nicht gibt.
    pub fn load(grafik: &Path, canvas: &mut dyn Canvas) -> Result<Option<Painted>, ArtError> {
        let root = grafik.join(DIR);
        if !root.is_dir() {
            return Ok(None);
        }
        let jobs = jobs(&root)?;
        let mut out = Painted::default();
        for (job, images) in jobs.iter().zip(read_all(&jobs)) {
            let [color, normal, glow] = images?;
            let Some(color) = color else {
                continue;
            };
            if !job.fits(&color, [&normal, &glow]) {
                return Err(ArtError::Broken(format!(
                    "{}/{}: Maße passen nicht zum Manifest",
                    job.id, job.anim
                )));
            }
            let size = |i: &Rgba| i.pix.len() as u64 * 21 / 16; // mit zwei Verkleinerungsstufen
            out.bytes += [Some(&color), normal.as_ref(), glow.as_ref()]
                .into_iter()
                .flatten()
                .map(size)
                .sum::<u64>();
            let tex = canvas.texture_pair(
                &color.pix,
                normal.as_ref().map(|n| &n.pix[..]),
                color.width,
                color.height,
            );
            let glow = glow.map(|g| canvas.texture_pair(&g.pix, None, g.width, g.height));
            let anims = out.clips.entry(job.id.clone()).or_default();
            anims.insert(job.anim.clone(), job.clip(tex, glow));
            if !job.row.punkte.is_empty() {
                let points = out.points.entry(job.id.clone()).or_default();
                points.insert(job.anim.clone(), job.row.punkte.clone());
            }
        }
        Ok(Some(out))
    }

    /// Alle Bewegungen des Stücks `gruppe/id`.
    pub fn clips(&self, id: &str) -> Option<&BTreeMap<String, Clip>> {
        self.clips.get(id)
    }

    /// Bewegung `anim` des Stücks `gruppe/id`.
    pub fn clip(&self, id: &str, anim: &str) -> Option<&Clip> {
        self.clips.get(id)?.get(anim)
    }

    /// Merkpunkt `name` im Bild `i` der Bewegung, in Units ab Fußpunkt (y nach unten).
    pub fn point(&self, id: &str, anim: &str, name: &str, i: i64) -> Option<[f64; 2]> {
        let row = self.points.get(id)?.get(anim)?.get(name)?;
        let n = i64::try_from(row.len()).ok()?.max(1);
        row.get(usize::try_from(i.rem_euclid(n)).ok()?).copied()
    }

    /// Das ruhende Bild eines Stücks.
    pub fn still(&self, id: &str) -> Option<Clip> {
        self.clip(id, STILL).copied()
    }

    /// Alle ruhenden Stücke, deren Kennung mit `prefix` beginnt (Spielarten `krone-1` …), nach Kennung sortiert.
    pub fn stills(&self, prefix: &str) -> Vec<Clip> {
        self.clips
            .range(prefix.to_string()..)
            .take_while(|(id, _)| id.starts_with(prefix))
            .filter_map(|(_, a)| a.get(STILL).copied())
            .collect()
    }

    /// Aus fertigen Bewegungen (Tests).
    #[cfg(test)]
    pub fn of<const N: usize>(clips: [(&str, &str, Clip); N]) -> Painted {
        let mut out = Painted::default();
        for (id, anim, c) in clips {
            out.clips.entry(id.to_string()).or_default().insert(anim.to_string(), c);
        }
        out
    }

    /// Ergänzt ein ruhendes Stück (Tests).
    #[cfg(test)]
    pub fn add_still(&mut self, id: &str, c: Clip) {
        self.clips
            .entry(id.to_string())
            .or_default()
            .insert(STILL.to_string(), c);
    }

    /// Zahl der geladenen Bewegungen.
    pub fn len(&self) -> usize {
        self.clips.values().map(BTreeMap::len).sum()
    }

    pub fn is_empty(&self) -> bool {
        self.clips.is_empty()
    }
}

impl Library {
    /// Die gemalte Grafik, wenn das Level sie zeigt und die Zeichenfläche sie kann; sonst gilt der Papierschnitt.
    pub fn painted_for(&self, level: &str, dst: &dyn Canvas) -> Option<&Rc<Painted>> {
        let on = dst.can_paint() && k3c_data::look::current().painted(level);
        self.painted.as_ref().filter(|_| on)
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
