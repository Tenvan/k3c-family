//! Alles, was über dem Filmbild liegt: Zeile, Titel und Blende. Farben und Schrift wie im gemalten Menü.

use k3c_platform::{Canvas, Rect};

use super::Film;
use crate::art::{Font, Library};
use crate::menu::scenic;
use crate::view::cell::rect;
use crate::view::screen::Z_VEIL;

/// Abstand der Zeile vom unteren Rand als Anteil der Bildhöhe.
const FOOT: f64 = 0.04;
/// Schriftgrößen als Anteil der Bildhöhe.
const LINE_SIZE: f64 = 0.032;
/// Ab dieser Breite (Anteil des Bilds) bricht die Zeile in zwei um.
const LINE_WIDTH: f64 = 0.7;
/// Zeilenabstand als Vielfaches der Schriftgröße.
const LEADING: f64 = 1.3;
/// Tinte: warmes Weiß.
const PALE: [f64; 3] = [236.0, 226.0, 204.0];

/// Vormultiplizierte Farbe mit Deckkraft `k`.
fn ink(c: [f64; 3], k: f64) -> [u8; 4] {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let byte = |v: f64| v.round().clamp(0.0, 255.0) as u8;
    let k = k.clamp(0.0, 1.0);
    [byte(c[0] * k), byte(c[1] * k), byte(c[2] * k), byte(255.0 * k)]
}

/// Zeile mittig bei `y` (Oberkante), mit weichem Schatten.
fn centered(c: &mut dyn Canvas, font: &mut Font, text: &str, y: f64, size: f64, (color, k): ([f64; 3], f64)) {
    let (w, _) = font.measure(text, size);
    let x = (f64::from(c.size().0) - w) / 2.0;
    let d = size * 0.045;
    for (dx, dy, a) in [(0.0, 2.0, 0.40), (1.0, 1.0, 0.25), (-1.0, 1.0, 0.25)] {
        font.draw(c, text, x + dx * d, y + dy * d, size, ink([0.0; 3], k * a));
    }
    font.draw(c, text, x, y, size, ink(color, k));
}

/// Teilt eine zu lange Zeile an der Lücke, die der Mitte am nächsten liegt.
pub(super) fn halves(text: &str) -> [&str; 2] {
    let gap = text
        .match_indices(' ')
        .map(|(i, _)| i)
        .min_by_key(|i| (i * 2).abs_diff(text.len()));
    gap.map_or([text, ""], |i| [&text[..i], &text[i + 1..]])
}

/// Zeichnet Zeile, Titel und die Blende `veil` (0 … 1) über das fertige Bild.
pub fn draw(film: &Film, veil: f64, c: &mut dyn Canvas, lib: Option<&mut Library>, lang: &str) {
    let (w, h) = c.size();
    #[allow(clippy::cast_possible_truncation)]
    let veil = veil as f32;
    if let Some(lib) = lib.filter(|l| !l.font.fallback) {
        let hh = f64::from(h);
        if let Some((text, k)) = film.line(lang) {
            let (size, y) = (hh * LINE_SIZE, hh * (1.0 - FOOT - LINE_SIZE));
            if lib.font.measure(text, size).0 > f64::from(w) * LINE_WIDTH {
                let [upper, lower] = halves(text);
                centered(c, &mut lib.font, upper, y - size * LEADING, size, (PALE, k));
                centered(c, &mut lib.font, lower, y, size, (PALE, k));
            } else {
                centered(c, &mut lib.font, text, y, size, (PALE, k));
            }
        }
        let k = film.title();
        if k > 0.0 {
            #[allow(clippy::cast_possible_truncation)]
            let win = rect(0, 0, w as i64, h as i64);
            scenic::shade(c, win, 900.0, k);
            scenic::crest(c, &mut lib.title, win, k);
        }
    }
    if veil > 0.0 {
        c.layer(Z_VEIL);
        c.rect(Rect::new(0.0, 0.0, w, h), [0.0, 0.0, 0.0, veil]);
    }
}
