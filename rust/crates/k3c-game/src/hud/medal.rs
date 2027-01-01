//! Abklingzeiten der Anzeige als runde Medaillons: Jeder benutzte Skill bekommt eins, der Zeiger läuft mit der
//! Restzeit, bei „bereit“ blitzt es auf. Sind alle wieder bereit, blendet die Reihe aus. Nur Rechnung, gezeichnet wird in
//! `drawsign.rs`.

use k3c_sim::skills::SLOTS;

use super::fade::Fade;
use super::skillmenu::SlotView;
use super::state::put;

/// So lange stehen die Medaillons noch, wenn der letzte Skill bereit ist.
pub const READY_SECONDS: f64 = 1.2;
/// Dauer des Aufblitzens.
const FLASH: f64 = 0.7;

/// Medaillon eines Skill-Platzes; `total` 0 = nicht zu sehen.
#[derive(Debug, Default)]
pub struct Medal {
    pub skill: String,
    total: f64,
    left: f64,
    since: f64,
}

impl Medal {
    fn step(&mut self, s: &SlotView, dt: f64) -> bool {
        let left = if s.skill.is_empty() { 0.0 } else { s.cooldown };
        if left > 0.0 {
            if left > self.left {
                self.total = left; // neu benutzt: Von hier läuft der Zeiger
            }
            put(&mut self.skill, &s.skill);
            self.since = 0.0;
        } else {
            self.since += dt;
        }
        self.left = left;
        left > 0.0
    }

    pub fn used(&self) -> bool {
        self.total > 0.0
    }

    /// Anteil der Restzeit 1..0; `lag` ist die Zeit seit dem letzten Takt (höchstens 0).
    pub fn share(&self, lag: f64) -> f64 {
        if self.left <= 0.0 || self.total <= 0.0 {
            return 0.0;
        }
        ((self.left - lag) / self.total).clamp(0.0, 1.0)
    }

    /// Aufblitzen bei „bereit“: 1 am Anfang, dann abklingend.
    pub fn flash(&self) -> f64 {
        if self.left > 0.0 || !self.used() {
            return 0.0;
        }
        (1.0 - self.since / FLASH).max(0.0)
    }
}

/// Medals sind die Plätze eines Spielers.
#[derive(Debug, Default)]
pub struct Medals {
    pub list: [Medal; SLOTS],
    hold: f64,
    pub fade: Fade,
}

impl Medals {
    pub fn step(&mut self, slots: &[SlotView; SLOTS], dt: f64) {
        let mut busy = false;
        for (m, s) in self.list.iter_mut().zip(slots) {
            busy |= m.step(s, dt);
        }
        self.hold = if busy { READY_SECONDS } else { (self.hold - dt).max(0.0) };
        self.fade.step(self.hold > 0.0, dt);
        if self.fade.gone() && !busy {
            for m in &mut self.list {
                m.total = 0.0;
            }
        }
    }

    pub fn count(&self) -> usize {
        self.list.iter().filter(|m| m.used()).count()
    }
}

#[cfg(test)]
#[path = "medal_tests.rs"]
mod medal_tests;
