//! Der Münzbeutel des knappen Modus: Beutel, der mit jeder Münze federt, fliegende Münzen (`coins.rs`), die Zahl in Gold
//! und ab und zu ein Glanz auf dem Leder.

use std::f64::consts::{PI, TAU};

use super::Hud;
use super::coins::FLIGHT;
use super::drawlean::{Pen, stamp};
use super::drawstock::Icons;
use super::layout::Rect;
use super::leanart::{Lay, lay};
use super::leanplace::{PURSE_GAP, PURSE_PX};
use super::paint::TextSlot;
use crate::art::gilt::{GILT, Tones};

/// Höhe des vollen Beutels und Halbmesser der Münze im Blatt.
const BAG_UNITS: f64 = 60.0;
const COIN_UNITS: f64 = 14.0;
/// Halbmesser einer fliegenden Münze in Pixeln bei 1080 Zeilen.
const COIN_PX: f64 = 12.0;
/// Weiter als so kommt keine Münze her: Der Flug bleibt klein und lenkt nicht vom Bild ab.
const FAR: f64 = 300.0;
/// Alle so viele Sekunden glänzt der Beutel einmal auf.
const GLINT_EVERY: f64 = 6.5;
const GLINT: f64 = 0.7;
const GOLD: u32 = 0xffc85a;

/// Hellt einen Verlauf um den Anteil `t` zu Weiß auf.
fn lift(tones: Tones, t: f64) -> Tones {
    let up = |v: u32| (f64::from(v) + (255.0 - f64::from(v)) * t.clamp(0.0, 1.0)) as u32;
    tones.map(|c| up(c >> 16 & 0xff) << 16 | up(c >> 8 & 0xff) << 8 | up(c & 0xff))
}

/// Weg von der Öffnung `m` zum König, höchstens `FAR` Pixel lang (bei 1080 Zeilen).
fn origin(king: Option<(f64, f64)>, m: (f64, f64), k: f64) -> (f64, f64) {
    let (x, y) = king.map_or((240.0, 170.0), |(x, y)| ((x - m.0) / k, (y - m.1) / k));
    let q = (FAR / x.hypot(y).max(1.0)).min(1.0);
    (x * q, y * q)
}

/// Bild der Drehung: Die Münze zeigt länger ihr Gesicht als ihre Kante, sonst ist sie im Flug oft nur ein Strich.
fn face(turn: f64) -> i64 {
    let t = turn.rem_euclid(1.0);
    ((t - 0.1 * (TAU * t).sin()) * 12.0) as i64
}

impl Hud {
    pub(super) fn lean_purse(&mut self, pen: &mut Pen, icons: &Icons, r: Rect) {
        let (k, coins, art) = (pen.k, &pen.lean.coins, self.lean_art);
        let (glow, side, unit) = (coins.glow(), r.h, r.h / BAG_UNITS);
        let (x, y) = (r.x + side / 2.0, r.y + side);
        let bend = coins.spring.at(pen.lean.share(pen.lag)).clamp(-0.2, 0.2);
        self.paint
            .glow(pen.dst, (x, y - 0.55 * side), 0.95 * side, GOLD, 0.55 * glow);
        if let Some(c) = &art.purse {
            let at = Lay {
                stretch: (1.0 - 0.7 * bend, 1.0 + bend),
                ..Lay::at(x, y, unit, 1.0)
            };
            lay(pen.dst, c, 0, at);
        } else if let Some(ic) = &icons.purse {
            stamp(pen.dst, ic, r.x, r.y, side, 1.0);
        }
        let mouth = (x, y + art.mouth * unit * (1.0 + bend));
        self.lean_glint(pen, (x, y), unit);
        self.lean_coins(pen, mouth);
        let (s, px) = (coins.text.as_str(), PURSE_PX * side);
        let (_, h) = self
            .paint
            .measure_text(pen.title.as_deref(), pen.p, TextSlot::GOLD, s, px);
        let at = (r.x + side + PURSE_GAP * k, y - 0.5 * side - h / 2.0);
        let mid = (at.0 + 0.4 * px, at.1 + h / 2.0);
        self.paint.glow(pen.dst, mid, 1.2 * px, GOLD, 0.4 * glow);
        pen.metal(lift(GILT, 0.6 * glow), s, at, px, 1.0);
    }

    /// Münzen im Flug, beim Aufsetzen mit einem Funken.
    fn lean_coins(&self, pen: &mut Pen, mouth: (f64, f64)) {
        let Some(c) = &self.lean_art.coin else { return };
        let (k, from) = (pen.k, origin(pen.king, mouth, pen.k));
        for p in pen.lean.coins.flying() {
            let age = p.age + pen.lag;
            let Some(q) = p.pose(age, from) else { continue };
            let at = Lay::at(
                mouth.0 + q.x * k,
                mouth.1 + q.y * k,
                COIN_PX * k * q.size / COIN_UNITS,
                q.alpha,
            );
            lay(pen.dst, c, face(q.turn), at);
            let t = (age - FLIGHT) / 0.3;
            if let Some(s) = self
                .lean_art
                .spark
                .as_ref()
                .filter(|_| !p.out && (0.0..1.0).contains(&t))
            {
                let at = Lay {
                    turn: t,
                    ..Lay::at(at.x, at.y, k * (0.35 + 0.5 * t), 1.0 - t)
                };
                lay(pen.dst, s, 0, at);
            }
        }
    }

    /// Ab und zu ein Stern auf der Krone des Beutels; jeder Spieler zu seiner Zeit.
    fn lean_glint(&self, pen: &mut Pen, (x, y): (f64, f64), unit: f64) {
        let t = (pen.now + 2.3 * pen.p as f64).rem_euclid(GLINT_EVERY) / GLINT;
        let Some(s) = self.lean_art.spark.as_ref().filter(|_| t < 1.0) else {
            return;
        };
        let a = (PI * t).sin();
        let at = Lay {
            turn: 0.8 * t,
            ..Lay::at(x - 6.5 * unit, y - 20.0 * unit, pen.k * (0.2 + 0.35 * a), 0.9 * a)
        };
        lay(pen.dst, s, 0, at);
    }
}

#[cfg(test)]
#[path = "drawpurse_tests.rs"]
mod drawpurse_tests;
