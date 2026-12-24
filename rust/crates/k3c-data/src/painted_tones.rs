//! Farbtafeln der gemalten Ebenen (`tones` in `data/painted/<ebene>.json`): Farben, Stärken und 16 Farbreihen einer Stunde.

use std::collections::BTreeMap;

use serde::Deserialize;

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
pub(crate) struct ToneRow {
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

/// Farbe `#rrggbb` als 0 … 1.
pub(crate) fn color(s: &str) -> Result<Rgb, String> {
    let bad = || format!("{s:?} ist keine Farbe #rrggbb");
    let hex = s.strip_prefix('#').filter(|h| h.len() == 6).ok_or_else(bad)?;
    let v = u32::from_str_radix(hex, 16).map_err(|_| bad())?;
    Ok([16, 8, 0].map(|b| ((v >> b) & 0xff) as f32 / 255.0))
}

/// Verteilt eine Farbreihe beliebiger Länge gleichmäßig auf `RAMP_LEN` Farben.
pub(crate) fn ramp(s: &str) -> Result<[Rgb; RAMP_LEN], String> {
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

pub(crate) fn palette(t: &ToneRow) -> Result<Palette, String> {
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
