//! Bau des Endbosses (Level-Entität `lair`, B-993): Er steht in jedem Biom als Asset „bau“ (Felshügel mit dunklem
//! Eingang) zwischen zwei Findlingen. Fehlt die Grafik des Baus, bleibt die Form aus Felsen; fehlt die der Findlinge,
//! meldet das Log es einmal.

use std::sync::Once;

use super::nature::{anim_phase, object};
use super::plan::{Item, Planner, Shape, px};

/// Halbe Breite des Baus für die Sichtprüfung (Units).
pub const LAIR_HALF: f64 = 7.0;

const ROCK: [u8; 4] = [74, 66, 82, 255];
const MOUTH: [u8; 4] = [18, 12, 24, 255];

/// Die Findlinge neben dem Eingang: Asset-ID und Versatz in Spiel-Pixeln.
const BOULDERS: [(&str, f64); 2] = [("felsen-b", -170.0), ("felsen-c", 170.0)];

fn peak(x: f64, y: f64, w: f64, h: f64, clr: [u8; 4]) -> Item {
    Item {
        shape: Shape::Tri,
        x,
        y,
        w,
        h,
        clr,
        ..Default::default()
    }
}

impl Planner {
    /// `lair`: der Bau am Ort x, von hinten nach vorn (Hügel, Eingang, Findlinge).
    pub fn lair(&mut self, x: f64) {
        // B-1323: Das Asset „bau“ zeichnet den Hügel mit Eingang; ohne dessen Grafik bleibt die Form aus Felsen.
        if !self.sprite(object("bau"), x, 0.0, 0) {
            self.body.push(peak(x, 0.0, px(420.0), px(280.0), ROCK));
            Planner::rect(&mut self.body, x, 0.0, px(150.0), px(110.0), MOUTH);
            self.body.push(peak(x, px(110.0), px(150.0), px(60.0), MOUTH));
        }
        for (id, dx) in BOULDERS {
            let bx = x + px(dx);
            if !self.sprite(object(id), bx, 0.0, anim_phase(bx, 8)) {
                static MISSING: Once = Once::new();
                MISSING.call_once(|| {
                    k3c_platform::log::warn("❌ Grafik am Bau fehlt, es bleibt die Form", &[("asset", &id)]);
                });
            }
        }
    }
}
