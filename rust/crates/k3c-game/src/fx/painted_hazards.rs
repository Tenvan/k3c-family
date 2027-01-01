//! Brennender Boden der Bosse, gemalt (`hazards` sagt, wo und wie stark): ein glühender Riss, der den Schadensbereich genau
//! deckt, darauf niedrige Flammen vor und hinter den Figuren. Vorher zeigt jede angekündigte Fläche (`warnzones`), wo gleich
//! ein Schlag trifft. Die Blätter liegen im Paket der Tiefen; wo sie fehlen, zeigen Glutring und Schein die Fläche.

use k3c_platform::{Affine, Art, Paint, Rgb};
use k3c_sim::state::World;

use super::hazards::{Blaze, blaze, burning};
use super::painted::{GLOW, Show, light};
use super::painted_leaves::IDLE;
use super::painted_marks::RING;
use super::warnzones::{self, Zone};
use crate::art::Clip;
use crate::art::brush::{Luck, Place, UNIT, WALK};

pub const CRACK: &str = "effekte/glutriss";
pub const FLAMES: &str = "effekte/bodenfeuer";
/// Gemalte Risse mit ihrem Halbmesser in Units (`RADIEN` in `tools/paint/assets/depths/fireTrail.ts`).
pub const MADE: [(&str, f32); 2] = [("schmal", 1.5), ("breit", 3.0)];
/// Glut von Boden und Flammen.
pub(super) const EMBER: Rgb = [1.0, 0.42, 0.14];
const HOT: Rgb = [1.0, 0.6, 0.2];
/// Ankündigung: fast ohne Grün, sonst wird das addierte Licht auf Gras gelb.
const DANGER: Rgb = [1.0, 0.08, 0.03];
/// Deckendes Blutrot darunter.
const BLOOD: Rgb = [0.55, 0.02, 0.01];
/// Halbe Breite einer Flamme in Units; so weit bleibt sie vom Rand des Schadensbereichs fort.
const FLAME: f32 = 0.42;

