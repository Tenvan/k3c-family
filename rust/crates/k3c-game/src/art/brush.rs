//! Maße des Vorbilds: Die gemalte Welt rechnet in Punkten eines Bilds von 1920 × 1080 (Gehlinie y = 626, Bildmitte x = 960,
//! 45,3 Punkte je Unit). [`View`] bildet sie auf eine Zelle ab, [`Brush`] zeichnet Stücke damit, [`Luck`] verteilt sie fest.

use k3c_platform::{Affine, Art, Canvas, Paint, Rect, Sky, TexId};

use super::{Clip, Painted};
use crate::view::cell::Cell;

/// Punkte je Unit, Gehlinie und Bildmitte (wie `tools/paint/core/asset.ts` und `scene.wgsl`).
pub const UNIT: f32 = 45.3;
pub const WALK: f32 = 626.0;
pub const MID: f32 = 960.0;
/// Farbreihe des Laubs in `data/painted/<ebene>.json`.
pub const LEAF: u32 = 6;
/// Ebene der Preise, Balken und Zeichen: über der fertigen Szene, also weder im Wasser gespiegelt noch von Figuren verdeckt.
pub const SIGNS: u32 = 1;
/// Weicher Schatten am Boden, gemalt für ein Stück dieser Breite in Punkten.
const SHADOW: &str = "landschaft/schatten";
const SHADOW_WIDTH: f32 = 190.0;
/// So nah an der Quelle (Punkte) liegt der Schatten nach beiden Seiten, statt beim Durchreiten umzuspringen.
const SHADOW_TURN: f32 = 120.0;

/// Ausschnitt einer Zelle in Punkten des Vorbilds.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct View {
    pub rect: Rect,
    /// Logische Pixel je Punkt, Gehlinie und Mitte der Zelle in logischen Pixeln.
    pub s: f32,
    pub ground: f32,
    pub center: f32,
    /// Welt-x der Bildmitte in Punkten.
    pub cam: f32,
    pub left: f32,
    pub right: f32,
    pub top: f32,
    pub bottom: f32,
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl View {
    pub fn new(c: &Cell) -> View {
        let rect = c.rect.to_rect();
        let s = (c.camera.scale / f64::from(UNIT)).max(1e-3) as f32;
        let (ground, center) = (c.ground_y() as f32, c.camera.center as f32);
        let x = |px: f32| MID + (px - center) / s;
        let y = |py: f32| WALK + (py - ground) / s;
        View {
            rect,
            s,
            ground,
            center,
            cam: (c.camera.x * f64::from(UNIT)) as f32,
            left: x(rect.x),
            right: x(rect.x + rect.w),
            top: y(rect.y),
            bottom: y(rect.y + rect.h),
        }
    }

    /// x im Bild zu einem Welt-x in Units.
    pub fn x(&self, units: f64) -> f32 {
        (units * f64::from(UNIT) - f64::from(self.cam)) as f32 + MID
    }

    /// Welt-x in Units zu einem x im Bild.
    pub fn units(&self, x: f32) -> f64 {
        f64::from(x - MID + self.cam) / f64::from(UNIT)
    }

    /// Punkt des Bilds in logischen Pixeln.
    pub fn at(&self, x: f32, y: f32) -> (f32, f32) {
        (self.center + (x - MID) * self.s, self.ground + (y - WALK) * self.s)
    }
}

/// Lage eines Stücks: Fußpunkt, Größe, gespiegelt, Neigung im Bogenmaß, Scherung (Punkte nach rechts je Punkt Höhe).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Place {
    pub x: f32,
    pub y: f32,
    pub k: f32,
    pub flip: bool,
    pub lean: f32,
    pub shear: f32,
}

impl Place {
    pub const fn new(x: f32, y: f32) -> Place {
        Place {
            x,
            y,
            k: 1.0,
            flip: false,
            lean: 0.0,
            shear: 0.0,
        }
    }

    pub const fn sized(self, k: f32) -> Place {
        Place { k, ..self }
    }

    pub const fn flipped(self, flip: bool) -> Place {
        Place { flip, ..self }
    }

    pub const fn leaning(self, lean: f32) -> Place {
        Place { lean, ..self }
    }
}

/// Zeichnet gemalte Stücke in eine Zelle.
pub struct Brush<'a> {
    pub dst: &'a mut dyn Canvas,
    pub v: View,
}

