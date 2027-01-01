//! Licht einer Ebene zur Spielzeit: Stand der Quelle (Sonne, Mond, Loch in der Decke, ferne Glut), Farbtafel, Nacht
//! (Daten: `data/painted/<ebene>.json`).

use std::sync::OnceLock;

use k3c_data::painted::{From, Light, LightKind, Mood, Painted as Table, Palette, Rgb};
use k3c_platform::{Source, Tones};
use k3c_sim::state::CycleInfo;

use super::dayflow::light_hour;
use crate::art::brush::{MID, UNIT, View, WALK, smooth as soft};

/// Platz der Reihe `cloud`: Sie malt den Himmel im Lichtloch.
const CLOUD: usize = 0;
/// Anteil des Abstands zweier Quellen, zwischen dem ihr Licht ausläuft; der Wechsel liegt bei 0,5.
const FADE: (f32, f32) = (0.3, 0.48);

/// Quelle und Farben eines Augenblicks.
#[derive(Clone, Copy, Debug)]
pub struct Heaven {
    pub palette: Palette,
    pub source: Source,
    /// Die Quelle ist der Mond (sein Bild liegt über dem Himmel).
    pub moon: bool,
    /// Stunde: 0 = Tag, 1 = Nacht. Ohne Tageslicht immer 1.
    pub night: f32,
    /// Dunkelheit für Fenster, Laternen und Wasser: unter freiem Himmel wie `night`, unter Tage immer 1.
    pub dark: f32,
    /// Stärke der Feuer: unter freiem Himmel nach der Tafel, unter Tage fest.
    pub fire: f32,
}

/// Wo eine Zelle steht: Ausschnitt, Hub in Punkten, Uhr.
#[derive(Clone, Copy, Debug)]
pub struct Seat {
    pub v: View,
    pub hub: f32,
    pub clock: f64,
}

/// Stunde der Farbtafeln zum Stand des Tages: Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4, mit weichen
/// Übergängen (`dayflow`).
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
    light_hour(base + c.progress.clamp(0.0, 1.0))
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

/// x der Quelle Nummer `k` im Bild.
fn place(l: &Light, s: &Seat, k: f32) -> f32 {
    l.x - (s.v.cam - s.hub) * l.scroll + k * l.every
}

/// Höhe der Quelle in dieser Zelle und die Größe ihres Bündels: Hängt sie an der Oberkante, rückt sie im geteilten Bild
/// herunter, und das Bündel schrumpft so, dass es weiter an der Gehlinie endet. In der ganzen Ansicht ist beides wie gemalt.
pub fn hang(l: &Light, s: &Seat) -> (f32, f32) {
    if l.from != From::Top {
        return (l.y, 1.0);
    }
    let y = s.v.top.max(0.0) + l.y;
    (y, ((WALK - y) / (WALK - l.y)).max(0.05))
}

/// Nummer der Quelle, die dem x am nächsten liegt.
fn nearest(l: &Light, s: &Seat, x: f32) -> f32 {
    if l.every > 0.0 {
        ((x - place(l, s, 0.0)) / l.every).round()
    } else {
        0.0
    }
}

/// x der Quelle, die einer Stelle des Bilds am nächsten liegt.
pub fn nearest_x(l: &Light, s: &Seat, x: f32) -> f32 {
    place(l, s, nearest(l, s, x))
}

/// Wie viel eine Quelle bei `x` zählt: 1 in ihrer Nähe, 0 auf halbem Weg zur nächsten. Dort wechselt die Hauptquelle.
fn reign(l: &Light, x: f32) -> f32 {
    let far = if l.every > 0.0 { (x - MID).abs() / l.every } else { 0.0 };
    1.0 - soft(FADE.0, FADE.1, far)
}

/// Stärke der Quelle bei `x` samt Puls; beim Wechsel der Hauptquelle ist sie aus.
fn strength(l: &Light, s: &Seat, x: f32) -> f32 {
    l.strength * l.beat(s.clock) * reign(l, x)
}

/// Ruft `f` mit x, Stärke und Nummer jeder Quelle im Bild samt `margin` Punkten Rand; Nummer 0 steht am Hub.
pub fn each_source(l: &Light, s: &Seat, margin: f32, mut f: impl FnMut(f32, f32, i32)) {
    let mut k = nearest(l, s, s.v.left - margin);
    loop {
        let x = place(l, s, k);
        if x > s.v.right + margin {
            return;
        }
        #[allow(clippy::cast_possible_truncation)]
        f(x, strength(l, s, x), k as i32);
        if l.every <= 0.0 {
            return;
        }
        k += 1.0;
    }
}

