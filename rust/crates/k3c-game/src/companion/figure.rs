//! Bewegung der gemalten Figur: Gangart nach Tempo, darüber Schlag, Schuss, Heilen, Bauen und Benommenheit.

use k3c_platform::{Art, Canvas, Cloth, Paint};
use k3c_sim::companion::Companion;

use super::SHEET;
use super::leap::aura;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::cloak::cloak;
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;
use crate::view::frame::Frame;

pub const IDLE: &str = "idle";
pub const STROLL: &str = "gang";
pub const TROT: &str = "eilig";
pub const RUN: &str = "lauf";
pub const STRIKE: &str = "schlag";
pub const SHOT: &str = "schuss";
pub const HEAL: &str = "heilen";
pub const BUILD: &str = "bauen";
pub const DAZED: &str = "benommen";

/// Ab diesen Tempi (Units je Sekunde) geht, läuft und rennt er; der Lauf hat 5,5, der Sprint 9,9.
const GAITS: [(f64, &str); 3] = [(7.7, RUN), (3.2, TROT), (0.25, STROLL)];
/// Einstieg in Schlag und Schuss: Schaden und Pfeil entstehen gleich, das Bild steigt darum kurz vorher ein.
const LEAD: [(&str, f64); 2] = [(STRIKE, 0.2), (SHOT, 0.42)];
/// Läuft er weiter, endet die Bewegung nach so vielen Sekunden: Sonst glitte er stehend über den Boden.
const ON_THE_RUN: f64 = 0.28;
/// Weiter springt er nur beim Wechsel: Das zählt nicht als Schritt.
const JUMP: f64 = 2.0;
/// So lange blendet er nach einem Sprung ein.
const APPEAR: f64 = 0.22;
/// Breite des Schattens in Units.
const SHADOW: f32 = 1.5;

/// Die Bewegung eines Begleiters über die Takte hinweg.
#[derive(Clone, Copy, Debug)]
pub struct Mime {
    id: i64,
    stage: i64,
    x: f64,
    pub anim: &'static str,
    since: f64,
    until: f64,
    /// Lage im Umlauf der Gangart bei `x`
    phase: f64,
    born: f64,
}

impl Default for Mime {
    fn default() -> Mime {
        Mime {
            id: 0,
            stage: 0,
            x: 0.0,
            anim: IDLE,
            since: 0.0,
            until: 0.0,
            phase: 0.0,
            born: f64::NEG_INFINITY,
        }
    }
}

fn gait(v: f64) -> &'static str {
    GAITS
        .iter()
        .find(|(from, _)| v.abs() >= *from)
        .map_or(IDLE, |(_, g)| *g)
}

fn is_gait(anim: &str) -> bool {
    anim == IDLE || GAITS.iter().any(|(_, g)| *g == anim)
}

/// Was das Ereignis für den Begleiter `c` bedeutet.
fn deed(c: &Companion, e: &crate::view::frame::Event) -> Option<&'static str> {
    let own = |key: &str, v: i64| e.data.get(key).and_then(serde_json::Value::as_i64) == Some(v);
    match e.type_() {
        "strike" if own("from", c.id) => Some(STRIKE),
        "arrow" if own("from", c.id) => Some(SHOT),
        "companionHeal" if own("companion", c.index) => Some(HEAL),
        _ => None,
    }
}

