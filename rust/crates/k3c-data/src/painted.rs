//! data/painted.json: Farbtafeln der Tageszeiten und Lauf von Sonne und Mond für den gemalten Look (Entscheidung 015).
//! Nur das Rust-Spiel liest die Datei. Zeitachse `u`: Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4.

use std::collections::BTreeMap;

use serde::Deserialize;

use crate::{Fehler, decode};

/// `FILE` ist der Name unter data/.
pub const FILE: &str = "painted.json";
/// Farben des Himmels von oben nach unten, Farbreihen und Farben je Reihe (wie `k3c_platform::Tones`).
pub const SKY: usize = 8;
pub const RAMPS: usize = 16;
pub const RAMP_LEN: usize = 6;
/// Namen der Farbreihen in der Reihenfolge des Shaders (`scene.wgsl`, `WOLKE` … `VORN`).
pub const RAMP_NAMES: [&str; RAMPS] = [
    "cloud", "far1", "far2", "forest1", "forest2", "depths", "leaf", "bark", "moss", "earth", "grass", "stone", "wood",
    "cloth", "castle", "front",
];

pub type Rgb = [f32; 3];

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct SourceRow {
    r: f32,
    core: f32,
    color: String,
    halo: String,
    halo_r: f32,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ToneRow {
    sky: Vec<(f32, String)>,
    source: SourceRow,
    haze: String,
    haze_light: String,
    above: String,
    below: String,
    key: String,
    ray: String,
    glint: String,
    water: String,
    window: String,
    #[serde(flatten)]
    k: Strengths,
    ramps: BTreeMap<String, String>,
}

/// Stärken einer Tafel (reine Zahlen).
#[derive(Debug, Clone, Copy, Default, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Strengths {
    /// Deckkraft der Wolken.
    pub cloud: f32,
    pub fog: f32,
    pub key_k: f32,
    pub rim_k: f32,
    pub figure_saturation: f32,
    pub ray_k: f32,
    pub valley_k: f32,
    pub water_k: f32,
    pub fire: f32,
    pub saturation: f32,
    pub contrast: f32,
    pub vignette: f32,
}

#[derive(Debug, Deserialize)]
struct FileRow {
    keys: Vec<(f64, String)>,
    sun: Vec<[f64; 3]>,
    moon: Vec<[f64; 3]>,
    tones: BTreeMap<String, ToneRow>,
}

/// Farbtafel einer Tageszeit.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct Palette {
    pub sky: [(Rgb, f32); SKY],
    /// Sonne oder Mond: Halbmesser, Kern, Reichweite des Hofs, Farbe, Hof.
    pub source: ([f32; 3], Rgb, Rgb),
    pub haze: Rgb,
    pub haze_light: Rgb,
    pub above: Rgb,
    pub below: Rgb,
    pub key: Rgb,
    pub ray: Rgb,
    pub glint: Rgb,
    pub water: Rgb,
    pub window: Rgb,
    pub k: Strengths,
    pub ramps: [[Rgb; RAMP_LEN]; RAMPS],
}

fn lerp(a: f32, b: f32, t: f32) -> f32 {
    a + (b - a) * t
}

fn blend(a: Rgb, b: Rgb, t: f32) -> Rgb {
    [0, 1, 2].map(|i| lerp(a[i], b[i], t))
}

impl Strengths {
    fn mix(&self, o: &Strengths, t: f32) -> Strengths {
        let m = |a, b| lerp(a, b, t);
        Strengths {
            cloud: m(self.cloud, o.cloud),
            fog: m(self.fog, o.fog),
            key_k: m(self.key_k, o.key_k),
            rim_k: m(self.rim_k, o.rim_k),
            figure_saturation: m(self.figure_saturation, o.figure_saturation),
            ray_k: m(self.ray_k, o.ray_k),
            valley_k: m(self.valley_k, o.valley_k),
            water_k: m(self.water_k, o.water_k),
            fire: m(self.fire, o.fire),
            saturation: m(self.saturation, o.saturation),
            contrast: m(self.contrast, o.contrast),
            vignette: m(self.vignette, o.vignette),
        }
    }
}

