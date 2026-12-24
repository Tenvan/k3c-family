//! Gemalte Zeichen am Boden und an Figuren: Warnring vor einem Flächenschlag, Zauber und Status als weicher Lichtschein in der
//! Farbe des Skills. Lage, Größe und Dauer sind die des Papierschnitts, nur die harten Kreise sind fort.

use std::f64::consts::TAU;

use k3c_platform::{Art, Paint, Rgb};
use k3c_sim::state::World;

use super::effects::{Effect, UNIT_PX};
use super::looks::piece_at;
use super::painted::{GOLD, SPARK, Show, light, luck_of, soft};
use super::painted_leaves::IDLE;
use super::paintmarks::{LAST_STAND_PULSE, STORM_BOLT_PX, STORM_BOLTS, STUN_SPIN};
use super::status::{Carrier, Mark, StatusKind, urgency};
use crate::art::Clip;
use crate::art::brush::{Place, UNIT, WALK};

/// Kronenzeichen über verspotteten Gegnern: Blatt und Bewegung, dazu das Bild, in dem es ruhig steht.
const CROWN: (&str, &str) = ("zauber/spott", "krone");
const CROWN_REST: i64 = 9;
const RING: &str = "effekte/bodenring";
/// Halbmesser des gemalten Rings in Punkten (`RINGMASS` in `tools/paint/assets/effects/shine.ts`).
const RING_R: f32 = 90.0;
const EMBER: Rgb = [1.0, 0.3, 0.12];
/// Dunkle Glut unter dem Warnring, damit er auch auf sonnigem Gras rot bleibt.
const COAL: Rgb = [0.42, 0.05, 0.03];
const EARTH: Rgb = [0.16, 0.11, 0.07];
const FROST: Rgb = [0.55, 0.85, 1.0];
/// Sekunden, bis die Blitze des Gewitters an neue Stellen springen: höchstens drei Blitze je Sekunde, hier zwei.
pub const STORM_STEP: f64 = 0.5;
/// Welt-px (32 je Unit) in Punkte des Vorbilds.
const PX: f32 = UNIT / UNIT_PX as f32;

/// Atem des Warnrings: ruhig, damit nichts blitzt.
fn breath(clock: f64, x: f64) -> f32 {
    #[allow(clippy::cast_possible_truncation)]
    let s = ((clock * 1.5 + x * 0.13) * TAU).sin() as f32;
    1.0 + 0.12 * s
}

