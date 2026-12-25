//! Bau des Endbosses (Level-Entität `lair`, B-993), wo sein gemaltes Gebiet fehlt: das Asset „bau“ (Felshügel mit dunklem
//! Eingang) zwischen zwei Findlingen.

use super::nature::{anim_phase, object};
use super::plan::{Planner, px};

/// Halbe Breite des Baus für die Sichtprüfung (Units).
pub const LAIR_HALF: f64 = 7.0;

/// Die Findlinge neben dem Eingang: Asset-ID und Versatz in Spiel-Pixeln.
const BOULDERS: [(&str, f64); 2] = [("felsen-b", -170.0), ("felsen-c", 170.0)];

impl Planner {
    /// `lair`: der Bau am Ort x, von hinten nach vorn (Hügel, Findlinge).
    pub fn lair(&mut self, x: f64) {
        self.piece(object("bau"), x, 0.0, 0);
        for (id, dx) in BOULDERS {
            let bx = x + px(dx);
            self.piece(object(id), bx, 0.0, anim_phase(bx, 8));
        }
    }
}
