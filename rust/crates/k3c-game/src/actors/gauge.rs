//! Lebens- und Baubalken der gemalten Welt: schmal, dunkel hinterlegt, Goldfassung mit kleinen Rauten an den Enden, Füllung mit
//! weichem Verlauf. Figuren und Bauten (`props`) nutzen denselben.

use k3c_platform::{Canvas, Rect};

use crate::art::gilt;

/// Farben der Füllung (gerade, 0 … 1).
pub const LIFE: [f32; 3] = [0.47, 0.68, 0.36];
pub const FOE: [f32; 3] = [0.76, 0.27, 0.22];
pub const WORK: [f32; 3] = [0.90, 0.66, 0.32];
const GOLD: [f32; 3] = [0.86, 0.67, 0.36];
const DARK: [f32; 3] = [0.07, 0.045, 0.03];
/// Höhe in Units.
pub const HIGH: f64 = 0.15;
/// Deckkraft des ganzen Balkens: Er soll da sein, aber nicht rufen.
const CALM: f64 = 0.88;

/// Helligkeit der Füllung von oben nach unten.
const SHEEN: [f32; 4] = [1.28, 1.08, 0.88, 0.68];

/// Zeichnet den Balken der Breite `w` um `x` (Mitte) mit Unterkante `y` in Bildpunkten; `unit` = Bildpunkte je Unit.
#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
pub fn gauge(dst: &mut dyn Canvas, (x, y, w): (f64, f64, f64), unit: f64, frac: f64, fill: [f32; 3], alpha: f64) {
    let a = alpha.clamp(0.0, 1.0) * CALM;
    if a <= 0.0 || w <= 0.0 {
        return;
    }
    let (h, line) = ((HIGH * unit).max(4.0), (0.028 * unit).max(1.0));
    let (left, top) = (x - w / 2.0, y - h);
    let mut area = |x: f64, y: f64, w: f64, h: f64, c: [f32; 3], a: f64| {
        dst.rect(
            Rect::new(x as f32, y as f32, w as f32, h as f32),
            [c[0], c[1], c[2], a as f32],
        );
    };
    area(left - line, top - line, w + 2.0 * line, h + 2.0 * line, DARK, 0.62 * a);
    let (part, strip) = (w * frac.clamp(0.0, 1.0), h / SHEEN.len() as f64);
    for (i, k) in SHEEN.into_iter().enumerate() {
        let c = fill.map(|v| (v * k).min(1.0));
        area(left, top + strip * i as f64, part, strip, c, a);
    }
    for edge in [top - line, y] {
        area(left - line, edge, w + 2.0 * line, line, GOLD, 0.8 * a);
    }
    for end in [left - line, left + w + line] {
        gilt::gem(dst, end, y - h / 2.0, 0.62 * h, 0.9 * a);
    }
}
