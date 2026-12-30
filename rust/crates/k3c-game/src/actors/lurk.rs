//! Der Ninja von Sengoku (B-1431): Er lauert nachts hinter einem Busch, der erst mit ihm sichtbar wird und nach ihm vergeht. Seine Augen
//! glimmen mit der Dunkelheit. Er zuckt bei einem Treffer; verliert er Maske
//! und Klinge, steht nach dem Zucken der Bauer da.

use k3c_platform::{Art, Canvas, Paint};
use k3c_sim::state::Troop;
use k3c_sim::unit::ninja::NINJA;

use super::Actors;
use super::anim::{ANIM_IDLE, Want};
use super::catalog::Look;
use super::figures::{Figure, Key};
use crate::art::brush::{Brush, LEAF, Place, UNIT, View, WALK};
use crate::view::cell::Cell;

const SHEET: &str = "truppen/ninja";
/// In der Hocke schauen nur Haube und Augen über den Busch.
const CROUCH: &str = "lauern";
const HURT: &str = "treffer";
const BUSH: &str = "objekte/versteckbusch";
/// Der Busch schließt sich in einer halben Sekunde und vergeht in anderthalb.
const CLOSE: f64 = 2.0;
const OPEN: f64 = 0.65;
/// Glut der Augen am hellen Tag; nachts leuchten sie voll.
const DAY_GLOW: f32 = 0.12;
/// Wer die Ausrüstung verliert, zuckt so lange als Ninja, dann verblasst dieser über dem Bauern (Sekunden).
const TWITCH: f64 = 0.18;
const FADE: f64 = 0.17;
/// So weit darf er dabei von der letzten Lage seiner Figur weg sein (Units).
const NEAR: f64 = 2.0;

/// Was sich eine Figur für Versteck und Treffer merkt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Lurk {
    /// Welt-x des Buschs vor ihm und wie dicht er steht (0 … 1)
    pub x: f64,
    pub shut: f64,
    hp: f64,
    shed: Option<Shed>,
}

/// Der Verlust von Maske und Klinge: seit wann und wohin er dabei schaute.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Shed {
    from: f64,
    left: bool,
}

impl Lurk {
    /// Führt den Busch `step` Sekunden weiter; `at` = Ort des Versteckten.
    fn grow(&mut self, at: Option<f64>, step: f64) {
        match at {
            Some(x) if self.shut <= 0.0 || (x - self.x).abs() < 0.5 => {
                self.x = x;
                self.shut = (self.shut + step * CLOSE).min(1.0);
            }
            // Vor dem nächsten Versteck vergeht erst der alte Busch
            Some(_) => self.shut = (self.shut - step * CLOSE).max(0.0),
            None => self.shut = (self.shut - step * OPEN).max(0.0),
        }
    }

    /// Lässt Busch und Maske dessen vergehen, der kein Ninja mehr ist.
    fn fade(&mut self, step: f64, now: f64) {
        self.grow(None, step);
        self.shed = self.shed.filter(|s| now - s.from < TWITCH + FADE);
        if self.shut <= 0.0 && self.shed.is_none() {
            *self = Lurk::default();
        }
    }
}

impl Actors {
    /// Blatt der Truppe `k` an `x`: Wer eben noch Ninja war, zuckt erst als solcher, bevor er als Bauer dasteht. Die Simulation
    /// tauscht die Art sofort und behält die ID (`lose_layer`).
    pub(super) fn shedding(&mut self, k: &Key, x: f64, look: Look) -> Look {
        let now = self.now;
        let Some(fg) = self.figs.get_mut(k).filter(|fg| fg.look.asset == SHEET) else {
            return look;
        };
        // Weit weg steht nach dem Laden ein anderer mit derselben ID
        if look.asset == SHEET || (fg.x - x).abs() > NEAR {
            fg.lurk.shed = None;
            return look;
        }
        let left = fg.left;
        let shed = fg.lurk.shed.get_or_insert(Shed { from: now, left });
        if now - shed.from < TWITCH {
            fg.look.clone()
        } else {
            look
        }
    }