impl Palette {
    /// Mischt zwei Tafeln, `t` = Anteil von `o`.
    pub fn mix(&self, o: &Palette, t: f32) -> Palette {
        let c = |a, b| blend(a, b, t);
        Palette {
            sky: std::array::from_fn(|i| {
                let ((a, x), (b, y)) = (self.sky[i], o.sky[i]);
                (c(a, b), lerp(x, y, t))
            }),
            source: (
                blend(self.source.0, o.source.0, t),
                c(self.source.1, o.source.1),
                c(self.source.2, o.source.2),
            ),
            haze: c(self.haze, o.haze),
            haze_light: c(self.haze_light, o.haze_light),
            above: c(self.above, o.above),
            below: c(self.below, o.below),
            key: c(self.key, o.key),
            ray: c(self.ray, o.ray),
            glint: c(self.glint, o.glint),
            water: c(self.water, o.water),
            window: c(self.window, o.window),
            k: self.k.mix(&o.k, t),
            ramps: std::array::from_fn(|r| std::array::from_fn(|i| c(self.ramps[r][i], o.ramps[r][i]))),
        }
    }
}

/// Der geladene Tageslauf.
#[derive(Debug, Clone, PartialEq)]
pub struct Painted {
    keys: Vec<(f64, Palette)>,
    sun: Vec<[f64; 3]>,
    moon: Vec<[f64; 3]>,
}

/// Farbe `#rrggbb` als 0 … 1.
fn color(s: &str) -> Result<Rgb, String> {
    let bad = || format!("{s:?} ist keine Farbe #rrggbb");
    let hex = s.strip_prefix('#').filter(|h| h.len() == 6).ok_or_else(bad)?;
    let v = u32::from_str_radix(hex, 16).map_err(|_| bad())?;
    Ok([16, 8, 0].map(|b| ((v >> b) & 0xff) as f32 / 255.0))
}

/// Verteilt eine Farbreihe beliebiger Länge gleichmäßig auf `RAMP_LEN` Farben.
fn ramp(s: &str) -> Result<[Rgb; RAMP_LEN], String> {
    let l = s.split_whitespace().map(color).collect::<Result<Vec<_>, _>>()?;
    if l.is_empty() {
        return Err("leere Farbreihe".to_string());
    }
    Ok(std::array::from_fn(|i| {
        let p = i as f32 / (RAMP_LEN - 1) as f32 * (l.len() - 1) as f32;
        let a = p as usize;
        blend(l[a], l[(a + 1).min(l.len() - 1)], p.fract())
    }))
}

/// Himmel auf `SKY` Farben: fehlende Stufen wiederholen die letzte.
fn sky(rows: &[(f32, String)]) -> Result<[(Rgb, f32); SKY], String> {
    let l = rows
        .iter()
        .map(|(p, c)| Ok((color(c)?, *p)))
        .collect::<Result<Vec<_>, String>>()?;
    if l.is_empty() || l.len() > SKY {
        return Err(format!("sky braucht 1 bis {SKY} Farben"));
    }
    Ok(std::array::from_fn(|i| l[i.min(l.len() - 1)]))
}

fn palette(t: &ToneRow) -> Result<Palette, String> {
    let mut ramps = [[[0.0; 3]; RAMP_LEN]; RAMPS];
    for (slot, name) in ramps.iter_mut().zip(RAMP_NAMES) {
        let row = t.ramps.get(name).ok_or_else(|| format!("Farbreihe {name} fehlt"))?;
        *slot = ramp(row).map_err(|e| format!("{name}: {e}"))?;
    }
    let s = &t.source;
    Ok(Palette {
        sky: sky(&t.sky)?,
        source: ([s.r, s.core, s.halo_r], color(&s.color)?, color(&s.halo)?),
        haze: color(&t.haze)?,
        haze_light: color(&t.haze_light)?,
        above: color(&t.above)?,
        below: color(&t.below)?,
        key: color(&t.key)?,
        ray: color(&t.ray)?,
        glint: color(&t.glint)?,
        water: color(&t.water)?,
        window: color(&t.window)?,
        k: t.k,
        ramps,
    })
}

