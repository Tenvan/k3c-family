//! Das stehende Reittier grast (B-1526): Es senkt den Kopf zum Boden, ein leichtes Flimmern zeigt, dass es sich erholt, und wenn
//! die Ausdauer voll ist, blitzt es einmal auf und ist weg. Ob es grast, zählt die Simulation (`Player::graze_for`); hier stehen
//! nur Bild und Licht. Beim Losreiten endet beides im selben Takt.

use std::f64::consts::{PI, TAU};

use k3c_platform::{Art, Canvas, Paint, Rgb};
use k3c_sim::state::Player;

use super::Actors;
use super::anim::{ANIM_IDLE, MOVE_EPS, Want};
use super::figures::Figure;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;

/// Grasende Bewegung im Reiterblatt (`tools/paint/assets/king/graze.ts`); in den ersten Bildern sinkt der Kopf, dann läuft die Schleife.
pub(super) const GRAZE: &str = "grasen";
pub(super) const LOWERING: i64 = 3;
/// So lange (Sekunden) steht das Tier, bis es den Kopf senkt: Ein kurzer Halt ist kein Grasen.
const SETTLE: f64 = 0.7;
/// Unter diesem Verbrauch gilt die Ausdauer als voll.
const FULL: f64 = 1e-6;
/// Das Aufblitzen in Sekunden: hinauf und wieder weg.
const RISE: f64 = 0.12;
const FALL: f64 = 0.65;

const SHINE: &str = "effekte/schein";
const MOTE: &str = "effekte/lichtfunke";
/// Halbmesser des gemalten Scheins in Punkten.
const SHINE_R: f64 = 47.0;
const TINT: Rgb = [0.82, 1.0, 0.56];
/// Scheine um das Tier: Lage vor und über dem Fußpunkt und Halbmesser in Units.
const SHINES: [(f64, f64, f64); 3] = [(-1.5, 1.5, 1.5), (-0.1, 1.7, 1.8), (1.4, 1.3, 1.5)];
const MOTES: i32 = 9;

/// Was sich der Reiter von der Erholung seines Tiers merkt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Rest {
    /// verbrauchte Ausdauer zuletzt
    used: f64,
    /// Sekunden, seit das Tier grast
    grazes: f64,
    /// Zeit, zu der die Ausdauer beim Grasen voll wurde
    full: Option<f64>,
}

impl Rest {
    /// Folgt dem Spieler `p` zur Zeit `now`.
    pub fn follow(&mut self, p: &Player, now: f64) {
        self.grazes = p.graze_for;
        if p.graze_for <= 0.0 {
            self.full = None;
        } else if self.used > FULL && p.stamina_used <= FULL {
            self.full = Some(now);
        }
        self.used = p.stamina_used;
    }

    /// Stärke des Flimmerns 0 … 1: nur solange sich das Tier grasend erholt.
    fn aura(&self) -> f64 {
        if self.used > FULL {
            (self.grazes / SETTLE).clamp(0.0, 1.0)
        } else {
            0.0
        }
    }

    /// Stärke des Aufblitzens 0 … 1 zur Zeit `now`.
    fn flash(&self, now: f64) -> f64 {
        let Some(t) = self.full.map(|f| now - f) else {
            return 0.0;
        };
        if t < RISE {
            (t / RISE).max(0.0)
        } else {
            (1.0 - (t - RISE) / FALL).max(0.0).powi(2)
        }
    }
}

/// Ob das Reittier von `p` gerade mit gesenktem Kopf grast.
pub(super) fn grazes(p: &Player) -> bool {
    p.graze_for >= SETTLE && p.vx.abs() <= MOVE_EPS
}

pub(super) fn graze_want() -> Want {
    Want {
        anim: GRAZE.to_string(),
        gait: GRAZE.to_string(),
        ..Want::default()
    }
}

/// Bild der Bewegung `t` Sekunden nach ihrem Beginn: erst sinkt der Kopf, dann läuft die Schleife ohne ihn zu heben.
pub(super) fn graze_frame(c: &Clip, t: f64) -> i64 {
    let i = c.at(t.max(0.0));
    if i < LOWERING {
        i
    } else {
        LOWERING + (i - LOWERING) % (c.frames - LOWERING).max(1)
    }
}

/// Fester Wert 0 … 1 zur Nummer `n`.
fn spread(n: i32) -> f64 {
    (f64::from(n) * 0.618_034).fract()
}

fn shine(tint: Rgb, k: f64) -> Paint {
    #[allow(clippy::cast_possible_truncation)]
    Paint {
        haze: 1.0,
        light: k as f32,
        tint,
        ..Paint::new(Art::Color)
    }
}

/// Eine Figur in ihrer Zelle, für Licht in Units um ihren Fußpunkt.
struct Around<'a> {
    b: Brush<'a>,
    art: &'a Painted,
    x: f64,
    dir: f64,
}

impl Around<'_> {
    /// Leuchtendes Blatt `id`, `ahead` vor und `up` über dem Fußpunkt.
    #[allow(clippy::cast_possible_truncation)]
    fn glow(&mut self, (id, i): (&str, i64), (ahead, up): (f64, f64), size: f64, k: f64) {
        if let Some(c) = self.art.clip(id, ANIM_IDLE).copied()
            && let Some(tex) = c.glow
            && k > 0.0
        {
            let at = Place::new(self.b.v.x(self.x + ahead * self.dir), WALK - up as f32 * UNIT);
            self.b
                .stamp(&Clip { tex, ..c }, i, at.sized(size as f32), &shine(TINT, k));
        }
    }
}

impl Actors {
    /// Licht der Erholung um das Tier `fg` bei Welt-x `x`: `front` = Funken vor ihm, sonst der Schein dahinter.
    pub(super) fn draw_rest(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, x: f64, front: bool) {
        let (aura, flash) = (fg.rest.aura() * fg.alpha, fg.rest.flash(self.now) * fg.alpha);
        let Some(lib) = self.lib.as_ref().filter(|_| aura + flash > 0.0) else {
            return;
        };
        let l = lib.borrow();
        let Some(art) = l.painted.as_deref() else {
            return;
        };
        let v = View::new(c);
        let (x, dir) = (fg.place(x), if fg.left { -1.0 } else { 1.0 });
        let mut a = Around {
            b: Brush { dst, v },
            art,
            x,
            dir,
        };
        let now = self.now;
        if front {
            for j in 0..MOTES {
                let (s, t) = (spread(j + 1), (now / 1.9 + spread(j * 3 + 2)).fract());
                let sway = 0.12 * (TAU * (t + s)).sin();
                let at = (-2.3 + 4.4 * s + sway, 0.2 + 2.5 * t + 0.5 * flash);
                let k = (PI * t).sin() * (0.75 * aura + 1.4 * flash);
                a.glow((MOTE, (now * 12.0) as i64 + i64::from(j)), at, 1.2 + 0.8 * flash, k);
            }
            return;
        }
        for (j, (ahead, up, r)) in SHINES.into_iter().enumerate() {
            let p = now + j as f64 * 0.37;
            // zwei Takte, die nicht zusammenfallen: Es flimmert, statt zu pulsen
            let flicker = 0.75 + 0.16 * (TAU * p / 0.83).sin() + 0.09 * (TAU * p / 0.31).sin();
            let size = r * (1.0 + 0.35 * flash) * f64::from(UNIT) / SHINE_R;
            a.glow((SHINE, 0), (ahead, up), size, 0.3 * aura * flicker + 0.85 * flash);
        }
    }
}

#[cfg(test)]
#[path = "graze_tests.rs"]
mod graze_tests;
