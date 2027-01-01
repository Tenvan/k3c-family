//! Hinterhalt des Ninjas (Ereignis `ambush`, B-1431): Laub wirbelt hinter ihm auf, die Klinge zieht eine helle Sichel. Beides lädt nur in
//! Sengoku. Ein Blitz ist es nicht: Die Sichel ist schmal, kühl und wirft nur wenig Licht.

use k3c_platform::{Art, Paint, Rgb};
use k3c_sim::state::World;

use super::effects::Effect;
use super::painted::Show;
use super::painted_leaves::IDLE;
use crate::art::brush::WALK;

pub const TRAIL: &str = "effekte/laubspur";
const ARC: &str = "effekte/klingenbogen";
const MOON: Rgb = [0.62, 0.86, 1.0];

/// Der Ninja steht vor der Mauer und schlägt, was an ihm vorbei ist: immer zur Burg hin.
fn leftward(e: &Effect, w: &World) -> bool {
    w.hub_x < e.x
}

impl Show<'_> {
    /// Laub im Licht der Szene, darüber die Sichel, `t` Sekunden nach dem Schlag.
    #[allow(clippy::cast_possible_truncation)]
    pub(super) fn ambush(&mut self, e: &Effect, w: &World, t: f64) {
        let at = self.at(e.x, 0.0).flipped(leftward(e, w));
        if let Some(c) = self.leaf_of(TRAIL, IDLE).filter(|c| c.at(t) < c.frames) {
            let paint = Paint {
                foot: (WALK, 0.6),
                light: self.dust,
                ..Paint::new(Art::Body)
            };
            self.b.stamp(c, c.at(t), at, &paint);
        }
        if let Some(c) = self.leaf_of(ARC, IDLE).filter(|c| c.at(t) < c.frames) {
            self.shine(ARC, c.at(t), at, [1.0; 3], 1.0);
            let fade = 1.0 - (t / c.seconds()) as f32;
            self.lamp(self.at(e.x, 1.4), 120.0, MOON, 0.22 * fade * fade);
        }
    }
}

#[cfg(test)]
#[path = "painted_ambush_tests.rs"]
mod painted_ambush_tests;
