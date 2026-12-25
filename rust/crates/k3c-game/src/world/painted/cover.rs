//! Verschattung und Licht im Grund einer Zelle: aus den Bäumen (Wald), aus den Stellen im Licht (Höhle) oder überall gleich.
//! Der Shader liest beides an festen Stellen der Welt, die Streuung fragt es je Platz.

use k3c_data::painted::{Light, Shade, ShadeFrom};
use k3c_platform::FIELD;

use super::heaven::{Seat, hang, nearest_x};
use super::woods::Woods;
use crate::art::brush::{UNIT, View, smooth};

/// Woher die Verschattung kommt.
pub struct Cover<'a> {
    pub woods: &'a Woods,
    pub shade: &'a Shade,
    pub light: &'a Light,
    pub seat: Seat,
}

/// Felder für den Shader; `x` = Stelle der ersten im Bild.
pub struct Fields {
    pub x: f32,
    pub dense: [f32; FIELD],
    pub light: [f32; FIELD],
    pub veil: [f32; FIELD],
}

impl Cover<'_> {
    /// Abstand vom nächsten Auftreffpunkt des Lichts: 0 = mitten darin, 1 = ganz draußen.
    fn away(&self, u: f64) -> f32 {
        let (s, x) = (self.shade, self.seat.v.x(u));
        let dx = s.dx * hang(self.light, &self.seat).1;
        let hit = nearest_x(self.light, &self.seat, x - dx) + dx;
        smooth(s.radius.0, s.radius.1, (x - hit).abs())
    }

    /// Verschattung 0 … 1 am Welt-x `u` in Units.
    pub fn at(&self, u: f64) -> f32 {
        match self.shade.from {
            ShadeFrom::Trees => self.woods.at(u),
            ShadeFrom::Openings => self.shade.base * self.away(u),
            ShadeFrom::Even => self.shade.base,
        }
    }

    /// Licht im Grund 0 … 1 am Welt-x `u` in Units.
    pub fn light(&self, u: f64) -> f32 {
        let g = self.shade.glow;
        match self.shade.from {
            ShadeFrom::Trees => self.woods.light(u),
            ShadeFrom::Openings => g.0 + (g.1 - g.0) * self.away(u),
            ShadeFrom::Even => g.1,
        }
    }

    /// Schleier 0 … 1 am Welt-x `u`: läuft am Waldrand weich aus. Unter Tage gibt es keinen Rand.
    fn veil(&self, u: f64) -> f32 {
        match self.shade.from {
            ShadeFrom::Trees => self.woods.veil(u),
            ShadeFrom::Openings | ShadeFrom::Even => 1.0,
        }
    }

    /// Alle Felder für den Ausschnitt `v`; die Stellen stehen fest in der Welt, sonst flimmert der Rand bei jeder Fahrt.
    #[allow(clippy::cast_precision_loss)]
    pub fn fields(&self, v: &View) -> Fields {
        let step = f64::from((v.right - v.left) / (FIELD - 2) as f32 / UNIT);
        let first = (v.units(v.left) / step).floor() * step;
        let at = |i: usize| first + step * i as f64;
        Fields {
            x: v.x(first),
            dense: std::array::from_fn(|i| self.at(at(i))),
            light: std::array::from_fn(|i| self.light(at(i))),
            veil: std::array::from_fn(|i| self.veil(at(i))),
        }
    }
}

#[cfg(test)]
#[path = "cover_tests.rs"]
mod cover_tests;