#[allow(clippy::cast_possible_truncation)]
impl Show<'_> {
    /// Was am Boden liegt, vor den Figuren gezeichnet: angekündigte Flächen, Risse, hintere Flammen.
    pub fn burning_ground(&mut self, w: &World) {
        for z in warnzones::zones(w, self.lag) {
            self.warn_ground(z);
        }
        for h in burning(w) {
            let b = blaze(h);
            if !self.crack((h.x, h.radius), b.ground, b.glow) {
                self.glowing_ring(h.x, h.radius, b.glow);
            }
        }
        for h in burning(w) {
            self.flames((h.x, h.radius), blaze(h), true);
        }
        self.embers(w);
    }

    /// Angekündigte Fläche am Boden: blutrot gedeckt, damit sie auf sonnigem Gras wie im dunklen Stollen als Gefahr zu lesen
    /// ist; ein Ring genau um den getroffenen Bereich und darin ein zweiter, der bis zum Rand anschwillt. Alles wird nur
    /// stärker, nie blitzt etwas.
    fn warn_ground(&mut self, z: Zone) {
        let (at, half) = (self.at(z.x, -0.05), z.r as f32 * UNIT);
        let k = z.k;
        let (i, rim) = self.ring_at(z.x, z.r, 0.0);
        let (j, grow) = self.ring_at(z.x, z.r * f64::from(0.2 + 0.8 * k), 0.0);
        self.band(
            (at.x - half, at.x + half),
            at.y,
            46.0 + 30.0 * k,
            BLOOD,
            0.55 + 0.35 * k,
        );
        self.cover(RING, i, rim, BLOOD, 1.0);
        self.cover(RING, i, rim, BLOOD, 0.8);
        self.cover(RING, j, grow, BLOOD, 0.9);
        self.shine(RING, j, grow, DANGER, 0.5 + 1.0 * k);
        self.shine(RING, i, rim, DANGER, 0.9 + 0.9 * k);
        self.streak(
            (at.x - half, at.y),
            (at.x + half, at.y),
            14.0 + 24.0 * k,
            DANGER,
            0.3 + 0.9 * k,
        );
        self.crack((z.x, z.r), 0.4 + 0.6 * k, 0.2 + 0.8 * k);
    }

    /// Deckendes Band am Boden zwischen zwei Punkten: der Schein der Länge nach gezogen, mit Farbe statt Licht.
    fn band(&mut self, (x0, x1): (f32, f32), y: f32, high: f32, tint: Rgb, alpha: f32) {
        let Some(c) = self.leaf_of(GLOW, IDLE) else {
            return;
        };
        let s = self.b.v.s;
        let (mx, my) = self.b.v.at((x0 + x1) / 2.0, y);
        let (a, d) = ((x1 - x0) * s / c.w, high * s / c.h);
        let tf = Affine {
            a,
            d,
            tx: mx - a * c.w / 2.0,
            ty: my - d * c.h / 2.0,
            ..Affine::IDENTITY
        };
        let paint = Paint {
            tint,
            alpha,
            ..Paint::new(Art::Color)
        };
        self.b.dst.paint(Some(c.tex), c.src(0), tf, &paint);
    }

    /// Vor den Figuren: an beiden Enden jeder angekündigten Fläche eine rote Säule, die mit dem Schlag wächst; so bleibt die
    /// Breite auch im Gedränge zu sehen.
    pub fn warn(&mut self, w: &World) {
        for z in warnzones::zones(w, self.lag) {
            let (r, k) = (z.r as f32, z.k);
            for x in [z.x - z.r, z.x + z.r] {
                let foot = self.at(x, 0.0);
                let high = (1.1 + 0.9 * k) * UNIT;
                let top = foot.y - high;
                self.cover(
                    GLOW,
                    0,
                    self.at(x, high / UNIT * 0.35).sized(0.7 * UNIT / 47.0),
                    BLOOD,
                    0.85,
                );
                self.streak((foot.x, foot.y + 10.0), (foot.x, top), 26.0, DANGER, 1.6 + 0.6 * k);
                self.streak(
                    (foot.x, foot.y + 4.0),
                    (foot.x, top + high * 0.3),
                    9.0,
                    HOT,
                    1.4 + 0.6 * k,
                );
                self.halo(foot, 0.45 + 0.25 * k, DANGER, 1.0);
            }
            self.halo(self.at(z.x, 0.0), r * 0.8, DANGER, 0.08 + 0.2 * k);
            let reach = (r * UNIT * 1.2).max(90.0);
            self.lamp(self.at(z.x, 0.3), reach, DANGER, 0.2 + 0.4 * k);
        }
    }

    /// Vordere Flammen, über den Füßen der Figuren.
    pub fn front_flames(&mut self, w: &World) {
        for h in burning(w) {
            self.flames((h.x, h.radius), blaze(h), false);
        }
        self.front_embers(w);
    }

    /// Licht des brennenden Bodens; teilt sich die Punktlichter der Bildhälfte mit den Zaubern.
    pub fn fire_lamps(&mut self, w: &World) {
        for h in burning(w) {
            let flicker = 1.0 + 0.07 * (self.clock * 9.0 + h.x).sin() as f32;
            let k = 0.55 * blaze(h).fire * flicker;
            self.spell_lamp(self.at(h.x, 0.45), h.radius as f32 * 1.4 + 1.6, EMBER, k);
        }
    }

    /// Riss um `x` mit Halbmesser `r` in Units, Deckkraft und Glut 0 … 1. `false`, wenn sein Blatt fehlt.
    pub(super) fn crack(&mut self, (x, r): (f64, f64), alpha: f32, glow: f32) -> bool {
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
    pub(super) fn flames(&mut self, (x, r): (f64, f64), b: Blaze, hind: bool) {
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
            let Some(c) = self.leaf_of(FLAMES, anim).copied() else {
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
pub(super) mod painted_hazards_tests;
