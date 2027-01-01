//! Zug am Schwert im Stein (B-1418): Löst es sich, steht eine goldene Lichtsäule über dem Stein. Hält der Stein es fest, schlägt
//! die Klinge zurück: Funken stieben zu beiden Seiten, Staub quillt auf, und das blaue Leuchten sinkt in den Stein.

use k3c_platform::{Art, Paint, Rgb};

use super::painted::{GOLD, SPARK, Show};
use super::painted_leaves::IDLE;
use super::painted_wonders::{SUN, puff};
use super::wonders::Running;
use crate::art::brush::{Luck, smooth};
use crate::art::spelltime::SWORD_FALL as FALL;

const DUST: &str = "effekte/baustaub";
const EMBER: Rgb = [1.0, 0.62, 0.28];
const GLOW: Rgb = [0.5, 0.85, 1.0];
const STONE: Rgb = [0.78, 0.76, 0.74];
/// Höhe des Spalts, in dem die Klinge steckt, und der Parierstange, in Units.
const SLOT: f32 = 2.0;
const GUARD: f32 = 3.8;
/// Fall der Funken in Units je Sekunde².
const PULL: f32 = 11.0;

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
impl Show<'_> {
    pub(super) fn sword_pull(&mut self, r: &Running, won: bool, p: f32, calm: f32) {
        if won {
            let k = smooth(0.0, 0.12, p) * (1.0 - p) * calm;
            self.pillar(r.x, 9.0, SUN, k);
            self.lamp(self.at(r.x, 2.6), 280.0, SUN, 0.6 * k);
            self.cloud(r, 1.0, p, &puff(26, 1.4, 4.5, 1.7, GOLD));
            return;
        }
        let t = (self.clock - r.at - FALL) as f32;
        if t < 0.0 {
            // Der Ruck: Das Blau spannt sich um den Griff
            let k = smooth(-(FALL as f32), -0.15, t);
            return self.halo(self.at(r.x, GUARD), 2.4, GLOW, 0.9 * k * calm);
        }
        self.dust_burst(r, t);
        self.sink(r.x, t, calm);
        let hit = smooth(0.35, 0.0, t) * calm;
        self.halo(self.at(r.x, SLOT + 0.4), 2.2, EMBER, hit);
        self.lamp(self.at(r.x, SLOT + 0.6), 240.0, EMBER, 0.7 * hit);
        self.spray(r, t);
    }

    /// Das blaue Leuchten rutscht vom Griff in den Stein und ist fort.
    fn sink(&mut self, x: f64, t: f32, calm: f32) {
        let q = t / 0.8;
        if q < 1.0 {
            let up = GUARD + (0.8 - GUARD) * q * q;
            self.halo(self.at(x, up), 2.4 * (1.0 - 0.6 * q), GLOW, (1.0 - q) * calm);
        }
    }

    /// Funken fliegen als kurze Striche in zwei Fächern vom Spalt weg und fallen.
    fn spray(&mut self, r: &Running, t: f32) {
        let mut luck = Luck::of(101, (r.at * 30.0).round() as i64 * 31 + (r.x * 10.0).round() as i64);
        for n in 0..26 {
            let (vx, vy) = (luck.between(1.6, 6.4), luck.between(2.2, 6.6));
            let life = luck.between(0.45, 0.95);
            let q = t / life;
            if q >= 1.0 {
                continue;
            }
            let side = if n % 2 == 0 { 1.0 } else { -1.0 };
            let spot = |t: f32| {
                let up = (SLOT + 0.3 + vy * t - PULL * t * t / 2.0).max(0.05);
                (f64::from(side * (0.2 + vx * t)), up)
            };
            let ((ax, a), (bx, b)) = (spot((t - 0.05).max(0.0)), spot(t));
            let (from, to) = (self.at(r.x + ax, a), self.at(r.x + bx, b));
            let k = 1.0 - q * q;
            self.streak((from.x, from.y), (to.x, to.y), 11.0, EMBER, k);
            self.shine(SPARK, n, to.sized(1.7), EMBER, k);
        }
    }

    /// Steinstaub quillt zu beiden Seiten vom Spalt auf und zieht nach außen.
    fn dust_burst(&mut self, r: &Running, t: f32) {
        let Some(c) = self.leaf_of(DUST, IDLE).copied() else {
            return;
        };
        let mut luck = Luck::of(103, (r.at * 30.0).round() as i64);
        for n in 0..8 {
            let side = if n % 2 == 0 { 1.0 } else { -1.0 };
            let (far, up, size) = (luck.between(0.3, 1.9), luck.between(0.2, 1.7), luck.between(0.7, 1.1));
            let age = t - luck.between(0.0, 0.12);
            let i = c.at(f64::from(0.12 + age * 0.6));
            if age < 0.0 || i >= c.frames {
                continue;
            }
            let push = 0.9 * (1.0 - (-3.0 * age).exp());
            let at = self
                .at(r.x + f64::from(side * (far + push)), up + 0.3 * age)
                .sized(size)
                .flipped(side < 0.0);
            let paint = Paint {
                light: 1.6 * self.dust,
                tint: STONE,
                alpha: 0.85,
                ..Paint::new(Art::Body)
            };
            self.b.stamp(&c, i, at, &paint);
        }
    }
}
