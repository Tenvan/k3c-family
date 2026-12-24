//! Gefallene Gegner der gemalten Welt: Die Simulation entfernt sie sofort, im Bild gehen sie zu Boden und vergehen. Trifft sie
//! ein Zauber, stehen sie noch, bis er im Bild einschlägt (`art::spelltime`). Ihr Blitz zählt zum Kontingent der Stufe
//! (`art::flashes`), das sie mit Zaubern und Treffern teilen.

use super::Actors;
use super::anim::{ANIM_DEATH, ANIM_IDLE, Pose};
use super::call::Caller;
use super::figures::{Class, Figure, Key};
use super::gestures::number;
use crate::art::spelltime::{Blasts, Seen};
use crate::view::frame::{Event, Frame};

/// So weit darf der Ort des Todes von der letzten Lage der Figur weg sein (Units).
const NEAR: f64 = 1.0;
/// Ein Gefallener vergeht in dieser Zeit (Sekunden), mehr als `MANY` liegen nie da.
const FADE: f64 = 0.7;
const MANY: usize = 24;
/// Glut des Sturzes, wenn er nicht aufblitzen darf.
const DIM: f32 = 0.25;

/// Ein gefallener Gegner, bis sein Sturz zu Ende und er vergangen ist.
pub struct Fallen {
    pub stage: i64,
    pub x: f64,
    pub fg: Figure,
    /// Zeit, zu der er fällt, und Dauer des Sturzes
    pub from: f64,
    pub dur: f64,
    /// Stärke der Glut (0 … 1), steht mit Beginn des Sturzes fest
    pub glow: f32,
}

/// Was sich eine Stufe für ihre Gefallenen merkt: die gezeigte Welt und Zauber, die noch nicht eingeschlagen sind.
#[derive(Clone, Debug)]
pub struct Ground {
    pub stage: i64,
    seen: Seen,
    blasts: Blasts,
}

/// Meldet das Ereignis den Tod eines Gegners? Bosse melden `bossDefeated` statt `kill`.
fn falls(e: &Event) -> bool {
    matches!(e.type_(), "kill" | "bossDefeated")
}

impl Actors {
    /// Vergisst Gefallene, deren Welt es nicht mehr gibt: geladen, neu begonnen, Startfilm oder Menü.
    fn clear_strangers(&mut self, f: &Frame) {
        let stages = || f.stages.iter().filter_map(|s| Some((s.index, s.world.as_deref()?)));
        self.grounds.retain(|g| stages().any(|(i, _)| i == g.stage));
        for (i, w) in stages() {
            let Some(g) = self.grounds.iter_mut().find(|g| g.stage == i) else {
                self.fallen.retain(|d| d.stage != i);
                self.grounds.push(Ground {
                    stage: i,
                    seen: Seen::of(w, f),
                    blasts: Blasts::default(),
                });
                continue;
            };
            if g.seen.changed(w, f) {
                self.fallen.retain(|d| d.stage != i);
                g.blasts.clear();
            }
        }
        let grounds = &self.grounds;
        self.fallen.retain(|d| grounds.iter().any(|g| g.stage == d.stage));
    }

    /// Lässt gemalte Gegner, die in diesem Takt gefallen sind, zu Boden gehen und räumt vergangene weg. Läuft nach dem
    /// Abgleich, solange die Figuren des letzten Takts noch da sind.
    pub(super) fn bury(&mut self, f: &Frame) {
        self.clear_strangers(f);
        let (now, show) = (self.now, self.time.now());
        for g in &mut self.grounds {
            g.blasts.note(f.events_of(g.stage).map(|e| &e.data), show);
        }
        for e in f.events.iter().filter(|e| falls(e)) {
            let Some(x) = number(e, "x") else {
                continue;
            };
            let gone = |k: &Key, fg: &Figure| {
                k.class == Class::Enemy && k.stage == e.stage && fg.generation != self.generation && fg.painted
            };
            let near = self
                .figs
                .iter()
                .filter(|(k, fg)| gone(k, fg) && (fg.x - x).abs() < NEAR)
                .min_by(|a, b| (a.1.x - x).abs().total_cmp(&(b.1.x - x).abs()))
                .map(|(k, _)| *k);
            if let Some(mut fg) = near.and_then(|k| self.figs.remove(&k))
                && let Some(dur) = self.painted_seconds(&fg.look.asset, ANIM_DEATH)
                && self.fallen.len() < MANY
            {
                let ground = self.grounds.iter().find(|g| g.stage == e.stage);
                let wait = ground.map_or(0.0, |g| g.blasts.wait(x, 0.0, show));
                if wait > 0.0 && fg.pose.anim != ANIM_IDLE {
                    fg.pose = Pose {
                        anim: ANIM_IDLE.to_string(),
                        start: now,
                        ..Pose::default()
                    };
                }
                let (stage, x, from) = (e.stage, fg.stand(fg.x), now + wait);
                (fg.caller, fg.entry) = (Caller::default(), None);
                #[rustfmt::skip]
                self.fallen.push(Fallen { stage, x, fg, from, dur, glow: 1.0 });
            }
        }
        let (calm, flashes) = (f.settings.flashes_off, &self.flashes);
        self.fallen.retain_mut(|d| {
            if now >= d.from && d.fg.pose.anim != ANIM_DEATH {
                d.glow = if calm || !flashes.join(d.stage, show) { DIM } else { 1.0 };
                d.fg.pose = Pose {
                    anim: ANIM_DEATH.to_string(),
                    start: d.from,
                    dur: d.dur,
                    hold: true,
                    ..Pose::default()
                };
            }
            let over = now - d.from - d.dur;
            d.fg.alpha = d.fg.alpha.min((1.0 - over / FADE).clamp(0.0, 1.0));
            over < FADE
        });
    }
}

#[cfg(test)]
#[path = "fallen_tests.rs"]
mod fallen_tests;
