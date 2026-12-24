//! Klänge, die auf den Einschlag eines Zaubers warten. Die Simulation rechnet einen Zauber sofort, sein Klang trifft erst nach
//! `spell_time(…).hit` wie das Bild (`fx::spells`): Bis dahin schweigen Treffer und Tode, die er im selben Bild verursacht hat.
//! Ein Gewitter trifft in jedem Takt: Seine Treffer klingen ab dem Einschlag einzeln statt als Rattern.
//! Der Zauberklang trifft in jeder Welt zu dieser Zeit, darum gilt das auch im Papierschnitt. Gezählt wird in eigenen Takten,
//! die in der Pause stehen wie das Bild (`art::spelltime::ShowClock`).

use std::borrow::Cow;

use super::events::number;
use super::mix::Request;
use super::music::TPS;
use crate::art::spelltime::{is_storm, spell_reach, spell_time};
use crate::view::frame::{Event, Frame};

/// Ereignisse runden ihren Ort auf eine Nachkommastelle.
const ROUNDING: f64 = 0.1;

/// Ein Zauber dieses Bilds: Ort, Reichweite und Sekunden bis zum Einschlag.
#[derive(Clone, Copy, Debug)]
struct Lag {
    stage: i64,
    x: f64,
    reach: f64,
    wait: f64,
}

impl Lag {
    fn holds(&self, stage: i64, x: f64) -> bool {
        self.stage == stage && (self.x - x).abs() <= self.reach + ROUNDING
    }
}

/// Takte zwischen zwei hörbaren Treffern eines Gewitters.
const STORM_GAP: u64 = 12;

/// Ein Gewitter, solange die Welt seiner Stufe es führt.
#[derive(Clone, Copy, Debug)]
struct Storm {
    area: Lag,
    /// Takt des letzten hörbaren Treffers; bis zum Einschlag dessen Takt
    last: u64,
    /// Es steht nicht mehr in der Welt; die Treffer seines letzten Takts gehören noch dazu
    over: bool,
}

#[derive(Clone, Debug)]
struct Waiting {
    /// Takt, in dem der Klang fällig ist
    at: u64,
    request: Request,
}

/// Die Zauber des Bilds und die wartenden Klänge.
#[derive(Clone, Debug, Default)]
pub struct Delay {
    /// Takte seit dem Start ohne die Pausen
    now: u64,
    /// Takt der Simulation im letzten Bild; im Halt rechnet jeder Einzelschritt einen weiter
    sim: u64,
    lags: Vec<Lag>,
    storms: Vec<Storm>,
    queue: Vec<Waiting>,
    /// bis zu diesem Takt fällt noch jemand
    falls_until: u64,
}

/// Ob die Welt der Stufe an der Stelle von `area` noch ein Gewitter führt.
fn rages(f: &Frame, area: &Lag) -> bool {
    let world = f.stage(area.stage).and_then(|s| s.world.as_deref());
    world.is_some_and(|w| w.storms.iter().any(|s| (s.x - area.x).abs() <= ROUNDING))
}

/// Takte in `seconds` Sekunden.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_precision_loss,
    clippy::cast_sign_loss
)]
fn ticks_in(seconds: f64) -> u64 {
    (seconds * TPS as f64).round() as u64
}

impl Delay {
    /// Vor den Ereignissen eines Bilds: Zählt den Takt weiter, wenn das Spiel nicht steht, und merkt sich seine Zauber.
    pub fn prepare(&mut self, f: &Frame) {
        let same = std::mem::replace(&mut self.sim, f.tick) == f.tick;
        if !(f.paused && same) {
            self.now += 1;
        }
        self.lags.clear();
        self.storms.retain(|s| !s.over);
        for s in &mut self.storms {
            s.over = !rages(f, &s.area);
        }
        for e in f.events.iter().filter(|e| e.type_() == super::events::SKILL_CAST_EVENT) {
            let skill = e.data.get("skill").and_then(|v| v.as_str()).unwrap_or("");
            let field = |name: &str| number(e.data.get(name)).unwrap_or(0.0);
            let lag = Lag {
                stage: e.stage,
                x: field("x"),
                reach: spell_reach(skill, field("radius")),
                wait: spell_time(skill).hit,
            };
            if lag.reach <= 0.0 || lag.wait <= 0.0 {
                continue; // trifft niemanden oder sofort
            }
            self.lags.push(lag);
            if is_storm(skill) {
                self.storms.push(Storm {
                    area: lag,
                    last: self.now + ticks_in(lag.wait),
                    over: !rages(f, &lag),
                });
            }
        }
    }

    /// Merkt sich nach `prepare`, wann die Toten dieses Bilds zu hören sind.
    pub fn deaths(&mut self, f: &Frame) {
        for e in f.events.iter().filter(|e| matches!(e.type_(), "kill" | "bossDefeated")) {
            let wait = self.wait(e).unwrap_or(0);
            self.falls_until = self.falls_until.max(self.now + wait);
        }
    }

    /// Ob noch ein Tod auf seinen Einschlag wartet.
    pub fn falling(&self) -> bool {
        self.now < self.falls_until
    }

    /// Takte, die der Klang des Ereignisses wartet: nur Treffer an Gegnern, ihr Tod und der Fall des Bosses.
    /// `None` = bleibt still, das Gewitter ist gerade erst zu hören.
    pub fn wait(&mut self, e: &Event) -> Option<u64> {
        let foe = match e.type_() {
            "kill" | "bossDefeated" => true,
            "hit" => e.data.get("target").and_then(|v| v.as_str()) == Some("enemy"),
            _ => false,
        };
        let Some(x) = number(e.data.get("x")).filter(|_| foe) else {
            return Some(0);
        };
        let near = self.lags.iter().filter(|l| l.holds(e.stage, x));
        let wait = near.map(|l| ticks_in(l.wait)).max().unwrap_or(0);
        let storm = self.storms.iter_mut().find(|s| s.area.holds(e.stage, x));
        let Some(s) = storm.filter(|_| wait == 0) else {
            return Some(wait);
        };
        if e.type_() != "hit" {
            return Some(s.last.saturating_sub(self.now)); // ein Tod vor dem Einschlag wartet auf ihn
        }
        if self.now < s.last + STORM_GAP {
            return None;
        }
        s.last = self.now;
        Some(0)
    }

    /// Stellt einen Klang um `wait` Takte zurück.
    pub fn push(&mut self, wait: u64, slot: Cow<'static, str>, gain: f64) {
        self.queue.push(Waiting {
            at: self.now + wait,
            request: Request { slot, gain },
        });
    }

    /// Nimmt einen Klang heraus, der fällig ist.
    pub fn due(&mut self) -> Option<Request> {
        let i = self.queue.iter().position(|w| w.at <= self.now)?;
        Some(self.queue.remove(i).request)
    }

    /// Vergisst alles Wartende (das Spiel ist zu Ende).
    pub fn clear(&mut self) {
        self.lags.clear();
        self.queue.clear();
        self.storms.clear();
        self.falls_until = 0;
    }
}

#[cfg(test)]
#[path = "delay_tests.rs"]
mod delay_tests;
