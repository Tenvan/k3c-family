//! Helden der besonderen Bauten (B-1418): Der Meister aus dem Teehaus und der Ritter der Tafelrunde tragen ein Rückenbanner, das aus
//! jedem Trupp ragt. Es steckt hinter ihrem Rücken und lädt nur in seiner Welt.

use k3c_platform::{Art, Canvas, Paint};
use k3c_sim::building::special::{ROUND_TABLE, TEA_HOUSE};
use k3c_sim::state::Troop;

use super::Actors;
use super::figures::Figure;
use crate::art::Clip;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::view::cell::Cell;

/// Das Rückenbanner eines Helden aus dem Bau `hero`; `None` bei jeder anderen Truppe.
pub fn flag_of(hero: &str) -> Option<&'static str> {
    match hero {
        TEA_HOUSE => Some("objekte/banner-meister"),
        ROUND_TABLE => Some("objekte/banner-tafelritter"),
        _ => None,
    }
}

impl Actors {
    /// Zeichnet das Banner von `t`, bevor seine Figur `fg` davor steht.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn draw_hero_flag(&self, dst: &mut dyn Canvas, c: &Cell, fg: &Figure, t: &Troop) {
        let (Some(id), Some(lib)) = (flag_of(&t.hero), self.lib.as_ref()) else {
            return;
        };
        let l = lib.borrow();
        let Some(art) = l.painted.as_deref() else { return };
        let Some(flag) = art.clip(id, "stand") else {
            #[cfg(test)]
            crate::art::asked::lack(id, "stand");
            return;
        };
        let v = View::new(c);
        let y = WALK - fg.lift as f32 * UNIT;
        let at = Place::new(v.x(fg.place(t.x)), y).flipped(fg.left);
        // Nebeneinander wehen zwei Banner nicht im selben Takt
        let i = flag.at(self.now) + t.id * 3;
        let alpha = fg.alpha as f32;
        let b = &mut Brush { dst, v };
        let body = Paint {
            alpha,
            ..Paint::new(Art::Body)
        };
        b.stamp(flag, i, at, &body);
        if let Some(tex) = flag.glow {
            let light = Paint {
                alpha,
                haze: 1.0,
                ..Paint::new(Art::Color)
            };
            b.stamp(&Clip { tex, ..*flag }, i, at, &light);
        }
    }
}

#[cfg(test)]
#[path = "heroes_tests.rs"]
mod heroes_tests;