    /// Bewegung und Blick des Ninjas zum Wunsch `want`; alle anderen Truppen behalten ihren, nur ihr alter Busch vergeht.
    pub(super) fn lurking(&self, t: &Troop, fg: &mut Figure, (mut want, dir): (Want, i64)) -> (Want, i64) {
        let hurt = |restart| Want {
            anim: HURT.to_string(),
            once: true,
            restart,
            ..Want::default()
        };
        if t.data_kind() != NINJA {
            fg.lurk.fade(self.step, self.now);
            return match fg.lurk.shed {
                Some(shed) if fg.look.asset == SHEET => (hurt(shed.from >= self.now), 0),
                _ => (want, dir),
            };
        }
        let hit = fg.known && t.hp < fg.lurk.hp - 1e-6;
        fg.lurk.hp = t.hp;
        fg.lurk.grow(t.hidden.then_some(t.x), self.step);
        if hit && !want.once {
            return (hurt(true), dir);
        }
        if t.hidden && want.anim == ANIM_IDLE {
            want.anim = CROUCH.to_string();
        }
        (want, dir)
    }

    /// Stärke der Glut einer Figur: Die Augen des Ninjas folgen der Dunkelheit, alles andere leuchtet immer voll.
    pub(super) fn ember(dst: &dyn Canvas, fg: &Figure) -> f32 {
        if fg.look.asset != SHEET {
            return 1.0;
        }
        let night = dst.sky().map_or(0.0, |s| s.night);
        DAY_GLOW + (1.0 - DAY_GLOW) * night.clamp(0.0, 1.0)
    }

    /// Der Busch vor einem Lauernden, in der Laubfarbe der Tageszeit.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_bush(&self, dst: &mut dyn Canvas, c: &Cell, k: Key) {
        let Some((lib, fg)) = self
            .lib
            .as_ref()
            .zip(self.figs.get(&k))
            .filter(|(_, fg)| fg.lurk.shut > 0.0)
        else {
            return;
        };
        let l = lib.borrow();
        let anim = if k.id % 2 == 0 { "busch-1" } else { "busch-2" };
        let Some(clip) = l.painted.as_deref().and_then(|a| a.clip(BUSH, anim)) else {
            #[cfg(test)]
            crate::art::asked::lack(BUSH, anim);
            return;
        };
        let v = View::new(c);
        let at = Place::new(v.x(fg.lurk.x), WALK).flipped(k.id % 4 > 1);
        let paint = Paint {
            ramp: LEAF,
            alpha: fg.lurk.shut as f32,
            foot: (WALK, 1.0),
            cover: 0.6,
            ..Paint::new(Art::Leaf)
        };
        Brush { dst, v }.stamp(clip, 0, at, &paint);
    }

    /// Der Ninja, der Maske und Klinge verloren hat, verblasst über dem Bauern.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_shed(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, x: f64) {
        let Some((lib, shed)) = self.lib.as_ref().zip(fg.lurk.shed) else {
            return;
        };
        let age = self.now - shed.from;
        if fg.look.asset == SHEET || age >= TWITCH + FADE {
            return;
        }
        let l = lib.borrow();
        let Some(clip) = l.painted.as_deref().and_then(|a| a.clip(SHEET, HURT)) else {
            #[cfg(test)]
            crate::art::asked::lack(SHEET, HURT);
            return;
        };
        let v = View::new(c);
        let y = WALK - fg.lift as f32 * UNIT;
        let at = Place::new(v.x(fg.place(x)), y).flipped(shed.left);
        let paint = Paint {
            alpha: (fg.alpha * (1.0 - (age - TWITCH) / FADE).clamp(0.0, 1.0)) as f32,
            foot: (y, 1.0),
            ..Paint::new(Art::Body)
        };
        Brush { dst, v }.stamp(clip, clip.once(age), at, &paint);
    }
}

#[cfg(test)]
#[path = "lurk_tests.rs"]
mod lurk_tests;
