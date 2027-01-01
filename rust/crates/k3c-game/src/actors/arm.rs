//! Der gehobene Arm über der laufenden Gangart (B-1375): Im Trab, im Galopp und mit dem Banner in der Zügelhand spielt der
//! König seine Gesten nur mit dem freien Arm; das Tier läuft weiter, Zügel und Banner bleiben in der anderen Hand.

use k3c_platform::{Art, Canvas, Paint};

use super::Actors;
use super::figures::Figure;
use super::gestures::gesture_name;
use super::painted::{base, lead};
use crate::art::arms::arms_of;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;

/// Eine laufende Geste des Arms: Bewegung, Beginn und Einstieg in Sekunden.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Arm {
    pub anim: &'static str,
    pub start: f64,
    pub entry: f64,
}

impl Arm {
    /// Die Geste, die `fg` gerade mit dem ganzen Körper spielt: Reitet er los, führt der Arm sie zu Ende.
    pub(super) fn taken_over(fg: &Figure, now: f64) -> Option<Arm> {
        let anim = gesture_name(&fg.pose.anim).filter(|_| fg.pose.running(now))?;
        Some(Arm {
            anim,
            start: fg.pose.start,
            entry: fg.entry.unwrap_or_else(|| lead("", anim)),
        })
    }

    /// Bild auf dem Blatt `arms` zur Zeit `now`; `None`, wenn die Geste vorbei ist oder ihr Blatt fehlt.
    fn shown<'a>(&self, art: &'a Painted, arms: &str, now: f64) -> Option<(&'a Clip, i64)> {
        let clip = art.clip(arms, self.anim)?;
        let t = now - self.start + self.entry;
        (t < clip.seconds()).then(|| (clip, clip.once(t)))
    }
}

impl Actors {
    /// Zeichnet den gehobenen Arm von `fg` beim Welt-x `x` über Figur, Krone und Banner.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_arm(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, x: f64) {
        let (Some(lib), Some(arm)) = (&self.lib, &fg.arm) else {
            return;
        };
        let l = lib.borrow();
        let Some(art) = l.painted.as_deref() else { return };
        let arms = arms_of(&fg.look.asset);
        let (Some((clip, i)), Some(ride)) = (arm.shown(art, arms, self.now), base(art, fg)) else {
            return;
        };
        let step = fg.frame_of(ride, self.now, x);
        let Some(joint) = art.joint(&fg.look.asset, (&fg.pose.anim, step), (arm.anim, i)) else {
            return;
        };
        let (side, turn) = if fg.left {
            (-1.0, -joint.turn)
        } else {
            (1.0, joint.turn)
        };
        let v = View::new(c);
        let foot = WALK - fg.lift as f32 * UNIT;
        let at = Place::new(v.x(fg.place(x) + side * joint.at[0]), foot + joint.at[1] as f32 * UNIT);
        let at = at.flipped(fg.left).leaning(turn as f32);
        let body = Paint {
            alpha: fg.alpha as f32,
            foot: (foot, 1.0),
            cloth: if art.has_cloth(arms, clip) {
                fg.cloth
            } else {
                k3c_platform::Cloth::None
            },
            ..Paint::new(Art::Body)
        };
        let light = Paint {
            alpha: fg.alpha as f32,
            haze: 1.0,
            ..Paint::new(Art::Color)
        };
        let b = &mut Brush { dst, v };
        b.stamp(clip, i, at, &body);
        if let Some(tex) = clip.glow {
            b.stamp(&Clip { tex, ..*clip }, i, at, &light);
        }
    }
}

#[cfg(test)]
#[path = "arm_tests.rs"]
mod arm_tests;
