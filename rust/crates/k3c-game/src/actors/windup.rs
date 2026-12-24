//! Ausholen zum Flächenangriff (B-1370): Mit `Enemy::windup` holt die gemalte Figur sofort aus, ihr Treffermoment fällt auf
//! den Schlag (beim Splitter auf den Abwurf). Ist die Ausholzeit länger als der Weg bis zum Treffermoment im Blatt, läuft
//! dieser Teil entsprechend langsamer, danach im eigenen Takt weiter.

use k3c_sim::boss::abilities::SHARD_SPEED;
use k3c_sim::state::{AreaStrike, Enemy, Windup};

use super::Actors;
use super::anim::{ANIM_ATTACK, Want};
use super::call::{CALL, Power};
use super::figures::Figure;
use super::painted::lead;

/// Gestrecktes Ausholen einer Figur; gilt, solange die Pose mit diesem Beginn läuft.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Wind {
    /// Beginn der Pose
    pub start: f64,
    /// Sekunden ab `start` bis zum Treffer
    pub until: f64,
    /// Treffermoment im Blatt (s)
    pub hit: f64,
}

impl Wind {
    /// Zeit im Blatt, `t` Sekunden nach dem Beginn der Pose: bei `until` steht es im Treffermoment.
    pub fn at(&self, t: f64) -> f64 {
        if t >= self.until {
            return self.hit + t - self.until;
        }
        let from = (self.hit - self.until).max(0.0);
        from + t * (self.hit - from) / self.until
    }
}

impl Actors {
    /// Stellt das Ausholen der Figur ein, so dass ihr Treffermoment von `anim` in `until` Sekunden liegt, und liefert den
    /// Einstieg, aus dem die Länge der Pose folgt.
    pub(super) fn swing_in(&self, fg: &mut Figure, anim: &str, until: f64) -> f64 {
        let hit = self
            .hit(&fg.look.asset, anim)
            .unwrap_or_else(|| lead(&fg.look.asset, anim));
        fg.wind = Some(Wind {
            start: self.now,
            until,
            hit,
        });
        hit - until
    }

    /// Schiebt den Beginn des Ausholens so mit, dass der Treffermoment `rest` Sekunden entfernt bleibt.
    fn hold(&self, fg: &mut Figure, rest: f64) {
        if let Some(w) = fg.wind.as_mut().filter(|w| (w.start - fg.pose.start).abs() < 1e-9) {
            w.start = self.now - (w.until - rest);
            fg.pose.start = w.start;
        }
    }

    /// Ob die Figur noch die Bewegung ihres Ausholens zeigt, samt Nachschwung.
    pub(super) fn swinging(&self, fg: &Figure) -> bool {
        let wound = fg.wind.is_some_and(|w| (w.start - fg.pose.start).abs() < 1e-9);
        wound && fg.pose.running(self.now)
    }

    /// Die Bewegung eines Gegners, der gerade ausholt: beim ersten Takt beginnt sie, danach läuft sie weiter. Hält die
    /// Simulation das Ausholen an (Betäubung), steht auch die Bewegung.
    pub(super) fn windup_want(&self, fg: &mut Figure, e: &Enemy, wu: Windup) -> Want {
        let before = fg.caller.windup.replace(wu.left);
        let fresh = before.is_none_or(|left| wu.left > left + 1e-6);
        // Sekunden bis zum Treffermoment im Bild: beim Splitter bis zum Abwurf
        let rest = match wu.ability {
            AreaStrike::Aoe => wu.left,
            AreaStrike::ShardThrow => (wu.left - (wu.x - e.x).abs() / SHARD_SPEED).max(0.0),
        };
        if !fresh {
            if before.is_some_and(|left| wu.left >= left - 1e-9) {
                self.hold(fg, rest);
            }
            return Want {
                anim: fg.pose.anim.clone(),
                ..Want::default()
            };
        }
        // Der Miniboss ruft zum Bodenschlag, alle anderen schlagen oder werfen
        let calls = wu.ability == AreaStrike::Aoe
            && self.power_of(e) == Some(Power::Slam)
            && self.has_clip(&fg.look.asset, CALL);
        let anim = if calls { CALL } else { ANIM_ATTACK };
        let entry = self.swing_in(fg, anim, rest);
        if calls {
            self.stop(fg);
        }
        fg.entry = Some(entry);
        Want {
            anim: anim.to_string(),
            once: true,
            restart: true,
            ..Want::default()
        }
    }
}

#[cfg(test)]
#[path = "windup_tests.rs"]
mod windup_tests;
