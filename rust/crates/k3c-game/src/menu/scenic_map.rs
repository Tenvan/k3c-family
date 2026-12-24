//! Gemalte Zeichen der Menüseiten (`anzeige/karte`, `anzeige/siegel`, Maler in `tools/paint/assets/hud/map.ts`) und die
//! Inselkarte der Seite „Lage der Insel“: Goldlinie über die Breite der Stufe, darauf Burg, Portale, Gegner und Könige.

use k3c_platform::{Affine, Canvas};

use super::draw::Painter;
use crate::art::gilt::{crown, gem, rule};
use crate::art::{Clip, STILL};
use crate::view::screen::{IsleMark, IsleSign};

/// Platz der Karte über der Tafel und die Höhe ihrer Linie darin (px bei 1080p).
pub(super) const MAP_H: f64 = 112.0;
const LINE: f64 = 90.0;
/// Rand links und rechts, damit auch am Ende der Insel ein Zeichen ganz auf der Karte steht.
const EDGE: f64 = 40.0;

/// Blatt und Größe eines Zeichens; der eigene König ist größer als sein Mitspieler.
fn look(s: IsleSign) -> (&'static str, f64, f64) {
    match s {
        IsleSign::Castle => ("burg", 1.1, 1.0),
        IsleSign::Portal => ("portal", 1.15, 1.0),
        IsleSign::Stairs => ("treppe", 1.15, 1.0),
        IsleSign::Enemy => ("gegner", 1.15, 1.0),
        IsleSign::King { index, own, down } => (
            if index.rem_euclid(2) == 0 {
                "koenig-blau"
            } else {
                "koenig-rot"
            },
            if own { 1.2 } else { 1.0 },
            if down { 0.45 } else { 1.0 },
        ),
        IsleSign::Bottle => ("flasche", 0.95, 1.0),
        IsleSign::Goal => ("ziel", 0.95, 1.0),
    }
}

/// Bildpunkt der Lage `pos` (0 bis 1) auf der Karte von `x` an mit der Breite `w`.
fn map_x(pos: f64, x: f64, w: f64, k: f64) -> f64 {
    x + EDGE * k + pos.clamp(0.0, 1.0) * (w - 2.0 * EDGE * k)
}

/// Legt ein ruhendes Blatt mit dem Fußpunkt auf `at`, `k` Pixel je Einheit.
#[allow(clippy::cast_possible_truncation)]
fn stamp(dst: &mut dyn Canvas, c: &Clip, at: (f64, f64), k: f64, a: f64) {
    if a <= 0.0 || c.density <= 0.0 {
        return;
    }
    let s = (k / f64::from(c.density)) as f32;
    let mut g = Affine::IDENTITY;
    g.translate(-c.foot.0, -c.foot.1)
        .scale(s, s)
        .translate(at.0 as f32, at.1 as f32);
    dst.sprite_tf(c.tex, c.src(0), g, [1.0, 1.0, 1.0, a.min(1.0) as f32]);
}

impl Painter {
    fn painted(&self, id: &str, anim: &str) -> Option<Clip> {
        let lib = self.lib.as_ref()?.try_borrow().ok()?;
        lib.painted.as_ref()?.clip(id, anim).copied()
    }

    /// Wachssiegel des Grads (`badge` = Asset des Papier-Siegels) um die Mitte `at` mit dem Durchmesser `d`.
    pub(super) fn wax_seal(&self, dst: &mut dyn Canvas, badge: &str, at: (f64, f64), d: f64, a: f64) {
        let grade = badge.rsplit('-').next().unwrap_or(STILL);
        if let Some(c) = self.painted("anzeige/siegel", grade) {
            stamp(dst, &c, at, d / 52.0, a);
        }
    }

    /// Die Karte in den Streifen der Höhe `MAP_H` ab `y`.
    pub(super) fn isle_map(
        &self,
        dst: &mut dyn Canvas,
        marks: &[IsleMark],
        (x, y, w): (f64, f64, f64),
        k: f64,
        a: f64,
    ) {
        let line = y + LINE * k;
        rule(dst, (x, x + w), line, (2.2 * k).max(1.0), (true, true), a);
        for m in marks {
            let (anim, size, on) = look(m.sign);
            let at = map_x(m.pos, x, w, k);
            match self.painted("anzeige/karte", anim) {
                Some(c) => stamp(dst, &c, (at, line + k), size * k, on * a),
                None if matches!(m.sign, IsleSign::King { .. }) => crown(dst, at, line, 30.0 * k, on * a),
                None => gem(dst, at, line, 7.0 * k, on * a),
            }
            if let IsleSign::King { own: true, .. } = m.sign {
                gem(dst, at, line + 11.0 * k, 6.0 * k, a);
            }
        }
    }
}

#[cfg(test)]
#[path = "scenic_map_tests.rs"]
mod scenic_map_tests;
