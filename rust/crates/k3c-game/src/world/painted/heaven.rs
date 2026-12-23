//! Himmel einer Stufe zur Spielzeit: Stand von Sonne oder Mond, Farbtafel, Nacht, Wetter (Daten: `data/painted.json`).

use std::sync::OnceLock;

use k3c_data::painted::{Painted, Palette};
use k3c_platform::{Source, Tones};
use k3c_sim::state::CycleInfo;

/// Quelle und Farben eines Augenblicks.
#[derive(Clone, Copy, Debug)]
pub struct Heaven {
    pub palette: Palette,
    pub source: Source,
    /// Die Quelle ist der Mond (sein Bild liegt über dem Himmel).
    pub moon: bool,
    /// 0 = Tag, 1 = Nacht.
    pub night: f32,
}

/// Zeitachse der Tafeln: Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4.
pub fn hour(c: &CycleInfo, clock: f64) -> f64 {
    if let Some((from, speed)) = fixed_hour() {
        return (from + speed * clock).rem_euclid(4.0);
    }
    let base = match c.phase.as_str() {
        "dawn" => 0.0,
        "day" => 1.0,
        "dusk" => 2.0,
        _ => 3.0,
    };
    base + c.progress.clamp(0.0, 1.0)
}

/// Stunde für Bildproben (`K3C_HOUR=2.34`, mit Lauf je Sekunde `K3C_HOUR=1.6+0.1`): Nur Himmel, Farben und Licht der
/// gemalten Welt folgen ihr.
fn fixed_hour() -> Option<(f64, f64)> {
    static HOUR: OnceLock<Option<(f64, f64)>> = OnceLock::new();
    *HOUR.get_or_init(|| parse_hour(&std::env::var("K3C_HOUR").ok()?))
}

fn parse_hour(s: &str) -> Option<(f64, f64)> {
    let (from, speed) = s.split_once('+').unwrap_or((s, "0"));
    Some((from.parse().ok()?, speed.parse().ok()?))
}

fn smooth(a: f64, b: f64, x: f64) -> f64 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

/// Wie viel eine Quelle in der Höhe `y` scheint: hinter den Bergen nichts.
fn shine(y: f64) -> f64 {
    1.0 - smooth(440.0, 530.0, y)
}

/// Nacht 0 … 1 zur Zeit `u`.
pub fn night(u: f64) -> f64 {
    if u < 1.0 {
        1.0 - smooth(0.0, 0.42, u)
    } else {
        smooth(2.6, 3.0, u)
    }
}

#[allow(clippy::cast_possible_truncation)]
impl Heaven {
    pub fn at(data: &Painted, u: f64) -> Heaven {
        let palette = data.at(u);
        let (sun, moon) = (data.sun(u), data.moon(u));
        let k = |p: Option<(f64, f64)>| p.map_or(-1.0, |(_, y)| shine(y));
        let by_moon = k(moon) > k(sun);
        // Zwischen Untergang und Aufgang scheint nichts; die Lage zählt dann nicht
        let (x, y) = if by_moon { moon } else { sun }.unwrap_or((1290.0, 560.0));
        let ([r, core, halo_r], color, halo) = palette.source;
        Heaven {
            palette,
            source: Source {
                x: x as f32,
                y: y as f32,
                r,
                core,
                color,
                halo,
                halo_r,
                disc: if by_moon { 0.0 } else { 1.0 },
                height: ((238.0 - y) / 658.0).clamp(0.0, 1.0) as f32,
                strength: shine(y) as f32,
            },
            moon: by_moon,
            night: night(u) as f32,
        }
    }

    /// Farben und Stärken für die Shader; `fog` verstärkt den Nebel bei Wetter.
    pub fn tones(&self, fog: f32) -> Tones {
        let (p, k, on) = (&self.palette, &self.palette.k, self.source.strength);
        Tones {
            sky: p.sky,
            haze: p.haze,
            haze_light: p.haze_light,
            fog: k.fog * fog,
            above: p.above,
            below: p.below,
            key: p.key,
            key_k: k.key_k * on,
            rim_k: k.rim_k * on,
            figure_saturation: k.figure_saturation,
            ray: p.ray,
            ray_k: k.ray_k * on,
            glint: p.glint,
            valley_k: k.valley_k * on,
            water: p.water,
            water_k: k.water_k,
            saturation: k.saturation,
            contrast: k.contrast,
            vignette: k.vignette,
            ramps: p.ramps,
        }
    }
}

#[cfg(test)]
#[path = "heaven_tests.rs"]
mod heaven_tests;
