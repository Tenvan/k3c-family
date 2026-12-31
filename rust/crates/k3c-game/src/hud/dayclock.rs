//! B-1517, B-1530, B-1576: Die Tageszeit-Uhr oben rechts: ein gemalter Himmelskreis (`anzeige/uhr`, Tag oben, Abend, Nacht
//! unten, Morgen), auf dessen Reif ein Edelstein im Uhrzeigersinn wandert. Fehlt das Blatt, steht hier eine Scheibe mit vier
//! Feldern und Zeiger.

use std::f32::consts::TAU;

use k3c_platform::Canvas;

use super::Hud;
use super::leanart::{Lay, lay};
use crate::art::Clip;
use crate::view::cell::Cell;

const PHASES: [&str; 4] = ["day", "dusk", "night", "dawn"];
/// Farben der Felder und ihrer Symbole.
const FIELDS: [[f32; 3]; 4] = [
    [0.33, 0.55, 0.82],
    [0.62, 0.30, 0.27],
    [0.10, 0.13, 0.30],
    [0.55, 0.38, 0.55],
];
const SUN: [f32; 3] = [1.0, 0.84, 0.30];
const EVENING: [f32; 3] = [1.0, 0.56, 0.20];
const MOON: [f32; 3] = [0.90, 0.93, 1.0];
const MORNING: [f32; 3] = [1.0, 0.78, 0.62];
const RIM: [f32; 4] = [0.80, 0.66, 0.36, 1.0];
/// Halbmesser der Scheibe und Abstand ihrer Mitte zur Ecke (Pixel bei 1080 Zeilen).
const DIAL: f32 = 46.0;
const INSET: f32 = 62.0;
/// Ecken je Viertelbogen.
const ARC: u8 = 12;
/// Die Scheibe steht um 45 Grad nach links gedreht: die Mitte des Tages (Mittag) oben, die Nacht unten.
const TILT: f32 = -0.125;

/// Anteil des ganzen Tages 0..1 aus Phase und deren Fortschritt; jede Tageszeit ist ein Viertel.
pub(super) fn turn(phase: &str, progress: f64) -> f64 {
    let i = PHASES.iter().position(|p| *p == phase).unwrap_or(0);
    (i as f64 + progress.clamp(0.0, 1.0)) / PHASES.len() as f64
}

/// Punkt beim Anteil `share` (0 = oben, im Uhrzeigersinn) im Abstand `r` von `c`.
fn at(c: [f32; 2], share: f32, r: f32) -> [f32; 2] {
    let (sin, cos) = (share * TAU).sin_cos();
    [c[0] + sin * r, c[1] - cos * r]
}

fn rgba([r, g, b]: [f32; 3], a: f32) -> [f32; 4] {
    [r, g, b, a]
}

/// Ein Strahlenkranz um `c`: `n` Strahlen ab dem Anteil `from`, in Schritten von `step`.
fn rays(dst: &mut dyn Canvas, c: [f32; 2], unit: f32, (from, step, n): (f32, f32, u8), color: [f32; 4]) {
    for i in 0..n {
        let share = from + step * f32::from(i);
        let ([x0, y0], [x1, y1]) = (at(c, share, 8.5 * unit), at(c, share, 12.5 * unit));
        dst.stroke_line(x0, y0, x1, y1, 2.0 * unit, color);
    }
}

/// Die halbe Sonne am Horizont, darunter ein Winkel: hinab am Abend, hinauf am Morgen.
fn horizon(dst: &mut dyn Canvas, c: [f32; 2], unit: f32, color: [f32; 4], rising: bool) {
    let half: Vec<[f32; 2]> = (0..=ARC)
        .map(|i| at(c, 0.75 + 0.5 * f32::from(i) / f32::from(ARC), 7.0 * unit))
        .collect();
    dst.fill_path(&half, color);
    rays(dst, c, unit, (0.82, 0.09, 5), color);
    let [x, y] = c;
    dst.stroke_line(x - 12.0 * unit, y + unit, x + 12.0 * unit, y + unit, 2.0 * unit, color);
    let (tip, ends) = if rising { (4.5, 9.0) } else { (9.0, 4.5) };
    for dx in [-5.0, 5.0] {
        dst.stroke_line(x + dx * unit, y + ends * unit, x, y + tip * unit, 2.0 * unit, color);
    }
}

