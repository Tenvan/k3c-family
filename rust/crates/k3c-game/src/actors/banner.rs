//! Das Angriffsbanner in der Hand des Monarchen (B-1543): ein Blatt je Spielerfarbe, dessen Fußpunkt die Faust am Stab ist. Sie liegt
//! auf dem Merkpunkt `hand` der Gangart, geht also mit Hufschlag und Oberkörper mit. Zaubert, schlägt oder schützt er sich, nimmt
//! er den anderen Arm (arm.rs).

use k3c_platform::{Art, Canvas, Paint};
use k3c_sim::state::Player;

use super::Actors;
use super::anim::{GAIT_GALLOP, GAIT_TROT};
use super::combatmarks::variant_anim;
use super::figures::Figure;
use super::painted::base;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::view::cell::Cell;

pub const BANNER_ASSET: &str = "objekte/banner-angriff";
const HAND: &str = "hand";
/// Zügelhand in Units ab Fußpunkt (y nach unten), wenn das Blatt keine nennt.
const REIN: [f64; 2] = [0.75, -2.2];
/// Eigenlicht der Farbe, damit man sein Banner auch nachts erkennt.
const OWN_LIGHT: f32 = 0.2;

/// Wie weit der Stab nach hinten lehnt (Bogenmaß): je schneller der Ritt, desto mehr.
fn lean(anim: &str) -> f32 {
    match anim {
        GAIT_GALLOP => 0.2,
        GAIT_TROT => 0.12,
        _ => 0.06,
    }
}

impl Actors {
    /// Zeichnet das Banner von `p` in der Zügelhand seiner Figur.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_banner(&self, dst: &mut dyn Canvas, c: &Cell, (fg, x): (&Figure, f64), p: &Player) {
        let Some(lib) = self.lib.as_ref().filter(|_| p.banner != 0) else {
            return;
        };
        let l = lib.borrow();
        let Some((art, clip)) = l.painted.as_deref().and_then(|a| Some((a, base(a, fg)?))) else {
            return;
        };
        let anim = fg.pose.anim.as_str();
        let i = fg.frame_of(clip, self.now, x);
        let hand = art.point(&fg.look.asset, anim, HAND, i);
        let [ahead, down] = hand.unwrap_or(REIN);
        let Some(flag) = art.clip(BANNER_ASSET, variant_anim(p.index + 1)) else {
            #[cfg(test)]
            crate::art::asked::lack(BANNER_ASSET, variant_anim(p.index + 1));
            return;
        };
        let v = View::new(c);
        let ahead = if fg.left { -ahead } else { ahead };
        let y = WALK - (fg.lift - down) as f32 * UNIT;
        // Gemalt ist es für einen Reiter, der nach links schaut
        let at = Place::new(v.x(fg.place(x) + ahead), y).flipped(!fg.left);
        let at = at.leaning(if fg.left { lean(anim) } else { -lean(anim) });
        let body = Paint {
            alpha: fg.alpha as f32,
            ..Paint::new(Art::Body)
        };
        let light = Paint {
            haze: 1.0,
            light: OWN_LIGHT,
            alpha: fg.alpha as f32,
            ..Paint::new(Art::Color)
        };
        let i = flag.at(self.now);
        let b = &mut Brush { dst, v };
        b.stamp(flag, i, at, &body);
        b.stamp(flag, i, at, &light);
    }
}

#[cfg(test)]
#[path = "banner_tests.rs"]
mod banner_tests;
