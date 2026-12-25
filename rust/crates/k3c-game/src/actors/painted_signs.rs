//! Gemalte Zeichen an den Figuren (NW8.5, S445 und S446; B-1383): Spieler- und Gruppenmarke am Boden, Beutesack, Traglast,
//! Krone, Angriffsbanner und Schild des Gruppenführers. An einer Papierfigur zeichnet `combatmarks` bzw. `markdraw`.

use k3c_platform::Canvas;

use super::Actors;
use super::catalog::UNIT_PX;
use super::figures::Figure;
use crate::art::brush::{Brush, Place, UNIT, View, WALK};
use crate::view::cell::Cell;

/// Marke am Boden je Spieler.
pub(super) const PLAYER_SIGNS: [&str; 4] = [
    "objekte/marke-spieler-1",
    "objekte/marke-spieler-2",
    "objekte/marke-spieler-3",
    "objekte/marke-spieler-4",
];
pub(super) const GROUP_SIGN: &str = "objekte/marke-gruppe";
pub(super) const LOOT_SIGN: &str = "objekte/beutesack";
pub(super) const LOAD_SIGN: &str = "objekte/truppe-last";

/// Ein Zeichen: Blatt und Bewegung, der Ort seines Fußpunkts in Spiel-Pixeln neben und über dem Fußpunkt der Figur, Größe und
/// Spiegelung.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Badge {
    pub id: &'static str,
    pub anim: &'static str,
    pub at: (f64, f64),
    pub size: f64,
    pub flip: bool,
}

impl Badge {
    pub const fn new(id: &'static str, at: (f64, f64)) -> Badge {
        Badge {
            id,
            anim: "idle",
            at,
            size: 1.0,
            flip: false,
        }
    }
}

/// Die Marke des Spielers mit Index `index` (zyklisch wie `player_color`).
pub(super) fn player_sign(index: i64) -> &'static str {
    usize::try_from(index.rem_euclid(4)).map_or(PLAYER_SIGNS[0], |i| PLAYER_SIGNS[i])
}

impl Actors {
    /// Zeichnet das Zeichen `b` an der gemalten Figur bei Welt-x `x`; fehlt sein Blatt, bleibt die Stelle leer. `false` an einer
    /// Papierfigur: Dort zeichnet der Aufrufer Papierblatt oder Farbform.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn ground_sign(
        &self,
        dst: &mut dyn Canvas,
        (c, fg, x): (&Cell, &Figure, f64),
        b: Badge,
        alpha: f64,
    ) -> bool {
        if !fg.painted {
            return false;
        }
        let Some(lib) = self.lib.as_ref().filter(|_| dst.can_paint()) else {
            return true;
        };
        let l = lib.borrow();
        let Some(clip) = l.painted.as_deref().and_then(|a| a.clip(b.id, b.anim)) else {
            #[cfg(test)]
            crate::art::asked::lack(b.id, b.anim);
            return true;
        };
        let v = View::new(c);
        let k = f64::from(UNIT) / UNIT_PX;
        let at = Place::new(
            v.x(fg.place(x)) + (b.at.0 * k) as f32,
            WALK - fg.lift as f32 * UNIT - (b.at.1 * k) as f32,
        )
        .sized(b.size as f32)
        .flipped(b.flip);
        Brush { dst, v }.sign(clip, clip.at(self.now), at, alpha as f32);
        true
    }
}

#[cfg(test)]
#[path = "painted_signs_tests.rs"]
mod painted_signs_tests;
