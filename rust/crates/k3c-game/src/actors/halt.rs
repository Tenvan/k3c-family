//! Anhalten und Überblenden der gemalten Leute (B-1420): Wer hält, geht seinen Schritt nach vorn zu Ende, nie zurück. Aus dem
//! Laufen und dem schnellen Gehen fällt er dafür ins Gehen, dessen Schritte kurz genug sind. Der Rest zwischen dem letzten Bild
//! des Gangs und dem Stand wird kurz überblendet, ebenso das Losgehen.

use super::Actors;
use super::figures::Figure;
use super::footing::Gait;
use super::walk::{STROLL, gait_of};
use crate::art::Clip;

/// Auslaufen: längste Dauer in Sekunden und größter Abstand vom Welt-x, den es hinterlässt (Units).
const RUN_OUT: f64 = 0.4;
pub(super) const ASIDE: f64 = 0.3;
/// So lange liegt das alte Bild noch über dem neuen (Sekunden).
const BLEND: f64 = 0.12;

/// Auslaufen bis zum nächsten Bild, in dem die Figur stehen bleiben kann.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Halt {
    start: f64,
    secs: f64,
    /// Anteil des Umlaufs und Weg in der Welt bis zum Stand
    pub turns: f64,
    pub way: f64,
    /// Erreichter Anteil im gerade gezeichneten Bild
    pub done: f64,
}

impl Halt {
    /// Erreichter Anteil zur Zeit `now`: beginnt im Tempo des Gangs und bremst gleichmäßig.
    fn part(&self, now: f64) -> f64 {
        let rest = 1.0 - ((now - self.start) / self.secs).clamp(0.0, 1.0);
        1.0 - rest * rest
    }
}

/// Letztes Bild der alten Bewegung, das über der neuen verblasst.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Fade {
    pub anim: &'static str,
    pub frame: i64,
    pub slip: f64,
    /// Ort des Körpers in der Welt
    pub at: f64,
    start: f64,
    /// Deckkraft im gerade gezeichneten Bild
    pub rest: f64,
}

impl Gait<'_> {
    /// Anteil des Umlaufs bis zum Halt: bis die Füße beieinander sind, sonst bis beide am Boden stehen. Ist die Figur dort schon
    /// oder läge sie danach zu weit neben ihrem Welt-x, bleibt es bei 0. `lead` zählt in Blickrichtung.
    #[allow(clippy::cast_precision_loss)]
    fn rest(&self, phase: f64, lead: f64) -> f64 {
        let half = 0.5 / self.clip.frames as f64;
        let way = |p: f64| {
            let d = (p - phase).rem_euclid(0.5);
            if d > 0.5 - half { 0.0 } else { d }
        };
        let fits = |d: &f64| (lead + d * self.clip.stride).abs() <= ASIDE.max(lead.abs());
        let spots = [self.passing(), self.contact()];
        spots.into_iter().flatten().map(way).find(fits).unwrap_or(0.0)
    }
}

impl Figure {
    /// Beendet das Auslaufen dort, wo die Figur zur Zeit `now` steht.
    pub(super) fn halt_here(&mut self, now: f64) {
        if let Some(h) = self.walk.halt.take() {
            let part = h.part(now);
            self.walk.lead += h.way * part;
            self.phase = (self.phase + h.turns * part).rem_euclid(1.0);
        }
    }

    /// Das gerade stehende Bild der Bewegung `anim` zum Überblenden ab `start`.
    pub(super) fn keep(&self, anim: &'static str, c: &Clip, now: f64, start: f64) -> Fade {
        Fade {
            anim,
            frame: self.frame_of(c, now, self.x),
            slip: self.slip(c, self.x),
            at: self.place(self.x),
            start,
            rest: 1.0,
        }
    }
}

impl Actors {
    /// Ob die Figur, die gerade noch ging, in diesem Takt weiter ausläuft. Beginnt das Auslaufen, wenn nötig.
    pub(super) fn runs_out(&mut self, fg: &mut Figure) -> bool {
        let Some(from) = gait_of(&fg.pose.anim) else {
            return false;
        };
        let past = self.now - self.step; // Zwischenbilder liegen zwischen dem Takt davor und jetzt
        if fg.walk.halt.is_none() {
            if from != STROLL && self.has_clip(&fg.look.asset, STROLL) {
                self.change(fg, from, STROLL, false);
            }
            let side = if fg.left { -1.0 } else { 1.0 };
            let found = self.with_gait(fg, &fg.pose.anim, |g| {
                let turns = g.rest(fg.phase, side * fg.walk.lead);
                Some((turns, turns * g.clip.stride))
            });
            let Some((turns, way)) = found.filter(|f| f.0 > 0.0) else {
                return false;
            };
            fg.walk.halt = Some(Halt {
                start: past,
                secs: (2.0 * way / fg.walk.speed.max(f64::EPSILON)).min(RUN_OUT),
                turns,
                way: side * way,
                done: 0.0,
            });
        }
        fg.walk.halt.is_some_and(|h| h.part(past) < 1.0)
    }

    /// Das stehende Bild der Figur, wenn sie geht oder ruht.
    pub(super) fn still(&self, fg: &Figure) -> Option<Fade> {
        let idle = (fg.pose.anim == super::anim::ANIM_IDLE).then_some(super::anim::ANIM_IDLE);
        let anim = gait_of(&fg.pose.anim).or(idle)?;
        let l = self.lib.as_ref()?.borrow();
        let c = l.painted.as_deref()?.clip(&fg.look.asset, anim)?;
        let past = self.now - self.step;
        Some(fg.keep(anim, c, past, past))
    }

    /// Stellt Auslaufen und Überblenden auf die Zeit `clock` des Bilds; hängt nur von ihr ab, zwei Ansichten zeigen dasselbe.
    pub(super) fn run_out(&mut self, clock: f64) {
        let now = self.now + self.time.at(clock) - self.time.now();
        for w in self.figs.values_mut().map(|f| &mut f.walk) {
            if let Some(h) = &mut w.halt {
                h.done = h.part(now);
            }
            if let Some(f) = &mut w.fade {
                f.rest = 1.0 - ((now - f.start) / BLEND).clamp(0.0, 1.0);
            }
        }
    }
}

#[cfg(test)]
#[path = "halt_tests.rs"]
mod halt_tests;
