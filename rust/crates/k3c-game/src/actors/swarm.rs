//! Schwärme der gemalten Welt (Ratten, Splitterwichte): Vier Tiere entstehen am selben Ort und laufen gleich schnell, im Bild
//! bekommt jedes seinen Platz, seinen Takt und seine Helligkeit, sonst sähe man einen einzigen Klumpen. Nur Darstellung.

use k3c_sim::state::Enemy;

use super::Actors;
use super::anim::ANIM_IDLE;
use super::figures::{Class, Figure};

/// Plätze neben dem Welt-x in Units, vorn ist zum Lager hin. Wer zuerst kam, läuft vorn: So kreuzt keiner den anderen, und der
/// Vorderste steht nicht in der Mauer.
const PLACES: [f64; 4] = [0.9, -0.2, -1.2, -2.4];
/// Versatz im Umlauf der Schleifen, rund ein Viertel und nie gleich.
const BEATS: [f64; 4] = [0.0, 0.28, 0.49, 0.78];
/// Zuschlagen alle im selben Takt, beißt der Letzte höchstens so viel später (Sekunden, mal Versatz).
const LAG: f64 = 0.25;
/// Helligkeiten im Wechsel, damit sich Nachbarn trennen.
const TONES: [f32; 2] = [1.2, 0.62];

/// Platz eines Tiers in seinem Schwarm, fest vom Erscheinen bis zum Tod.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Place {
    slot: usize,
    /// Richtung zum Lager: 1 oder −1
    front: f64,
}

impl Actors {
    /// Gibt dem Tier `e` beim ersten Erscheinen den Platz hinter dem zuletzt gekommenen seiner Seite.
    pub(super) fn join_swarm(&self, fg: &mut Figure, stage: i64, e: &Enemy, hub_x: f64) {
        if fg.swarm.is_some() || !e.has("swarm") {
            return;
        }
        let front = 1.0_f64.copysign(hub_x - e.x);
        let mates = self
            .figs
            .iter()
            .rev()
            .filter(|(k, _)| k.stage == stage && k.class == Class::Enemy);
        let last = mates.filter_map(|(_, f)| f.swarm).find(|p| p.front * front > 0.0);
        let slot = last.map_or(0, |p| (p.slot + 1) % PLACES.len());
        fg.swarm = Some(Place { slot, front });
        fg.phase = BEATS[slot];
        fg.shift = BEATS[slot] * self.seconds_from(&fg.look.asset, ANIM_IDLE, 0.0).unwrap_or(1.0);
    }
}

impl Place {
    /// Abstand vom Welt-x in Units.
    pub(super) fn side(self) -> f64 {
        PLACES[self.slot] * self.front
    }

    /// So viel später als der Schaden sitzt sein Biss.
    pub(super) fn lag(self) -> f64 {
        BEATS[self.slot] * LAG
    }

    /// Helligkeit des Körpers; Augen und Glut bleiben.
    pub(super) fn tone(self) -> f32 {
        TONES[self.slot % TONES.len()]
    }
}

#[cfg(test)]
#[path = "swarm_tests.rs"]
mod swarm_tests;
