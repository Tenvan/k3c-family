//! Das Königsschwert aus dem Stein (B-1418): Wer es in der Blutmond-Nacht gezogen hat, trägt es bis zum Morgen sichtbar. Es ist ein
//! eigenes Blatt, dessen Fußpunkt der Griff ist, und liegt auf den Merkpunkten des Reiters: in der Zügelhand, beim Hieb auf der
//! Klinge, die er schwingt, und mit dem Angriffsbanner in der Hand am Gürtel.

use k3c_platform::{Art, Canvas, Paint};
use k3c_sim::building::king_sword::is_held;
use k3c_sim::state::{Player, World};

use super::Actors;
use super::anim::GAIT_STAND;
use super::figures::Figure;
use super::gestures::{STRIKE, gesture_name};
use super::painted::base;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::art::{Clip, Painted};
use crate::view::cell::Cell;

pub const SWORD: (&str, &str) = ("objekte/koenigsschwert", "stand");
/// Zügelhand in Units ab Fußpunkt (y nach unten), wenn das Blatt keine nennt.
const REIN: [f64; 2] = [0.62, -2.5];
/// Neigung der gemalten Klinge nach vorn (Bogenmaß ab der Senkrechten).
const PAINTED: f64 = 0.42;
/// Am Gürtel hängt die Klinge nach hinten unten.
const HANGING: f64 = -2.5;
/// Kürzer als das ragt beim Hieb keine Klinge aus der Hand.
const DRAWN: f64 = 0.3;

/// Griff in Units ab Fußpunkt und Richtung der Klinge ab der Senkrechten, nach vorn positiv; beides für einen Reiter, der nach
/// rechts schaut.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Grip {
    at: [f64; 2],
    lean: f64,
}

/// Wo der Reiter `asset` das Schwert im Bild `i` der Bewegung `anim` hält.
fn grip(art: &Painted, asset: &str, (anim, i): (&str, i64), banner: bool) -> Grip {
    let point = |anim: &str, name: &str, i: i64| art.point(asset, anim, name, i);
    if banner {
        let at = point(anim, "guertel", i).unwrap_or([0.09, -2.5]);
        return Grip { at, lean: HANGING };
    }
    let gesture = gesture_name(anim);
    if gesture == Some(STRIKE)
        && let (Some(hand), Some(tip)) = (point(anim, "hand", i), point(anim, "klinge", i))
    {
        let (dx, up) = (tip[0] - hand[0], hand[1] - tip[1]);
        let lean = if dx.hypot(up) < DRAWN { PAINTED } else { dx.atan2(up) };
        return Grip { at: hand, lean };
    }
    // Zauber und Schild hebt die andere Hand; die Zügelhand bleibt, wo sie im Stand ist
    let (anim, i) = if gesture.is_some() { (GAIT_STAND, 0) } else { (anim, i) };
    let at = point(anim, "hand", i).unwrap_or(REIN);
    Grip { at, lean: PAINTED }
}

impl Actors {
    /// Zeichnet das Königsschwert von `p` an seiner Figur `fg` beim Welt-x `x`.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_king_sword(
        &self,
        dst: &mut dyn Canvas,
        c: &Cell,
        (fg, x): (&Figure, f64),
        (w, p): (&World, &Player),
    ) {
        let Some(lib) = self.lib.as_ref().filter(|_| is_held(w, p)) else {
            return;
        };
        let l = lib.borrow();
        let Some((art, ride)) = l.painted.as_deref().and_then(|a| Some((a, base(a, fg)?))) else {
            return;
        };
        let Some(blade) = art.clip(SWORD.0, SWORD.1) else {
            #[cfg(test)]
            crate::art::asked::lack(SWORD.0, SWORD.1);
            return;
        };
        let i = fg.frame_of(ride, self.now, x);
        let g = grip(art, &fg.look.asset, (&fg.pose.anim, i), p.banner != 0);
        let side = if fg.left { -1.0 } else { 1.0 };
        let v = View::new(c);
        let y = WALK - (fg.lift - g.at[1]) as f32 * UNIT;
        let at = Place::new(v.x(fg.place(x) + side * g.at[0]), y).flipped(fg.left);
        let at = at.leaning((side * (g.lean - PAINTED)) as f32);
        let alpha = fg.alpha as f32;
        let b = &mut Brush { dst, v };
        let body = Paint {
            alpha,
            ..Paint::new(Art::Body)
        };
        b.stamp(blade, 0, at, &body);
        if let Some(tex) = blade.glow {
            let light = Paint {
                alpha,
                haze: 1.0,
                ..Paint::new(Art::Color)
            };
            b.stamp(&Clip { tex, ..*blade }, 0, at, &light);
        }
    }
}

#[cfg(test)]
#[path = "king_sword_tests.rs"]
mod king_sword_tests;