impl Brush<'_> {
    /// Stück mit seinem Fußpunkt auf `at`; außerhalb der Zelle geschieht nichts.
    pub fn stamp(&mut self, c: &Clip, frame: i64, at: Place, p: &Paint) {
        if p.alpha > 0.0
            && let Some(tf) = self.lay(c, at)
        {
            self.dst.paint(Some(c.tex), c.src(frame), tf, p);
        }
    }

    /// Zeichen in voller Farbe ohne Licht; der Aufrufer stellt vorher die Ebene [`SIGNS`] ein.
    pub fn sign(&mut self, c: &Clip, frame: i64, at: Place, alpha: f32) {
        if alpha > 0.0
            && let Some(tf) = self.lay(c, at)
        {
            self.dst.sprite_tf(c.tex, c.src(frame), tf, [1.0, 1.0, 1.0, alpha]);
        }
    }

    /// Lage des Stücks in der Zelle; `None` außerhalb.
    fn lay(&self, c: &Clip, at: Place) -> Option<Affine> {
        let k = at.k * UNIT / c.density;
        let v = &self.v;
        let reach = (c.w.max(c.foot.0 * 2.0)).max(2.0 * (c.w - c.foot.0)) * k / 2.0;
        let swing = c.h * k * (at.lean.abs() + at.shear.abs());
        let hidden = at.x + reach + swing < v.left
            || at.x - reach - swing > v.right
            || at.y + (c.h - c.foot.1) * k + swing < v.top
            || at.y - c.foot.1 * k > v.bottom;
        if hidden {
            return None;
        }
        let s = k * v.s;
        let sx = if at.flip { -s } else { s };
        let (px, py) = v.at(at.x, at.y);
        let (sin, cos) = at.lean.sin_cos();
        let (a, b, cc, d) = (cos * sx, -sin * s - at.shear * s, sin * sx, cos * s);
        Some(Affine {
            a,
            b,
            c: cc,
            d,
            tx: px - a * c.foot.0 - b * c.foot.1,
            ty: py - cc * c.foot.0 - d * c.foot.1,
        })
    }

    /// Nur der Teil eines stehenden Stücks unter der Höhe `line` (Bühnenpunkte), Bild `frame`. Zugeschnitten wird das
    /// Stück selbst: Ein eigener Ausschnitt fiele aus der Szene, und gemalte Stücke zeigt nur die Szene.
    pub fn stamp_below(&mut self, c: &Clip, frame: i64, at: Place, p: &Paint, line: f32) {
        let k = at.k * UNIT / c.density;
        let v = &self.v;
        let top = at.y - c.foot.1 * k;
        let cut = ((line - top) / k).clamp(0.0, c.h);
        let (tx, ty) = v.at(at.x - c.foot.0 * k, top + cut * k);
        let tf = Affine {
            a: k * v.s,
            d: k * v.s,
            tx,
            ty,
            ..Affine::IDENTITY
        };
        let src = c.src(frame);
        let part = Rect::new(src.x, src.y + cut, src.w, src.h - cut);
        self.dst.paint(Some(c.tex), part, tf, p);
    }

    /// Linker Teil (`part` = 0 … 1 der Breite) eines Stücks auf `at`, für bündige Kacheln.
    pub fn stamp_part(&mut self, c: &Clip, part: f32, at: Place, p: &Paint) {
        let k = at.k * UNIT / c.density;
        let v = &self.v;
        let left = at.x - c.foot.0 * k;
        if left > v.right || left + c.w * k * part < v.left {
            return;
        }
        let (tx, ty) = v.at(left, at.y - c.foot.1 * k);
        let tf = Affine {
            a: k * v.s,
            d: k * v.s,
            tx,
            ty,
            ..Affine::IDENTITY
        };
        let src = c.src(0);
        self.dst
            .paint(Some(c.tex), Rect::new(src.x, src.y, src.w * part, src.h), tf, p);
    }

    /// Schatten eines `wide` Punkte breiten Stücks auf dem Gras: fällt von Sonne oder Mond weg und verblasst mit ihnen
    /// und dort, wo die nächste Quelle übernimmt.
    pub fn shadow(&mut self, art: &Painted, wide: f32, at: Place, sky: Option<Sky>, alpha: f32) {
        let (Some(s), Some(sky)) = (art.still(SHADOW), sky) else {
            return;
        };
        let place = Place::new(at.x, at.y + 1.0).sized((wide / SHADOW_WIDTH).clamp(0.3, 2.2));
        for (flip, part) in shadow_sides(sky.x - at.x) {
            if part > 0.0 {
                let paint = Paint {
                    alpha: alpha * (0.3 + 0.35 * sky.strength) * sky.side * part,
                    ..Paint::new(Art::Shadow)
                };
                self.stamp(&s, 0, place.flipped(flip), &paint);
            }
        }
    }

    /// Panorama, das in x umläuft: `scroll` = Anteil der Kamerafahrt (1 = Boden), `drift` = eigener Lauf in Punkten,
    /// `y` = Höhe des Fußpunkts, `ky` = Streckung in der Höhe.
    pub fn strip(&mut self, c: &Clip, (scroll, drift): (f32, f32), (y, ky): (f32, f32), p: &Paint) {
        let v = self.v;
        let k = UNIT / c.density;
        let w = c.w * k;
        if w <= 0.0 || p.alpha <= 0.0 {
            return;
        }
        let start = MID - v.cam * scroll + drift;
        let mut x = start + ((v.left - start) / w).floor() * w;
        while x < v.right {
            let (tx, ty) = v.at(x, y - c.foot.1 * k * ky);
            let tf = Affine {
                a: k * v.s,
                d: k * ky * v.s,
                tx,
                ty,
                ..Affine::IDENTITY
            };
            self.dst.paint(Some(c.tex), c.src(0), tf, p);
            x += w;
        }
    }

    /// Fläche über die ganze Zelle (Himmel, Waldgrund, Strahlen).
    pub fn whole(&mut self, tex: Option<TexId>, p: &Paint) {
        let r = self.v.rect;
        let tf = Affine {
            a: r.w,
            d: r.h,
            tx: r.x,
            ty: r.y,
            ..Affine::IDENTITY
        };
        self.dst.paint(tex, Rect::new(0.0, 0.0, 1.0, 1.0), tf, p);
    }

    /// Feste Plätze im Weltraster: ruft `f` mit dem x im Bild und dem Glück jedes Felds der Breite `step` (Punkte).
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    pub fn raster(&mut self, seed: u32, step: f32, scroll: f32, margin: f32, mut f: impl FnMut(&mut Self, f32, Luck)) {
        let shift = MID - self.v.cam * scroll;
        let first = ((self.v.left - margin - shift) / step).floor() as i64;
        let last = ((self.v.right + margin - shift) / step).ceil() as i64;
        for k in first..=last {
            let mut l = Luck::of(seed, k);
            let x = (k as f32 + 0.1 + 0.8 * l.roll()) * step + shift;
            f(self, x, l);
        }
    }
}