#[allow(clippy::cast_possible_truncation)]
impl Show<'_> {
    /// Liegender Ring mit Halbmesser `r` in Units um Welt-x `x`.
    fn ring(&mut self, x: f64, r: f64, tint: Rgb, k: f32) {
        let (i, at) = self.ring_at(x, r, x);
        self.shine(RING, i, at, tint, k);
    }

    /// Fläche ohne eigenes Blatt: dunkel unterlegter Glutring genau um den Schadensbereich.
    pub fn glowing_ring(&mut self, x: f64, r: f64, k: f32) {
        let (i, at) = self.ring_at(x, r, x);
        self.cover(RING, i, at, COAL, 0.8 * k);
        self.shine(RING, i, at, EMBER, 1.3 * k);
        self.halo(self.at(x, 0.0), r as f32 * 0.9, EMBER, 0.4 * k);
    }

    /// Aufgeworfene Erde, wo der Riss eines Flächenschlags kein Blatt hat: dunkler Ring genau um den getroffenen Bereich.
    pub fn furrow(&mut self, x: f64, r: f64, k: f32) {
        let (i, at) = self.ring_at(x, r, 0.0);
        self.cover(RING, i, at, EARTH, 0.85 * k);
    }

    /// Bild und Lage eines Rings; `spot` gibt Ringen an festen Orten einen eigenen Takt.
    fn ring_at(&self, x: f64, r: f64, spot: f64) -> (i64, Place) {
        let i = self.art.clip(RING, IDLE).map_or(0, |c| c.at(self.clock + spot * 0.31));
        let at = Place::new(self.b.v.x(x), WALK + 3.0);
        (i, at.sized(r as f32 * UNIT / RING_R))
    }

    /// Warnringe: glühen auf, je näher der Schlag rückt, und färben alle, die darin stehen.
    pub fn warn(&mut self, w: &World) {
        for e in &w.enemies {
            let Some(z) = &e.warn else { continue };
            // Das x der Zone steht zwischen zwei Takten still, das des Bosses nicht
            let (u, b) = (urgency(z.r#in) as f32, breath(self.clock, 0.0));
            if !self.cracks(e) {
                let (i, at) = self.ring_at(e.x, z.r, 0.0);
                self.cover(RING, i, at, COAL, 0.45 + 0.4 * u);
                self.shine(RING, i, at, EMBER, (0.5 + 0.9 * u) * b);
            }
            let ground = self.at(e.x, 0.0);
            self.halo(ground, z.r as f32 * 0.8, EMBER, (0.08 + 0.16 * u) * b);
            self.lamp(
                self.at(e.x, 0.3),
                (z.r as f32 * UNIT * 1.2).max(90.0),
                EMBER,
                (0.12 + 0.3 * u) * b,
            );
        }
    }

    /// Gewirkter Skill: Schein am Wirkort, bei Flächenzaubern ein Ring am Boden, dazu Lichtfunken auf den alten Bahnen.
    pub fn skill(&mut self, e: &Effect, p: f32) {
        let (tint, fade) = (soft(e.look.color), 1.0 - p);
        let (up, r) = (e.y as f32 / UNIT_PX as f32, e.look.radius / UNIT_PX);
        let wide = r > 2.0;
        self.halo(
            self.at(e.x, up),
            (r as f32).min(2.4) * (1.1 + 0.5 * p),
            tint,
            0.5 * fade,
        );
        if wide {
            self.ring(e.x, r * f64::from(0.85 + 0.15 * p), tint, 0.7 * fade);
        }
        self.lamp(self.at(e.x, up), 170.0, tint, 0.24 * fade);
        let mut luck = luck_of(e);
        for j in 1..=e.look.particles {
            let q = piece_at(e.look, j, f64::from(p));
            // Lockert die gleichmäßigen Bahnen des Papierschnitts auf
            let (far, side, high) = (
                luck.between(0.55, 1.35),
                luck.between(-0.25, 0.25),
                luck.between(-0.3, 0.3),
            );
            let x = e.x + q.dx / UNIT_PX * f64::from(far) + f64::from(side);
            let at = self.at(x, up - (q.dy / UNIT_PX) as f32 * far + high);
            let i = (self.clock * 12.0) as i64 + j;
            self.shine(SPARK, i, at.sized(1.5 * far * (1.0 - 0.5 * p)), tint, 0.9 * fade);
        }
    }

    /// Markierungen des Bodens (`ground`) oder der Figuren; `calm` = Option „Blitze aus“.
    pub fn marks(&mut self, (list, w): (&[Mark], &World), ground: bool, calm: bool) {
        for m in list {
            let low = m.kind == StatusKind::Aura || m.kind == StatusKind::Storm;
            if low == ground {
                self.mark(&Mark { x: m.at(w), ..*m }, calm);
            }
        }
    }

    fn mark(&mut self, m: &Mark, calm: bool) {
        let (tint, r) = (soft(m.color), m.radius / UNIT_PX);
        let at = self.at(m.x, m.y as f32 / UNIT_PX as f32);
        // An einer Figur hinge der Takt sonst an ihrem Weg und liefe im Galopp davon
        let spot = if m.on == Carrier::Place { m.x } else { 0.0 };
        match m.kind {
            StatusKind::Aura => {
                let (i, at) = self.ring_at(m.x, r, spot);
                self.shine(RING, i, at, tint, 0.34 * breath(self.clock * 0.3, spot));
            }
            StatusKind::Storm => self.storm(m, at, tint, calm),
            StatusKind::Shield => {
                // Halbmesser 0: Der gemalte Zauber zeigt den Schild selbst
                if r > 0.0 {
                    self.halo(at, r as f32 * 1.35, tint, 0.3 * breath(self.clock * 0.5, spot));
                }
                self.bar(m);
            }
            StatusKind::Stamina => self.bar(m),
            StatusKind::LastStand => {
                let pulse = 0.5 + 0.5 * (self.clock / LAST_STAND_PULSE * TAU).sin() as f32;
                self.halo(at, r as f32 * 1.4, tint, 0.24 + 0.16 * pulse);
            }
            StatusKind::Slow => self.snowflake(at, m.radius as f32 * PX),
            StatusKind::Stun => self.stars(at, m.radius as f32 * PX),
            StatusKind::Taunt if self.clock < m.from => {} // die Welle ist noch unterwegs
            StatusKind::Taunt if self.crown(at, self.clock - m.from, breath(self.clock * 0.5, spot)) => {}
            StatusKind::Taunt => {
                let long = m.radius as f32 * PX;
                self.streak((at.x, at.y - long), (at.x, at.y - long * 0.2), 7.0, tint, 1.0);
                self.shine(SPARK, 0, Place::new(at.x, at.y + 4.0).sized(0.8), tint, 0.9);
            }
        }
    }

    /// Krone des Spotts, `t` Sekunden nachdem der Ruf den Gegner erreicht hat: Sie glimmt auf und ruht, solange der Bann hält.
    /// `false`, wenn ihr Blatt fehlt.
    fn crown(&mut self, at: Place, t: f64, breath: f32) -> bool {
        let Some((c, tex)) = self.art.clip(CROWN.0, CROWN.1).and_then(|c| Some((c, c.glow?))) else {
            return false;
        };
        let (at, i) = (
            at.sized(0.8),
            if t.is_finite() {
                c.at(t).min(CROWN_REST)
            } else {
                CROWN_REST
            },
        );
        self.b.stamp(
            c,
            i,
            at,
            &Paint {
                alpha: 0.8,
                ..Paint::new(Art::Color)
            },
        );
        self.b.stamp(&Clip { tex, ..*c }, i, at, &light([1.0; 3], 0.5 * breath));
        true
    }

    /// Eiskristall über einem verlangsamten Gegner: drei feine Lichtstriche.
    fn snowflake(&mut self, at: Place, r: f32) {
        for i in 0..3u8 {
            let (sin, cos) = (f32::from(i) * std::f32::consts::FRAC_PI_3 + 0.5).sin_cos();
            let (dx, dy) = (cos * r * 1.2, sin * r * 1.2);
            self.streak((at.x - dx, at.y - dy), (at.x + dx, at.y + dy), 4.5, FROST, 0.7);
        }
    }

    /// Benommen: drei Funken kreisen über dem Kopf.
    fn stars(&mut self, at: Place, r: f32) {
        for i in 0..3u8 {
            let a = ((self.clock / STUN_SPIN + f64::from(i) / 3.0) * TAU) as f32;
            let p = Place::new(at.x + a.cos() * r, at.y + a.sin() * r * 0.35);
            let near = 0.8 + 0.2 * a.sin();
            self.shine(SPARK, (self.clock * 12.0) as i64, p.sized(1.15 * near), GOLD, near);
        }
    }

    /// Gewitter ohne eigenes Blatt: leuchtender Boden, darüber springende Blitze; bei „Blitze aus“ nur der Boden.
    fn storm(&mut self, m: &Mark, at: Place, tint: Rgb, calm: bool) {
        self.ring(m.x, m.radius / UNIT_PX, FROST, 0.4);
        if calm {
            return;
        }
        let (step, r) = ((self.clock / STORM_STEP).floor() as i64, m.radius as f32 * PX);
        let long = STORM_BOLT_PX as f32 * PX * 1.6;
        for i in 0..STORM_BOLTS {
            let x = at.x + (((step * 7 + i * 13) % 17) as f32 / 8.0 - 1.0) * r * 0.8;
            // Zickzack aus vier Strichen; sie überlappen, weil jeder zu den Enden hin verblasst
            let turn = if (step + i) % 2 == 0 { 1.0 } else { -1.0 };
            let line = [4.0, -5.0, 6.0, -4.0, 0.0].map(|d| d * turn);
            for (n, pair) in line.windows(2).enumerate() {
                let (a, b) = (n as f32 * 0.25, (n as f32 + 1.0) * 0.25);
                let (over, slant) = (0.09, (pair[1] - pair[0]) * 0.36);
                let from = (x + pair[0] - slant, at.y - long * (1.0 - a + over));
                let to = (x + pair[1] + slant, at.y - long * (1.0 - b - over));
                self.streak(from, to, 5.5, FROST, 0.9);
            }
            self.halo(Place::new(x, at.y), 0.6, tint, 0.4);
        }
    }
}
