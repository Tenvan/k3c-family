//! Brennender Boden der Bosse, gemalt (`hazards` sagt, wo und wie stark): ein glühender Riss, der den Schadensbereich genau
//! deckt, darauf niedrige Flammen vor und hinter den Figuren. Derselbe Riss kündigt den Flächenschlag eines stehenden Bosses an,
//! ohne Flammen. Die Blätter liegen im Paket der Tiefen; wo sie fehlen, zeigen Glutring und Schein die Fläche.

use k3c_platform::{Affine, Art, Paint, Rgb};
use k3c_sim::state::{Enemy, World};

use super::hazards::{Blaze, blaze, herald, stands};
use super::painted::{Show, light};
use super::status::urgency;
use crate::art::Clip;
use crate::art::brush::{Luck, Place, UNIT, WALK};

pub const CRACK: &str = "effekte/glutriss";
pub const FLAMES: &str = "effekte/bodenfeuer";
/// Gemalte Risse mit ihrem Halbmesser in Units (`RADIEN` in `tools/paint/assets/depths/fireTrail.ts`).
pub const MADE: [(&str, f32); 2] = [("schmal", 1.5), ("breit", 3.0)];
/// Glut von Boden und Flammen.
const EMBER: Rgb = [1.0, 0.42, 0.14];
/// Farbe der Ankündigung ohne Blau: Auf dem kühlen Stein würde sie sonst rosa.
const DEEP: Rgb = [1.0, 0.4, 0.0];
const HOT: Rgb = [1.0, 0.6, 0.2];
/// Halbe Breite einer Flamme in Units; so weit bleibt sie vom Rand des Schadensbereichs fort.
const FLAME: f32 = 0.42;

