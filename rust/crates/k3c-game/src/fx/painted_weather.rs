//! Gemaltes Wetter (NW8.5, L449 und L450): Regen und Wind des Taifuns, Sand im Sandsturm. Die Kacheln laufen nahtlos um und
//! liegen nebeneinander. Den Himmel dahinter verdunkelt `world::water_weather`. Die Flut gehört zum Fluss: `world::painted::flood`.

use k3c_platform::{Affine, Art, Paint, Rect, TexId};
use k3c_sim::state::World;

use super::painted::Show;
use super::painted_leaves::IDLE;
use crate::art::brush::{UNIT, WALK, smooth};
pub use crate::art::effect_sheets::{complete, covers};
use crate::view::weather::{SANDSTORM_VEIL, Sight, fade_strips, sight_of, veil_of};

const RAIN: &str = "effekte/regen-striche";
const WIND: &str = "effekte/wind-striche";
const SAND: &str = "effekte/sand-striche";
const CLOUDS: &str = "effekte/sand-schwaden";

/// Fall des Regens (nah, fern) in Punkten je Sekunde; je Punkt nach unten `SLANT` nach rechts.
const FALL: (f64, f64) = (1500.0, 1000.0);
const SLANT: f64 = 0.36;
const GUST: f64 = 900.0;
/// Zug des Sandsturms in Punkten je Sekunde: Schwaden hinten und vorn, Körner fern und nah.
const DRIFT: (f64, f64, f64, f64) = (90.0, 240.0, 320.0, 640.0);
/// Warmer Staub in der Luft und seine stärkste Deckung über Himmel und Wasser.
const DUST: [f32; 3] = [0.86, 0.66, 0.34];
const DUST_SKY: (f32, f32) = (0.22, 0.36);
const DUST_WATER: f32 = 0.3;
/// Die Figuren stehen frei: über der Gehlinie so viele Units, darunter so viele.
const CLEAR: (f32, f32) = (3.0, 0.4);
/// Über so viele Punkte laufen die Schwaden zu den Figuren hin aus, in so vielen Streifen.
const SOFT: f32 = 3.0 * UNIT;
const SOFT_STEPS: u16 = 24;

/// Die Bänder über und unter den Figuren zwischen `top` und `bottom` (Punkte des Vorbilds).
pub fn clear_bands(top: f32, bottom: f32) -> [(f32, f32); 2] {
    [(top, WALK - CLEAR.0 * UNIT), (WALK + CLEAR.1 * UNIT, bottom)]
}

/// Stärke der Böen (0.2 … 1): schwillt an und ab, weit unter drei Wechseln je Sekunde.
#[allow(clippy::cast_possible_truncation)]
pub fn gust(clock: f64) -> f32 {
    (0.6 + 0.3 * (clock * 2.1).sin() + 0.1 * (clock * 5.3).sin()) as f32
}

