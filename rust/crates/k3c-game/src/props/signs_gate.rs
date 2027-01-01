//! Das große Schild vor dem Gatter der Reittiere (B-1433): Machart nach Welt und Tiefe, darauf der Preis so groß, dass man
//! ihn im Vorbeireiten liest; die Ziffern leuchten nachts. Wem das Tier darin schon gehört, der sieht statt des Preises ein Hufeisen.

use k3c_sim::state::World;

use super::buildings::Look;
use super::plan::{Planner, visible};
use super::signs::beside;
use crate::view::board::Sign;
use crate::view::cell::Camera;

/// Nummer des Gatterschilds; Plätze zählen ab 1.
pub const GATE: i64 = i64::MIN;
/// Breite von Gatter und Schild zusammen: Zwischen beiden bleibt ein Schritt frei.
const WIDTH: f64 = 7.8;
/// Höhe des großen Schilds.
const TOP: f64 = 2.3;
/// Ziffernbreite, Halbmesser der Münze und Lücke dazwischen in Units, wie gemalt (`tools/paint/assets/signs/digits.ts`).
const DIGIT: f64 = 0.393;
const COIN: f64 = 0.237;
const GAP: f64 = 0.076;

const DIGITS: [&str; 10] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/// Schild des Gatters, wenn die Ebene eins hat.
pub fn gate_sign_of(w: &World) -> Option<Sign> {
    let g = w.mount_gate.as_ref()?;
    Some(Sign {
        top: TOP,
        ..beside(w, GATE, g.x, WIDTH)
    })
}

/// Bild des Schilds nach Tiefe, an der Oberfläche nach Welt. Die Mine hat nach den Daten kein Gatter.
pub fn gate_sign_asset(world: &str, biome: &str) -> &'static str {
    match (biome, world) {
        ("cave", _) => "objekte/gatterschild-hoehle",
        ("ironhold", _) => "objekte/gatterschild-eisen",
        ("crystal", _) => "objekte/gatterschild-kristall",
        (_, "nil") => "objekte/gatterschild-nil",
        (_, "sengoku") => "objekte/gatterschild-sengoku",
        (_, "britannien") => "objekte/gatterschild-britannien",
        _ => "objekte/gatterschild-wald",
    }
}

/// Münze und Ziffern des Preises mit ihrem Abstand zur Mitte des Schilds.
pub fn price_marks(price: i64) -> Vec<(&'static str, f64)> {
    let digits = price.max(0).to_string();
    let left = -(2.0 * COIN + GAP + DIGIT * digits.len() as f64) / 2.0;
    let first = left + 2.0 * COIN + GAP + DIGIT / 2.0;
    let marks = digits.bytes().enumerate();
    let marks = marks.map(|(i, b)| (DIGITS[usize::from(b - b'0')], first + DIGIT * i as f64));
    std::iter::once(("muenze", left + COIN)).chain(marks).collect()
}

impl Planner {
    /// Das Schild vor dem Gatter mit dem Preis für den König dieser Bildhälfte.
    pub(super) fn gate_sign(&mut self, w: &World, k: &Camera) {
        let (Some(sign), Some(g)) = (gate_sign_of(w), w.mount_gate.as_ref()) else {
            return;
        };
        if !visible(k, sign.x, 2.0) {
            return;
        }
        let asset = gate_sign_asset(&w.world_id, &w.biome.id);
        let open = self.reading == Some(GATE);
        self.piece(Look::new(asset, if open { "offen" } else { "idle" }), sign.x, 0.0, 0);
        let king = self.viewer.and_then(|i| w.players.get(i));
        if king.is_some_and(|p| p.mount == g.mount || g.left.contains_key(&p.index)) {
            return self.piece(Look::new(asset, "hufeisen"), sign.x, 0.0, 0);
        }
        for (anim, dx) in price_marks(g.price) {
            self.piece(Look::new(asset, anim), sign.x + dx, 0.0, 0);
        }
    }
}

#[cfg(test)]
#[path = "signs_gate_tests.rs"]
mod signs_gate_tests;