/// Fester Zufall aus einer Stelle der Welt: gleiche Stelle, gleiches Aussehen (nur Darstellung, nie Simulation).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Luck(u32);

impl Luck {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    pub fn of(seed: u32, k: i64) -> Luck {
        let mut l = Luck(seed.wrapping_mul(0x9e37_79b9) ^ (k as u32).wrapping_mul(0x85eb_ca6b) ^ ((k >> 32) as u32));
        l.step();
        l
    }

    fn step(&mut self) -> u32 {
        self.0 = self.0.wrapping_add(0x9e37_79b9);
        let mut z = self.0;
        z = (z ^ (z >> 16)).wrapping_mul(0x21f0_aaad);
        z = (z ^ (z >> 15)).wrapping_mul(0x735a_2d97);
        z ^ (z >> 15)
    }

    /// Nächster Wert 0 … 1.
    #[allow(clippy::cast_precision_loss)]
    pub fn roll(&mut self) -> f32 {
        (self.step() >> 8) as f32 / 16_777_216.0
    }

    /// Wert zwischen `a` und `b`.
    pub fn between(&mut self, a: f32, b: f32) -> f32 {
        a + (b - a) * self.roll()
    }

    pub fn chance(&mut self, p: f32) -> bool {
        self.roll() < p
    }

    /// Ein Stück aus einer Auswahl; `None` nur bei leerer Auswahl.
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_precision_loss,
        clippy::cast_sign_loss
    )]
    pub fn pick<'a, T>(&mut self, l: &'a [T]) -> Option<&'a T> {
        l.get(((self.roll() * l.len() as f32) as usize).min(l.len().saturating_sub(1)))
    }
}

/// Anteil des gespiegelten und des ungespiegelten Schattens; `dx` = Quelle minus Fußpunkt. Unter der Quelle je die Hälfte.
fn shadow_sides(dx: f32) -> [(bool, f32); 2] {
    let t = smooth(-SHADOW_TURN, SHADOW_TURN, dx);
    [(false, 1.0 - t), (true, t)]
}

/// Weicher Übergang 0 … 1 zwischen `a` und `b`.
pub fn smooth(a: f32, b: f32, x: f32) -> f32 {
    let t = ((x - a) / (b - a)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

#[cfg(test)]
#[path = "brush_tests.rs"]
mod brush_tests;