/// `load` liest painted.json; fehlende Tafeln, Reihen oder ungeordnete Zeiten sind Fehler.
pub fn load(raw: &str) -> Result<Painted, Fehler> {
    let f: FileRow = decode("data/painted.json", raw)?;
    let fail = |e: String| Fehler::Pruefung(format!("data/painted.json: {e}"));
    let mut tones = BTreeMap::new();
    for (name, row) in &f.tones {
        tones.insert(name, palette(row).map_err(|e| fail(format!("{name}: {e}")))?);
    }
    let keys = f
        .keys
        .iter()
        .map(|(u, n)| {
            tones
                .get(n)
                .map(|p| (*u, *p))
                .ok_or_else(|| fail(format!("Tafel {n} fehlt")))
        })
        .collect::<Result<Vec<_>, _>>()?;
    let rising = |l: &mut dyn Iterator<Item = f64>| {
        let v: Vec<f64> = l.collect();
        v.len() >= 2 && v.windows(2).all(|w| w[0] < w[1])
    };
    if !rising(&mut keys.iter().map(|k| k.0)) {
        return Err(fail("keys braucht mindestens zwei aufsteigende Zeiten".to_string()));
    }
    for (name, path) in [("sun", &f.sun), ("moon", &f.moon)] {
        if !rising(&mut path.iter().map(|p| p[0])) {
            return Err(fail(format!("{name} braucht mindestens zwei aufsteigende Zeiten")));
        }
    }
    Ok(Painted {
        keys,
        sun: f.sun,
        moon: f.moon,
    })
}

/// Weicher Übergang 0 … 1.
fn smooth(t: f64) -> f64 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// Lage auf einer Bahn (Catmull-Rom, damit die Quelle ohne Knick wandert); `None` außerhalb.
fn on_path(path: &[[f64; 3]], u: f64) -> Option<(f64, f64)> {
    let i = path.windows(2).position(|w| u >= w[0][0] && u <= w[1][0])?;
    let at = |j: usize| path[j.min(path.len() - 1)];
    let (a, b, c, d) = (at(i.saturating_sub(1)), at(i), at(i + 1), at(i + 2));
    let t = (u - b[0]) / (c[0] - b[0]);
    let slope = |p: [f64; 3], q: [f64; 3], k: usize| {
        let du = q[0] - p[0];
        if du > 0.0 { (q[k] - p[k]) / du } else { 0.0 }
    };
    let h = c[0] - b[0];
    let one = |k: usize| {
        let (m0, m1) = (slope(a, c, k) * h, slope(b, d, k) * h);
        let (t2, t3) = (t * t, t * t * t);
        (2.0 * t3 - 3.0 * t2 + 1.0) * b[k] + (t3 - 2.0 * t2 + t) * m0 + (3.0 * t2 - 2.0 * t3) * c[k] + (t3 - t2) * m1
    };
    Some((one(1), one(2)))
}

impl Painted {
    /// Die gemischte Farbtafel zur Zeit `u` (0 … 4).
    pub fn at(&self, u: f64) -> Palette {
        let Some(i) = self.keys.windows(2).position(|w| u >= w[0].0 && u <= w[1].0) else {
            let last = if u < self.keys[0].0 { 0 } else { self.keys.len() - 1 };
            return self.keys[last].1;
        };
        let (a, b) = (&self.keys[i], &self.keys[i + 1]);
        a.1.mix(&b.1, smooth((u - a.0) / (b.0 - a.0)) as f32)
    }

    /// Lage der Sonne zur Zeit `u` in Punkten des Vorbilds; `None`, solange sie nicht läuft.
    pub fn sun(&self, u: f64) -> Option<(f64, f64)> {
        on_path(&self.sun, u)
    }

    /// Lage des Mondes; seine Bahn reicht über Mitternacht in den Morgen (u über 4 gilt für u − 4).
    pub fn moon(&self, u: f64) -> Option<(f64, f64)> {
        on_path(&self.moon, u).or_else(|| on_path(&self.moon, u + 4.0))
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