#[allow(clippy::cast_possible_truncation)]
impl Show<'_> {
    /// Hinter den Figuren: Staub und ferne Schwaden über Himmel und Bergen.
    pub fn weather_behind(&mut self, w: &World) {
        if veil_of(w) == Some(SANDSTORM_VEIL) {
            self.sand_sky();
        }
    }

    /// Vor den Figuren: Regen und Wind, Sand.
    pub fn weather_front(&mut self, w: &World) {
        if complete(self.art) && sight_of(w) == Sight::TaifunActive {
            self.typhoon();
        }
        if veil_of(w) == Some(SANDSTORM_VEIL) {
            self.sand();
        }
    }

    fn typhoon(&mut self) {
        let blow = gust(self.clock);
        for (anim, speed, alpha) in [("fern", FALL.1, 1.0), ("nah", FALL.0, 0.7 + 0.3 * blow)] {
            if anim == "nah" {
                let run = self.clock * GUST;
                self.tiles(WIND, IDLE, (run, 0.0), blow);
            }
            let down = self.clock * speed;
            self.tiles(RAIN, anim, (down * SLANT, down), alpha);
        }
    }

    /// Staubschleier und ziehende Schwaden hinter den Figuren.
    fn sand_sky(&mut self) {
        let v = self.b.v;
        let [(top, end), _] = clear_bands(v.top, v.bottom);
        self.dust(top, end - top, DUST_SKY.0, DUST_SKY.1);
        self.dust(end, 2.0 * UNIT, DUST_SKY.1, 0.0);
        self.clouds(self.clock * DRIFT.0, end, top);
    }

    /// Schwaden über dem Wasser und treibende Körner; der Boden bleibt frei.
    fn sand(&mut self) {
        let t = self.clock;
        let v = self.b.v;
        let [_, (top, bottom)] = clear_bands(v.top, v.bottom);
        self.dust(top, UNIT, 0.0, DUST_WATER);
        self.dust(top + UNIT, bottom - top - UNIT, DUST_WATER, DUST_WATER);
        self.clouds_near(t);
        self.tiles(SAND, "fern", (t * DRIFT.2, t * DRIFT.2 * 0.04), 1.0);
        self.tiles(SAND, "nah", (t * DRIFT.3, t * DRIFT.3 * 0.06), 1.0);
    }

    /// Die nahen Schwaden über dem Wasser.
    fn clouds_near(&mut self, t: f64) {
        let [_, (top, bottom)] = clear_bands(self.b.v.top, self.b.v.bottom);
        self.clouds(t * DRIFT.1, top, bottom);
    }

    /// Schwaden zwischen `clear`, wo sie ganz verschwinden, und `far`. Die Kachel ist nirgends durchsichtig, an einer geraden
    /// Schnittkante bliebe sonst eine Linie über das ganze Bild.
    fn clouds(&mut self, run: f64, clear: f32, far: f32) {
        let soft = (far - clear).clamp(-SOFT, SOFT);
        let at = |i: u16| clear + soft * f32::from(i) / f32::from(SOFT_STEPS);
        let mut band = |a: f32, b: f32, alpha| self.tiles_in(CLOUDS, IDLE, (run, 0.0), (a.min(b), a.max(b)), alpha);
        for i in 0..SOFT_STEPS {
            let alpha = smooth(0.0, 1.0, (f32::from(i) + 0.5) / f32::from(SOFT_STEPS));
            band(at(i), at(i + 1), alpha);
        }
        band(at(SOFT_STEPS), far, 1.0);
    }

    /// Verlauf aus Staub über die Breite der Zelle, `top` und `height` in Punkten des Vorbilds.
    fn dust(&mut self, top: f32, height: f32, from: f32, to: f32) {
        if height <= 0.0 {
            return;
        }
        let v = self.b.v;
        let (x, _) = v.at(v.left, top);
        let [r, g, b] = DUST;
        for (y, tall, a) in fade_strips(top, height, from, to) {
            let (_, sy) = v.at(v.left, y);
            let strip = Rect::new(x, sy, (v.right - v.left) * v.s, tall * v.s);
            self.b.dst.rect(strip, [r, g, b, a]);
        }
    }

    fn tiles(&mut self, id: &str, anim: &str, shift: (f64, f64), alpha: f32) {
        let area = (self.b.v.top, self.b.v.bottom);
        self.tiles_in(id, anim, shift, area, alpha);
    }

    /// Belegt das Band `(from, to)` der Zelle mit der Kachel, um `(dx, dy)` Punkte verschoben; nur der Quellausschnitt wird
    /// gekürzt.
    fn tiles_in(&mut self, id: &str, anim: &str, (dx, dy): (f64, f64), (from, to): (f32, f32), alpha: f32) {
        let Some(c) = self.art.clip(id, anim).copied() else {
            return;
        };
        let k = UNIT / c.density;
        let (wide, tall) = (c.w * k, c.h * k);
        if wide < 1.0 || tall < 1.0 {
            return;
        }
        let v = self.b.v;
        let shift = |d: f64, size: f32| d.rem_euclid(f64::from(size)) as f32 - size;
        let paint = Paint {
            alpha,
            ..Paint::new(Art::Body)
        };
        let src = c.src(0);
        let mut y = v.top + shift(dy, tall);
        while y < to {
            let (high, low) = (y.max(from), (y + tall).min(to));
            let mut x = v.left + shift(dx, wide);
            while x < v.right && low > high {
                let part = Rect::new(src.x, src.y + (high - y) / k, src.w, (low - high) / k);
                self.part(c.tex, part, (x, high), k, &paint);
                x += wide;
            }
            y += tall;
        }
    }

    /// Ausschnitt `part` eines Blatts mit der linken oberen Ecke `(x, y)` in Punkten des Vorbilds.
    fn part(&mut self, tex: TexId, part: Rect, (x, y): (f32, f32), k: f32, paint: &Paint) {
        let v = self.b.v;
        let (tx, ty) = v.at(x, y);
        let tf = Affine {
            a: k * v.s,
            d: k * v.s,
            tx,
            ty,
            ..Affine::IDENTITY
        };
        self.b.dst.paint(Some(tex), part, tf, paint);
    }
}

#[cfg(test)]
#[path = "painted_weather_tests.rs"]
mod painted_weather_tests;