/// Das Symbol des Felds `i` um `c`.
fn symbol(dst: &mut dyn Canvas, i: usize, c: [f32; 2], unit: f32, alpha: f32) {
    let [x, y] = c;
    match i {
        0 => {
            dst.fill_circle(x, y, 6.0 * unit, rgba(SUN, alpha));
            rays(dst, c, unit, (0.0, 0.125, 8), rgba(SUN, alpha));
        }
        1 => horizon(dst, c, unit, rgba(EVENING, alpha), false),
        2 => {
            // die Sichel: eine helle Scheibe, aus der eine in der Farbe des Felds beißt
            dst.fill_circle(x, y, 9.0 * unit, rgba(MOON, alpha));
            dst.fill_circle(x + 5.0 * unit, y - 3.0 * unit, 8.0 * unit, rgba(FIELDS[2], 1.0));
        }
        _ => horizon(dst, c, unit, rgba(MORNING, alpha), true),
    }
}

/// Himmelskreis und Edelstein.
pub(super) type ClockArt = Option<[Clip; 2]>;

impl Hud {
    /// Sucht die Blätter der Uhr; vor dem Ausleihen der Bibliothek für die Schrift.
    pub(super) fn find_clock_art(&self) -> ClockArt {
        let lib = self.lib.as_ref()?.try_borrow().ok()?;
        let p = lib.painted.as_ref()?;
        Some([*p.clip("anzeige/uhr", "himmel")?, *p.clip("anzeige/uhr", "spitze")?])
    }
}

/// Lage von Himmelskreis und Edelstein der Zelle `c` beim Anteil `turn` des Tages.
fn place(c: &Cell, k: f64, turn: f64) -> [Lay; 2] {
    let inset = f64::from(INSET) * k;
    let sky = Lay::at(c.rect.max.x as f64 - inset, c.rect.min.y as f64 + inset, k, 1.0);
    let turn = (turn + f64::from(TILT)) * std::f64::consts::TAU;
    [sky, Lay { turn, ..sky }]
}

/// Zeichnet die Uhr oben rechts in die Zelle `c`.
pub(super) fn draw(dst: &mut dyn Canvas, c: &Cell, k: f64, turn: f64, art: &ClockArt) {
    let Some(clips) = art else {
        return draw_plain(dst, c, k, turn);
    };
    for (clip, at) in clips.iter().zip(place(c, k, turn)) {
        lay(dst, clip, 0, at);
    }
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
fn draw_plain(dst: &mut dyn Canvas, c: &Cell, k: f64, turn: f64) {
    let (k, turn) = (k as f32, turn as f32);
    let mid = [c.rect.max.x as f32 - INSET * k, c.rect.min.y as f32 + INSET * k];
    let now = ((turn * 4.0) as usize).min(PHASES.len() - 1);
    dst.fill_circle(mid[0], mid[1], (DIAL + 4.0) * k, RIM);
    for (i, field) in FIELDS.iter().enumerate() {
        let start = i as f32 / 4.0 + TILT;
        let mut wedge = vec![mid];
        wedge.extend((0..=ARC).map(|s| at(mid, start + 0.25 * f32::from(s) / f32::from(ARC), DIAL * k)));
        dst.fill_path(&wedge, rgba(*field, 1.0));
        let alpha = if i == now { 1.0 } else { 0.6 };
        symbol(dst, i, at(mid, start + 0.125, 27.0 * k), k, alpha);
    }
    for i in 0..4_u8 {
        let [x, y] = at(mid, f32::from(i) / 4.0 + TILT, DIAL * k);
        dst.stroke_line(mid[0], mid[1], x, y, 1.5 * k, RIM);
    }
    let [x, y] = at(mid, turn + TILT, (DIAL + 2.0) * k);
    dst.stroke_line(mid[0], mid[1], x, y, 4.0 * k, [0.08, 0.06, 0.04, 1.0]);
    dst.stroke_line(mid[0], mid[1], x, y, 2.0 * k, [1.0, 1.0, 1.0, 1.0]);
    dst.fill_circle(mid[0], mid[1], 5.0 * k, RIM);
}

#[cfg(test)]
#[path = "dayclock_tests.rs"]
mod dayclock_tests;
