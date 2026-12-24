//! Dunkler Saum um Schrift und Zeichen der Schilder in der gemalten Welt: Er folgt ihrer Form und läuft nach außen aus.
//! So bleiben Preise vor Laterne, Lichtbahn und Hochofen lesbar, ohne dass ein Fleck auf dem Hintergrund liegt.

use std::f64::consts::FRAC_PI_8;

use k3c_platform::{Affine, Canvas};

use super::plan::Item;
use crate::art::brush::{UNIT, View};
use crate::art::{Clip, Font, OUTLINE8};
use crate::view::cell::Cell;

/// Ringe von außen nach innen: Abstand als Anteil der Größe des Zeichens und Deckkraft je Abzug.
const RINGS: [(f64, f32); 3] = [(0.10, 0.10), (0.068, 0.20), (0.035, 0.45)];
/// Warmes Fast-Schwarz: Es dunkelt jeden Grund in seiner eigenen Farbe ab.
const DARK: [u8; 3] = [15, 9, 4];

/// Ruft `stamp` für jeden Abzug des Saums mit Versatz und Deckkraft auf; `size` in Bildpunkten.
fn around(size: f64, mut stamp: impl FnMut(f64, f64, f32)) {
    for (i, (reach, dark)) in RINGS.into_iter().enumerate() {
        // Jeder zweite Ring um einen halben Schritt gedreht: Seine Abzüge liegen in den Lücken der Nachbarn
        let (sin, cos) = if i % 2 == 0 { (0.0, 1.0) } else { FRAC_PI_8.sin_cos() };
        let r = reach * size;
        for [x, y] in OUTLINE8 {
            stamp((x * cos - y * sin) * r, (x * sin + y * cos) * r, dark);
        }
    }
}

/// Saum um die Schrift mit der linken oberen Ecke `at`.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
pub(super) fn letters(dst: &mut dyn Canvas, font: &mut Font, text: &str, at: (f64, f64), size: f64) {
    around(size, |dx, dy, a| {
        let [r, g, b] = DARK.map(|v| (f32::from(v) * a) as u8); // vormultipliziert
        font.draw(dst, text, at.0 + dx, at.1 + dy, size, [r, g, b, (255.0 * a) as u8]);
    });
}

/// Saum um das Bild `frame` eines Zeichens (Münze, Material), Fuß bei (x, y) des Eintrags.
#[allow(clippy::cast_possible_truncation)]
pub(super) fn icon(dst: &mut dyn Canvas, c: &Cell, clip: &Clip, frame: i64, it: &Item) {
    let v = View::new(c);
    let k = if it.w > 0.0 { it.w as f32 } else { 1.0 };
    let s = k * UNIT / clip.density * v.s;
    let x = c.camera.screen_x(it.x) as f32 - clip.foot.0 * s;
    let y = c.screen_y(it.y) as f32 - clip.foot.1 * s;
    let [r, g, b] = DARK.map(|dark| f32::from(dark) / 255.0);
    around(f64::from(k) * c.camera.scale * 0.7, |dx, dy, a| {
        let mut tf = Affine::IDENTITY;
        tf.scale(s, s).translate(x + dx as f32, y + dy as f32);
        dst.sprite_tf(clip.tex, clip.src(frame), tf, [r, g, b, a]);
    });
}