#[allow(clippy::cast_possible_truncation)]
impl Show<'_> {
    /// Ob das Paket der Ebene den Riss trägt.
    fn has_crack(&self) -> bool {
        MADE.iter().all(|(a, _)| self.art.clip(CRACK, a).is_some())
    }

    /// Ob der Riss den Flächenschlag dieses Bosses ankündigt; sonst tut es der Warnring.
    pub fn cracks(&self, e: &Enemy) -> bool {
        e.warn.is_some() && self.has_crack() && stands(e)
    }

    /// Was am Boden liegt, vor den Figuren gezeichnet: Glutschein, Risse, hintere Flammen.
    pub fn burning_ground(&mut self, w: &World) {
        for (x, r, k) in w.enemies.iter().filter_map(|e| herald(w, e)) {
            // Liegender Lichtstreif so breit wie die Fläche, darüber ein flacher Schein
            let (at, half) = (self.at(x, -0.05), r as f32 * UNIT);
            self.streak((at.x - half, at.y), (at.x + half, at.y), 58.0, DEEP, 1.4 * k);
            self.streak((at.x - half * 0.7, at.y), (at.x + half * 0.7, at.y), 20.0, HOT, 0.8 * k);
            self.halo(at, r as f32 * 0.9, DEEP, 0.4 * k);
        }
        for e in &w.enemies {
            if let Some(z) = e.warn.as_ref().filter(|_| self.cracks(e)) {
                let u = urgency(z.r#in) as f32;
                self.crack((e.x, z.r), 0.25 + 0.75 * (u * 2.5).min(1.0), 0.12 + 0.75 * u);
            }
        }
        for h in &w.hazards {
            let b = blaze(h);
            if !self.crack((h.x, h.radius), b.ground, b.glow) {
                self.glowing_ring(h.x, h.radius, b.glow);
            }
        }
        for h in &w.hazards {
            self.flames((h.x, h.radius), blaze(h), true);
        }
    }

    /// Vordere Flammen, über den Füßen der Figuren.
    pub fn front_flames(&mut self, w: &World) {
        for h in &w.hazards {
            self.flames((h.x, h.radius), blaze(h), false);
        }
    }

    /// Licht des brennenden Bodens; teilt sich die Punktlichter der Bildhälfte mit den Zaubern.
    pub fn fire_lamps(&mut self, w: &World) {
        for h in &w.hazards {
            let flicker = 1.0 + 0.07 * (self.clock * 9.0 + h.x).sin() as f32;
            let k = 0.55 * blaze(h).fire * flicker;
            self.spell_lamp(self.at(h.x, 0.45), h.radius as f32 * 1.4 + 1.6, EMBER, k);
        }
        for (x, r, k) in w.enemies.iter().filter_map(|e| herald(w, e)) {
            self.spell_lamp(self.at(x, 0.2), r as f32 * 1.3 + 0.8, EMBER, 0.3 * k);
        }
    }

    /// Riss um `x` mit Halbmesser `r` in Units, Deckkraft und Glut 0 … 1. `false`, wenn sein Blatt fehlt.
    fn crack(&mut self, (x, r): (f64, f64), alpha: f32, glow: f32) -> bool {
        let r = r as f32;
        let Some((anim, made)) = MADE.iter().find(|m| r < m.1 * 1.4).or(MADE.last()) else {
            return false;
        };
        let Some(c) = self.art.clip(CRACK, anim).copied() else {
            return false;
        };
        // Eigener Takt je Ort; ein Boss, der steht, bewegt sich nicht
        let (i, tf) = (c.at(self.clock + x * 0.37), self.spread(&c, x, r / made));
        let v = &self.b.v;
        let mid = v.x(x);
        if mid + (r + 1.0) * UNIT < v.left || mid - (r + 1.0) * UNIT > v.right {
            return true;
        }
        let ash = |cold: f32| cold + (1.0 - cold) * glow.min(1.0);
        let body = Paint {
            tint: [ash(0.5), ash(0.3), ash(0.28)],
            alpha,
            ..Paint::new(Art::Color)
        };
        self.b.dst.paint(Some(c.tex), c.src(i), tf, &body);
        if c.glow.is_some() {
            self.b
                .dst
                .paint(c.glow, c.src(i), tf, &light([1.0; 3], 0.9 * glow * alpha));
        }
        true
    }

    /// Lage eines Risses: in der Breite genau um `k` gestreckt, in der Höhe weniger, damit er flach bleibt.
    pub fn spread(&self, c: &Clip, x: f64, k: f32) -> Affine {
        let v = &self.b.v;
        let (px, py) = v.at(v.x(x), WALK);
        let s = UNIT / c.density * v.s;
        let (a, d) = (s * k, s * k.sqrt().clamp(0.7, 1.3));
        Affine {
            a,
            d,
            tx: px - a * c.foot.0,
            ty: py - d * c.foot.1,
            ..Affine::IDENTITY
        }
    }

    /// Flammen einer Fläche; Ort, Größe und Takt jeder Flamme hängen nur an der Stelle der Fläche.
    fn flames(&mut self, (x, r): (f64, f64), b: Blaze, hind: bool) {
        let r = r as f32;
        let (count, (small, big), low) = if hind {
            ((r * 2.0).ceil(), (1.0, 1.5), -9.0)
        } else {
            ((r * 1.3).ceil(), (0.75, 1.1), 9.0)
        };
        if b.fire < 0.04 || count < 1.0 {
            return;
        }
        let spot = (x * 10.0).round() as i64;
        for n in 0..count as i64 {
            let mut luck = Luck::of(if hind { 41 } else { 43 }, spot * 64 + n);
            let size = luck.between(small, big);
            let room = (r - FLAME * size).max(0.0);
            let dx = ((n as f32 + luck.between(0.1, 0.9)) / count * 2.0 - 1.0) * room;
            let anim = if luck.chance(0.5) { "a" } else { "b" };
            let (flip, wait, sink) = (luck.chance(0.5), luck.between(0.0, 1.0), luck.between(-4.0, 4.0));
            let Some(c) = self.art.clip(FLAMES, anim).copied() else {
                return;
            };
            let i = c.at(self.clock + f64::from(wait));
            let at = Place::new(self.b.v.x(x) + dx * UNIT, WALK + low + sink)
                .sized(size * b.fire)
                .flipped(flip);
            self.b.stamp(&c, i, at, &Paint::new(Art::Color));
            if let Some(tex) = c.glow {
                self.b.stamp(&Clip { tex, ..c }, i, at, &light([1.0; 3], 0.85));
            }
        }
    }
}

#[cfg(test)]
#[path = "painted_hazards_tests.rs"]
mod painted_hazards_tests;
