//! Ninja-Dojo von Sengoku (B-1431): Die Katanas im Regal sind einzeln gemalt und liegen deckungsgleich über dem Haus. Seine Blätter lädt
//! nur diese Welt.

use k3c_sim::state::Site;

use super::buildings::Look;
use super::plan::Planner;

pub const DOJO: &str = k3c_sim::unit::ninja::DOJO;
pub const NINJA: &str = k3c_sim::unit::ninja::NINJA;
/// Schaden am Haus in drei Stufen, deckungsgleich auf seinem Fußpunkt.
pub const DOJO_CRACKS: [&str; 3] = ["objekte/riss-dojo-1", "objekte/riss-dojo-2", "objekte/riss-dojo-3"];
/// Was ein gefallener Ninja hinterlässt.
pub const LYING_KATANA: Look = Look::new("objekte/katana", "stand");

/// Der Ständer mit `n` Katanas; leer zeigt ihn das Haus selbst, mehr als drei fasst er nicht.
pub fn rack_look(n: i64) -> Option<Look> {
    let anim = match n {
        ..=0 => return None,
        1 => "n1",
        2 => "n2",
        _ => "n3",
    };
    Some(Look::new("objekte/dojo-katanas", anim))
}

impl Planner {
    /// Die Katanas im Regal des Dojos, vor dem Haus und seinem Schaden, hinter den Figuren.
    pub(super) fn katanas(&mut self, s: &Site) {
        if s.kind == DOJO
            && let Some(l) = rack_look(s.swords)
        {
            self.wall_mark(l, s.x, 0.0, 1.0);
        }
    }
}

#[cfg(test)]
#[path = "dojo_tests.rs"]
mod dojo_tests;