/// Wie viel ein Stück bei `x` zeigt, das die Sichtlinie zur Quelle frei hält (`open` = Versatz, frei bis, ganz da ab):
/// 0 vor der Quelle, 1 daneben oder wo keine scheint.
pub fn aside(l: &Light, s: &Seat, [dx, free, full]: [f32; 3], x: f32) -> f32 {
    let k = hang(l, s).1;
    // Der Puls dämpft die Quelle, ihre Sichtlinie bleibt trotzdem frei
    let own = (l.strength * l.beat(s.clock)).max(1e-3);
    let mut out = 1.0_f32;
    if matches!(l.kind, LightKind::Hole | LightKind::Far) {
        each_source(l, s, dx.abs() + full, |at, strength, _| {
            let shown = soft(free, full, (x - at - dx * k).abs());
            out = out.min(1.0 - (strength / own).min(1.0) * (1.0 - shown));
        });
    }
    out
}

#[allow(clippy::cast_possible_truncation)]
impl Heaven {
    /// Licht der Ebene zur Stunde `u` am Platz `s`.
    pub fn at(data: &Table, u: f64, s: &Seat) -> Heaven {
        let palette = data.at(u);
        let l = &data.light;
        let night = if l.by_hour() { night(u) as f32 } else { 1.0 };
        let (x, y, strength, moon) = match l.kind {
            LightKind::Sky => sky(l, u),
            LightKind::None => (l.x, l.y, 0.0, false),
            LightKind::Hole | LightKind::Far => {
                let x = nearest_x(l, s, MID);
                (x, hang(l, s).0, strength(l, s, x), false)
            }
        };
        // Stärke 0 allein verdeckt den Wechsel nicht: Auch ihre Lage darf dort nicht mehr zählen, sonst klappt das Licht um
        let side = match l.kind {
            LightKind::Hole | LightKind::Far => reign(l, x),
            LightKind::Sky | LightKind::None => 1.0,
        };
        let ([r, core, halo_r], color, halo) = palette.source;
        let open = l.kind == LightKind::Sky;
        Heaven {
            palette,
            source: Source {
                x,
                y,
                r,
                core,
                color,
                halo,
                halo_r,
                disc: if open && !moon { 1.0 } else { 0.0 },
                height: ((238.0 - y) / 658.0).clamp(0.0, 1.0),
                strength,
                side,
            },
            moon,
            night,
            dark: if open { night } else { 1.0 },
            fire: if open { palette.k.fire } else { l.fire },
        }
    }

    /// Legt die Stimmung der Gegend über Farben und Quelle (B-1393).
    pub fn mood(&mut self, m: &Mood) {
        m.after_dark(self.night).grade(&mut self.palette);
        (self.source.color, self.source.halo) = (self.palette.source.1, self.palette.source.2);
        self.source.strength *= m.source;
    }

    /// Tönt, was durch ein Loch in der Decke hereinkommt (Blutmond, Sandsturm): Himmel, Quelle, Strahlen.
    pub fn stain(&mut self, c: Rgb) {
        let mix = |a: &mut Rgb| *a = [0, 1, 2].map(|i| a[i] * c[i]);
        let p = &mut self.palette;
        p.ramps[CLOUD].iter_mut().for_each(mix);
        for a in [&mut p.ray, &mut p.key, &mut p.haze_light] {
            mix(a);
        }
        for a in [&mut self.source.color, &mut self.source.halo] {
            mix(a);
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

/// Lage und Stärke von Sonne oder Mond; `true` = Mond.
#[allow(clippy::cast_possible_truncation)]
fn sky(l: &Light, u: f64) -> (f32, f32, f32, bool) {
    let (sun, moon) = (l.sun(u), l.moon(u));
    let k = |p: Option<(f64, f64)>| p.map_or(-1.0, |(_, y)| shine(y));
    let by_moon = k(moon) > k(sun);
    // Zwischen Untergang und Aufgang scheint nichts; die Lage zählt dann nicht
    let (x, y) = if by_moon { moon } else { sun }.unwrap_or((1290.0, 560.0));
    (x as f32, y as f32, shine(y) as f32, by_moon)
}

/// Der Hub in Punkten der Welt.
#[allow(clippy::cast_possible_truncation)]
pub fn hub_points(units: f64) -> f32 {
    (units * f64::from(UNIT)) as f32
}

#[cfg(test)]
#[path = "heaven_tests.rs"]
mod heaven_tests;
