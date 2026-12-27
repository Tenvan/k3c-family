//! B-1517: Die Tageszeit-Uhr oben rechts: ein Ring mit vier Vierteln (Tag, Abend, Nacht, Morgen), von oben im
//! Uhrzeigersinn. Was vergangen ist, leuchtet; der helle Punkt zeigt den Stand.

use std::f64::consts::TAU;

use k3c_platform::Canvas;

use crate::view::cell::Cell;

const PHASES: [&str; 4] = ["day", "dusk", "night", "dawn"];
const TONES: [[f32; 3]; 4] = [
    [1.0, 0.83, 0.36],
    [0.95, 0.52, 0.22],
    [0.45, 0.58, 0.95],
    [0.93, 0.62, 0.68],
];
/// Punkte je Viertel, Halbmesser des Rings und Rand zur Ecke (Pixel bei 1080 Zeilen).
const DOTS: usize = 8;
const RING: f64 = 34.0;
const INSET: f64 = 62.0;
/// Unter Tage stehen oben rechts die Augen der Aggression: Die Uhr rückt darunter.
const UNDER_EYES: f64 = 108.0;

/// Anteil des ganzen Tages 0..1 aus Phase und deren Fortschritt; jede Tageszeit ist ein Viertel.
pub(super) fn turn(phase: &str, progress: f64) -> f64 {
    let i = PHASES.iter().position(|p| *p == phase).unwrap_or(0);
    (i as f64 + progress.clamp(0.0, 1.0)) / PHASES.len() as f64
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub(super) fn draw(dst: &mut dyn Canvas, c: &Cell, k: f64, (turn, low): (f64, bool)) {
    let down = if low { UNDER_EYES } else { 0.0 };
    let (cx, cy) = (
        c.rect.max.x as f64 - INSET * k,
        c.rect.min.y as f64 + (INSET + down) * k,
    );
    let mut dot = |share: f64, radius: f64, r: f64, [red, green, blue]: [f32; 3], a: f32| {
        let (sin, cos) = (share * TAU).sin_cos();
        let (x, y) = (cx + sin * radius * k, cy - cos * radius * k);
        dst.fill_circle(x as f32, y as f32, (r * k) as f32, [red, green, blue, a]);
    };
    dot(0.0, 0.0, RING + 12.0, [0.05, 0.04, 0.03], 0.55);
    let all = DOTS * PHASES.len();
    for n in 0..all {
        let share = (n as f64 + 0.5) / all as f64;
        let bright = if share <= turn { 1.0 } else { 0.35 };
        dot(share, RING, 3.6, TONES[n / DOTS], bright);
    }
    let now = ((turn * PHASES.len() as f64) as usize).min(PHASES.len() - 1);
    dot(0.0, 0.0, 14.0, TONES[now], 1.0);
    dot(turn, RING, 7.0, [1.0, 1.0, 1.0], 1.0);
}

#[cfg(test)]
mod tests {
    use super::turn;

    #[test]
    fn jede_tageszeit_ist_ein_viertel_der_uhr() {
        assert_eq!(turn("day", 0.0), 0.0);
        assert_eq!(turn("dusk", 0.0), 0.25);
        assert_eq!(turn("night", 0.5), 0.625);
        assert_eq!(turn("dawn", 1.0), 1.0);
    }
}
