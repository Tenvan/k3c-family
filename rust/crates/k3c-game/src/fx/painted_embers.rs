//! Glutspur des Höllenhunds (`World::embers`, B-1422): glimmende Risse mit kleinen Flammen, wo er im Galopp lief. Sie verbrennt nur
//! Gegner, darum bleibt sie niedrig und ohne den roten Rand, mit dem sich gefährlicher Boden ankündigt.

use k3c_sim::state::World;

use super::hazards::Blaze;
use super::painted::Show;
use super::painted_hazards::EMBER;

/// Sekunden, in denen ein Stück am Ende verglimmt.
const FADE: f64 = 1.6;
/// Größe der Flammen gegen die eines brennenden Bodens.
const LOW: f32 = 0.42;

/// Wie ein Stück mit `left` Sekunden Rest brennt.
#[allow(clippy::cast_possible_truncation)]
fn burns(left: f64) -> Blaze {
    let t = (left / FADE).clamp(0.0, 1.0) as f32;
    let k = t * t * (3.0 - 2.0 * t);
    Blaze {
        glow: k,
        fire: LOW * k,
        ground: k.sqrt(),
    }
}

impl Show<'_> {
    /// Risse und hintere Flammen, vor den Figuren gezeichnet.
    pub(super) fn embers(&mut self, w: &World) {
        for e in &w.embers {
            let b = burns(e.seconds_left);
            self.crack((e.x, e.radius), b.ground, b.glow);
        }
        for e in &w.embers {
            self.flames((e.x, e.radius), burns(e.seconds_left), true);
        }
    }

    /// Vordere Flammen über den Füßen und ein Licht am jüngsten Stück: Die ganze Spur nähme den Zaubern alle Lichter.
    pub(super) fn front_embers(&mut self, w: &World) {
        // Vorn nur an jeder zweiten Stelle, sonst steht der Reiter in einer Feuerwand
        for e in w
            .embers
            .iter()
            .filter(|e| (e.x / e.radius.max(0.1)).floor() % 2.0 == 0.0)
        {
            self.flames((e.x, e.radius), burns(e.seconds_left), false);
        }
        let young = w.embers.iter().max_by(|a, b| a.seconds_left.total_cmp(&b.seconds_left));
        if let Some(e) = young {
            let k = 0.4 * burns(e.seconds_left).glow;
            self.spell_lamp(self.at(e.x, 0.4), 2.6, EMBER, k);
        }
    }
}

#[cfg(test)]
mod tests {
    use k3c_sim::state::mount_view::Ember;

    use super::*;
    use crate::fx::painted_hazards::painted_hazards_tests::{art, drawn};

    fn trail(lefts: &[f64]) -> World {
        let ember = |(i, left): (usize, &f64)| Ember {
            x: 3.0 + f64::from(u32::try_from(i).unwrap()),
            radius: 0.8,
            damage_per_second: 10.0,
            seconds_left: *left,
        };
        World {
            embers: lefts.iter().enumerate().map(ember).collect(),
            ..World::default()
        }
    }

    /// Jedes Stück liegt genau in seinem Bereich, brennt sichtbar und wirft zusammen höchstens ein Licht.
    #[test]
    fn glutspur_brennt_wo_sie_schadet() {
        let w = trail(&[4.0, 3.0, 2.0]);
        let (ground, _) = drawn(&art(), |s| s.embers(&w));
        assert!(ground.len() >= 6, "{ground:?}");
        assert!(ground.iter().all(|(a, b)| *a > 2.19 && *b < 5.81), "{ground:?}");
        let (front, lamps) = drawn(&art(), |s| {
            s.lamps_left = 4;
            s.front_embers(&w);
        });
        assert!(!front.is_empty() && lamps == 1, "{front:?} {lamps}");
    }

    #[test]
    fn glut_verglimmt_weich() {
        assert!((burns(4.0).glow - 1.0).abs() < 1e-6);
        assert!(burns(0.8).glow < 0.6 && burns(0.8).glow > 0.4);
        assert!(burns(0.0).ground.abs() < 1e-6);
        let (list, _) = drawn(&art(), |s| s.embers(&trail(&[])));
        assert!(list.is_empty());
    }
}
