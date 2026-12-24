//! Ebenen in der knappen Anzeige (B-1353): Name und Zeichen beim Betreten, wo der Tag zählt, und die Augen, die unter Tage
//! den nächsten Angriff ankündigen. Dort löst nicht die Nacht die Wellen aus, sondern die steigende Aggression. Nur was
//! wann zu sehen ist; gezeichnet wird in `draweyes.rs` und `drawsign.rs`.

use std::f64::consts::TAU;

use super::fade::{Fade, Sign};
use super::texts::name_of;
use crate::view::frame::{Frame, Stage};
use k3c_sim::state::World;

/// Ab dieser Aggression in Prozent öffnet sich das erste Auge.
pub const EYES_FROM: f64 = 60.0;
/// Ab hier sind alle drei offen und glimmen im Takt.
pub const EYES_BEAT: f64 = 85.0;
/// Augen der Reihe nach: Mitte, links, rechts.
pub const EYES: usize = 3;
/// So weit steht das erste Auge gleich beim Erscheinen offen, als Anteil des ganzen Wegs.
const FIRST: f64 = 0.24;
/// So lange reißen sie auf, wenn die Welle kommt.
const BURST_SECONDS: f64 = 2.4;
/// Zeit für den ganzen Weg von zu bis offen und bis das Glimmen anschlägt.
const OPEN_SECONDS: f64 = 1.2;
const BEAT_SECONDS: f64 = 0.8;
/// Schläge je Sekunde bei `EYES_BEAT` und bei 100 %: immer unter 3 Hz.
const BEAT_HZ: (f64, f64) = (1.0, 1.9);

/// Ob in der Stufe die Aggression statt der Nacht die Wellen auslöst.
pub fn stirred(w: &World) -> bool {
    w.biome.cycle.r#type == "aggressionPool"
}

/// Ob Abend und Nacht hier zu sehen sind: im Wald und in der Höhle, in die Tageslicht fällt.
pub fn has_daylight(w: &World) -> bool {
    !stirred(w) || w.biome.id == "cave"
}

/// Name und Zeichen der Stufe; oben der Name der Insel, wenn sie einen hat.
pub fn title(lang: &str, f: &Frame, stage: &Stage, w: &World) -> (String, Sign) {
    let id = w.biome.id.as_str();
    let sign = match id {
        "forest" => Sign::Forest,
        "cave" => Sign::Cave,
        "mine" => Sign::Mine,
        "ironhold" => Sign::Iron,
        "crystal" => Sign::Crystal,
        _ => Sign::None,
    };
    let island = f
        .route
        .iter()
        .find(|r| stage.depth == 0 && r.id == f.campaign.island && !r.name.is_empty());
    let name = island.map_or_else(|| name_of(lang, "lean.level", id, &w.biome.name), |r| r.name.clone());
    (name, sign)
}

/// Eyes sind drei glimmende Augen am Rand: Sie öffnen sich mit der Aggression und reißen auf, wenn die Welle kommt.
#[derive(Clone, Copy, Debug, Default)]
pub struct Eyes {
    pub fade: Fade,
    /// Weg von zu (0) bis alle offen (1)
    open: f64,
    burst: f64,
    beat: f64,
    phase: f64,
    hz: f64,
}

impl Eyes {
    /// `level` = Aggression in Prozent (`None`: hier droht nichts), `wave` = die Welle beginnt, `calm` = Blitze sind aus.
    pub fn step(&mut self, level: Option<f64>, wave: bool, calm: bool, dt: f64) {
        self.burst = if wave {
            BURST_SECONDS
        } else {
            (self.burst - dt).max(0.0)
        };
        if self.fade.gone() {
            self.open = 0.0;
        }
        let level = level.unwrap_or(0.0);
        let goal = if self.burst > 0.0 {
            1.0
        } else if level >= EYES_FROM {
            FIRST + (1.0 - FIRST) * ((level - EYES_FROM) / (EYES_BEAT - EYES_FROM)).min(1.0)
        } else {
            self.open
        };
        let way = dt / OPEN_SECONDS;
        self.open += (goal - self.open).clamp(-way, way);
        self.fade.step(self.burst > 0.0 || level >= EYES_FROM, dt);
        let beats = !calm && self.burst <= 0.0 && level >= EYES_BEAT;
        self.beat = (self.beat + if beats { dt } else { -dt } / BEAT_SECONDS).clamp(0.0, 1.0);
        let hot = ((level - EYES_BEAT) / (100.0 - EYES_BEAT)).clamp(0.0, 1.0);
        self.hz = BEAT_HZ.0 + (BEAT_HZ.1 - BEAT_HZ.0) * hot;
        self.phase = (self.phase + self.hz * dt).fract();
    }

    /// Wie weit das Auge `i` offen steht, 0..1.
    pub fn lid(&self, i: usize) -> f64 {
        let t = (self.open * EYES as f64 - i as f64).clamp(0.0, 1.0);
        t * t * (3.0 - 2.0 * t)
    }

    /// Glut 0..1; `lag` = Abstand des Bildes zum letzten Takt.
    pub fn heat(&self, lag: f64) -> f64 {
        let wild = (self.burst / BURST_SECONDS).min(1.0);
        let wave = (TAU * (self.phase + self.hz * lag)).sin();
        (0.62 + 0.38 * wild + 0.3 * self.beat * wave).clamp(0.0, 1.0)
    }

    /// Wie weit sie über ihre Größe hinauswachsen, wenn die Welle kommt: hin und zurück ohne Sprung.
    pub fn swell(&self, lag: f64) -> f64 {
        let t = ((self.burst - lag) / BURST_SECONDS).clamp(0.0, 1.0);
        (std::f64::consts::PI * t).sin().max(0.0)
    }
}

#[cfg(test)]
#[path = "depth_tests.rs"]
mod depth_tests;
