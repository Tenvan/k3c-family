//! Der Flächenschlag selbst: Die Ereignisse `strike` (mit Fläche, Boss oder Elite) und `splash` (Splitter) nennen Ort und
//! Halbmesser, hier kommen Stoff und Wucht dazu. Zeichnen: `painted_slams`, Beben: `game::quake`.

use k3c_sim::state::{Event, World};

use super::effects::{num_of, str_of};

/// So lange (s) liegen Riss und Brocken, danach ist der Boden wieder heil.
pub const LIFE: f64 = 2.2;

/// Woraus die Stücke sind, die ein Schlag aus dem Boden reißt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Stuff {
    Rock,
    /// Bohlen und Eisen der Grube
    Iron,
    Crystal,
    /// Bemooste Steine und Erde
    Moss,
}

/// Ein Flächenschlag.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Slam {
    pub x: f64,
    /// Halbmesser in Units, genau der der Schadensfläche
    pub r: f64,
    pub stuff: Stuff,
    /// Schlag eines Bosses; die Elite reißt weniger hoch
    pub boss: bool,
}

/// Ein laufender Schlag, seit `at` auf der Uhr der Effekte.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Running {
    pub slam: Slam,
    pub at: f64,
}

/// Stoff eines Angreifers; wer hier fehlt, schlägt Fels.
fn stuff_of(kind: &str) -> Stuff {
    match kind {
        "forestChieftain" => Stuff::Moss,
        "pitLord" => Stuff::Iron,
        "crystalHeartWarden" | "crystalGuardian" => Stuff::Crystal,
        _ => Stuff::Rock,
    }
}

/// Der Flächenschlag hinter dem Ereignis `d` (Art `typ`) in seiner Welt `w`; `None` bei jedem anderen Hieb.
#[allow(clippy::cast_possible_truncation)]
pub fn slam_of(typ: &str, d: &Event, w: &World) -> Option<Slam> {
    let (r, true) = num_of(d, "r") else {
        return None;
    };
    match typ {
        "strike" if str_of(d, "ability") == "aoe" => {
            let ((from, true), (x, true)) = (num_of(d, "from"), num_of(d, "at")) else {
                return None;
            };
            let e = w.enemies.iter().find(|e| e.id == from as i64);
            Some(Slam {
                x,
                r,
                stuff: e.map_or(Stuff::Rock, |e| stuff_of(&e.kind)),
                boss: e.is_some_and(|e| e.boss),
            })
        }
        // Nur der Splitter-Titan wirft auf den Boden
        "splash" => {
            let (x, true) = num_of(d, "x") else {
                return None;
            };
            Some(Slam {
                x,
                r,
                stuff: Stuff::Crystal,
                boss: true,
            })
        }
        _ => None,
    }
}

/// Vergisst, was vorbei ist; eine zurückgestellte Uhr zählt auch als vorbei.
pub fn expire(list: &mut Vec<Running>, now: f64) {
    list.retain(|o| (o.at..o.at + LIFE).contains(&now));
}

#[cfg(test)]
#[path = "slams_tests.rs"]
mod slams_tests;