impl Mime {
    /// Ein Takt: wählt die Bewegung und schreibt den Schritt fort.
    pub fn listen(&mut self, art: Option<&Painted>, c: &Companion, (stage, f): (i64, &Frame)) {
        let now = f.clock;
        if (self.id, self.stage) != (c.id, stage) {
            *self = Mime {
                id: c.id,
                stage,
                x: c.x,
                since: now,
                born: now,
                ..Mime::default()
            };
        }
        let clip = |anim: &str| art.and_then(|a| a.clip(SHEET, anim));
        let way = (c.x - self.x).abs();
        if let Some(k) = clip(self.anim).filter(|k| k.stride > 0.0 && way < JUMP) {
            self.phase = (self.phase + way / k.stride).fract();
        }
        self.x = c.x;
        if let Some(d) = f.events_of(stage).filter_map(|e| deed(c, e)).last() {
            let lead = lead(d);
            let long = clip(d).map_or(0.5, |k| k.seconds() - lead);
            (self.anim, self.since, self.until) = (d, now - lead, now + long.max(0.1));
        }
        let next = self.want(c, now);
        if next != self.anim {
            if !(is_gait(next) && is_gait(self.anim)) {
                self.phase = 0.0;
            }
            (self.anim, self.since) = (next, now);
        }
    }

    fn want(&self, c: &Companion, now: f64) -> &'static str {
        let going = gait(c.vx);
        if c.dazed_for > 0.0 {
            return DAZED;
        }
        let once = matches!(self.anim, STRIKE | SHOT | HEAL) && now < self.until;
        if once && (going == IDLE || now - self.since - lead(self.anim) < ON_THE_RUN) {
            return self.anim;
        }
        if going == IDLE && c.building.is_some() {
            BUILD
        } else {
            going
        }
    }

    /// Bild der Bewegung beim gezeichneten Welt-x `x`: Zwischenbilder liegen vor dem letzten Takt.
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    fn frame(&self, k: &Clip, now: f64, x: f64) -> i64 {
        if k.stride > 0.0 {
            let back = (self.x - x).abs();
            let p = self.phase - if back < JUMP { back / k.stride } else { 0.0 };
            return (p.rem_euclid(1.0) * k.frames as f64).round() as i64 % k.frames.max(1);
        }
        match self.anim {
            STRIKE | SHOT | HEAL => k.once(now - self.since),
            _ => k.at(now - self.since),
        }
    }

    /// Zeichnet den Begleiter `b` mit der Nummer `n` samt Schatten und Glut.
    #[allow(clippy::cast_possible_truncation)]
    pub fn draw(&self, dst: &mut dyn Canvas, art: &Painted, (c, now): (&Cell, f64), b: &Companion, n: usize) {
        let Some(k) = art.clip(SHEET, self.anim).or_else(|| art.clip(SHEET, IDLE)) else {
            return;
        };
        let v = View::new(c);
        let at = Place::new(v.x(b.x), WALK).flipped(b.facing < 0);
        let (i, alpha) = (self.frame(k, now, b.x), self.alpha(b, now));
        let sky = dst.sky();
        let brush = &mut Brush { dst, v };
        brush.shadow(art, SHADOW * UNIT, at, sky, alpha);
        aura(brush, art, (b.x, n), sky.map_or(0.0, |s| s.night) * alpha);
        let cloth = if art.has_cloth(SHEET, k) {
            Cloth::Dyed(cloak(n))
        } else {
            Cloth::None
        };
        let body = Paint {
            alpha,
            foot: (WALK, 1.0),
            cloth,
            ..Paint::new(Art::Body)
        };
        brush.stamp(k, i, at, &body);
        if let Some(tex) = k.glow {
            let light = Paint {
                alpha,
                haze: 1.0,
                ..Paint::new(Art::Color)
            };
            brush.stamp(&Clip { tex, ..*k }, i, at, &light);
        }
    }

    /// Nach einem Sprung blendet er ein, unverwundbar ist er etwas blasser.
    #[allow(clippy::cast_possible_truncation)]
    fn alpha(&self, b: &Companion, now: f64) -> f32 {
        let come = ((now - self.born) / APPEAR).clamp(0.0, 1.0);
        let safe = if b.safe_for > 0.0 && b.dazed_for <= 0.0 {
            0.82
        } else {
            1.0
        };
        (come * safe) as f32
    }
}

fn lead(anim: &str) -> f64 {
    LEAD.iter().find(|(a, _)| *a == anim).map_or(0.0, |(_, s)| *s)
}
