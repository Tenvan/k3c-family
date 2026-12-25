//! Rezepte der gemalten Zauber: welches Blatt, welcher Ablauf, welche Farbe das Licht hat.

use k3c_platform::Rgb;

use crate::art::Painted;

pub const BOLTS: [&str; 3] = ["blitz-1", "blitz-2", "blitz-3"];

/// Was ein Dauerzauber zum Bleiben braucht.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Hold {
    Shield,
    LastStand,
    /// Dauer der Fertigkeit: Die Wirkung hängt an den Gegnern, der Wall bleibt am Ort.
    Time,
}

/// Ablauf eines Zaubers.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Act {
    /// Geschoss aus der Hand, dann Einschlag
    Bolt,
    /// Geschoss vom Himmel, dann Einschlag
    Fall,
    /// Einmaliger Ablauf mit diesem Blatt
    Once(&'static str),
    /// `auf`, `stand`, `ab`
    Stay(Hold),
    Storm,
}

/// Rezept einer Fertigkeit: Blatt, Ablauf, Farbe, Reichweite (Units) und Stärke des Lichts bei der Wirkung.
#[derive(Debug, PartialEq)]
pub struct Recipe {
    pub skill: &'static str,
    pub sheet: &'static str,
    pub act: Act,
    pub tint: Rgb,
    pub light: (f32, f32),
    /// Anteil der Glut des Blatts, der nachts und am Tag addiert wird: Große helle Flächen brennen sonst weiß aus
    pub shine: (f32, f32),
}

const FIRE: Rgb = [1.0, 0.55, 0.22];
const ICE: Rgb = [0.4, 0.76, 1.0];
const STORM: Rgb = [0.6, 0.8, 1.0];
const STEEL: Rgb = [0.55, 0.72, 1.0];
const GOLD: Rgb = [1.0, 0.78, 0.4];
const SILVER: Rgb = [0.72, 0.82, 1.0];

const fn recipe(
    (skill, sheet): (&'static str, &'static str),
    act: Act,
    tint: Rgb,
    light: (f32, f32),
    shine: (f32, f32),
) -> Recipe {
    Recipe {
        skill,
        sheet,
        act,
        tint,
        light,
        shine,
    }
}

const SHIELD: Act = Act::Stay(Hold::Shield);

#[rustfmt::skip]
pub const RECIPES: [Recipe; 14] = [
    recipe(("fireball", "zauber/feuerball"), Act::Bolt, FIRE, (13.0, 1.2), (0.9, 0.8)),
    recipe(("meteor", "zauber/meteor"), Act::Fall, FIRE, (30.0, 1.7), (0.6, 0.6)),
    recipe(("iceWall", "zauber/eiswall"), Act::Stay(Hold::Time), ICE, (8.0, 0.5), (0.42, 0.25)),
    recipe(("lightningStorm", "zauber/gewitter"), Act::Storm, STORM, (10.0, 0.9), (1.0, 0.8)),
    recipe(("taunt", "zauber/spott"), Act::Once("ruf"), GOLD, (7.0, 0.5), (0.85, 0.5)),
    recipe(("shieldBash", "zauber/schildstoss"), Act::Once("stoss"), STEEL, (7.0, 0.6), (0.6, 0.4)),
    recipe(("ironWall", "zauber/eisenwall"), SHIELD, STEEL, (6.0, 0.45), (0.5, 0.3)),
    recipe(("lastStand", "zauber/letztes-gefecht"), Act::Stay(Hold::LastStand), GOLD, (9.0, 1.0), (1.0, 0.6)),
    recipe(("heal", "zauber/heilung"), Act::Once("licht"), GOLD, (5.5, 0.5), (0.9, 0.5)),
    recipe(("groupHeal", "zauber/gruppenheilung"), Act::Once("welle"), GOLD, (7.0, 0.5), (0.75, 0.45)),
    recipe(("divineShield", "zauber/goettlicher-schild"), SHIELD, GOLD, (6.5, 0.45), (0.85, 0.5)),
    recipe(("resurrection", "zauber/auferstehung"), Act::Once("licht"), GOLD, (8.0, 0.6), (0.55, 0.28)),
    recipe(("backstab", "zauber/rueckenstich"), Act::Once("stich"), SILVER, (6.0, 0.5), (1.0, 0.6)),
    recipe(("smokeBomb", "zauber/rauchbombe"), Act::Once("rauch"), SILVER, (5.0, 0.4), (1.0, 0.6)),
];

impl Recipe {
    pub fn of(skill: &str) -> Option<&'static Recipe> {
        RECIPES.iter().find(|r| r.skill == skill)
    }

    /// Die Bewegungen, ohne die der Zauber nicht zu sehen wäre.
    pub fn anims(&self) -> Vec<&'static str> {
        match self.act {
            Act::Bolt => vec!["kugel", "einschlag"],
            Act::Fall => vec!["brocken", "einschlag"],
            Act::Once(a) => vec![a],
            Act::Stay(_) => vec!["auf", "stand", "ab"],
            Act::Storm => vec!["wolke", BOLTS[0], BOLTS[1], BOLTS[2], "einschlag"],
        }
    }

    pub fn ready(&self, art: &Painted) -> bool {
        let lost = self.anims().into_iter().find(|a| art.clip(self.sheet, a).is_none());
        #[cfg(test)]
        if let Some(a) = lost {
            crate::art::asked::lack(self.sheet, a);
        }
        lost.is_none()
    }
}
