//! Zeiten der gemalten Zauber ab dem Ereignis `skillCast`. Die Simulation rechnet die Wirkung sofort; im Bild holt der König
//! erst aus, und ein Geschoss fliegt. Geste (`actors`), Zauber (`fx`), fallende Gegner (`actors`) und Beute (`props`) lesen
//! dieselbe Tafel (`spell_time`), denselben Umkreis (`Blasts`) und dieselbe Uhr (`ShowClock`).

use std::collections::BTreeMap;
use std::sync::OnceLock;

use k3c_data::{Source, monarch};
use k3c_sim::state::{Event as SimEvent, World};

use crate::view::frame::Frame;

/// Zeiten eines Zaubers in Sekunden: Die Kraft verlässt die Hand (`loose`), der Zauber trifft (`hit`).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SpellTime {
    pub loose: f64,
    pub hit: f64,
}

/// Vergeblicher Zug am Schwert im Stein (B-1418): Nach so vielen Sekunden steckt die Klinge wieder (`props`), und die Funken
/// schlagen (`fx`).
pub const SWORD_FALL: f64 = 0.4;

/// Zeiten der Fertigkeit `skill` (`data/monarch.json`); unbekannte treffen sofort.
pub fn spell_time(skill: &str) -> SpellTime {
    let (loose, hit) = match skill {
        "fireball" => (0.30, 0.62),
        "meteor" => (0.35, 1.35),
        "iceWall" => (0.30, 0.45),
        "lightningStorm" => (0.30, 0.60),
        "taunt" | "groupHeal" | "resurrection" => (0.30, 0.35),
        "shieldBash" | "backstab" => (0.18, 0.22),
        "ironWall" | "divineShield" | "lastStand" | "heal" | "smokeBomb" => (0.25, 0.25),
        _ => (0.0, 0.0),
    };
    SpellTime { loose, hit }
}

/// Geste des Königs zur Fertigkeit `skill`: Name des Blatts und Sekunden von seinem Beginn, bis die Hand oben, der Schild
/// gehoben, die Klinge unten ist (`tools/paint/assets/king`). Dieser Höhepunkt fällt auf `SpellTime::loose`.
pub fn gesture_peak(skill: &str) -> (&'static str, f64) {
    match skill {
        "ironWall" | "shieldBash" | "divineShield" | "lastStand" => ("schild", 0.6),
        "backstab" => ("hieb", 0.53),
        _ => ("zauber", 0.76),
    }
}

/// Darstellungszeit: `Frame::clock` ohne die Pausen. `Frame::clock` läuft in der Pause weiter, weil Menü, Anzeige und Wasser sie
/// brauchen; was an der Simulation hängt (Zauber, Lichter, Gesten, Stürze, Beute), steht mit ihr. Im Zeitraffer und im Startfilm
/// läuft sie wie `Frame::clock`. Einmal je Frame `listen`, danach lesen.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct ShowClock {
    /// `Frame::clock` des letzten Frames
    last: Option<f64>,
    /// Sekunden aller Pausen
    stood: f64,
    now: f64,
    /// Takt der Simulation; im Halt rechnet jeder Einzelschritt einen weiter
    tick: u64,
    stands: bool,
}

impl ShowClock {
    /// Übernimmt den Frame und liefert die Sekunden, die seit dem letzten vergangen sind (0 in der Pause).
    pub fn listen(&mut self, f: &Frame) -> f64 {
        let step = self.last.replace(f.clock).map_or(0.0, |l| f.clock - l);
        let same = std::mem::replace(&mut self.tick, f.tick) == f.tick;
        self.stands = f.paused && same;
        if step < 0.0 {
            self.stood = 0.0; // anderes Spiel
        } else if self.stands && step > 0.0 {
            self.stood += step;
            return 0.0;
        }
        self.now = f.clock - self.stood;
        step.max(0.0)
    }

    /// Zeit des letzten Frames.
    pub fn now(&self) -> f64 {
        self.now
    }

    /// Zeit eines Zwischenbilds, dessen `Frame::clock` `clock` ist; in der Pause immer dieselbe.
    pub fn at(&self, clock: f64) -> f64 {
        if self.stands { self.now } else { clock - self.stood }
    }
}

/// Welche Welt eine Stufe zuletzt zeigte.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Seen {
    seed: String,
    time: f64,
    scenery: bool,
}

/// Springt die Zeit einer Stufe weiter als so viele Sekunden, ist es ein anderer Spielstand.
const LEAP: f64 = 30.0;

impl Seen {
    pub fn of(w: &World, f: &Frame) -> Seen {
        Seen {
            seed: w.seed.clone(),
            time: w.time,
            scenery: f.scenery.on(),
        }
    }

    /// Ob die Stufe jetzt eine andere Welt zeigt: geladen, neu begonnen, Filmschnitt oder Menü. Merkt sich die neue.
    pub fn changed(&mut self, w: &World, f: &Frame) -> bool {
        let same = self.scenery == f.scenery.on() && (0.0..LEAP).contains(&(w.time - self.time)) && self.seed == w.seed;
        self.time = w.time;
        if !same {
            *self = Seen::of(w, f);
        }
        !same
    }
}

/// Was ein Zauber außer seinem Umkreis braucht: Reichweite eines Stichs, Schaden in jedem Takt (Gewitter).
type Kinds = BTreeMap<String, (f64, bool)>;

fn kinds() -> &'static Kinds {
    static K: OnceLock<Kinds> = OnceLock::new();
    K.get_or_init(|| {
        let raw = Source::from_env().read(monarch::FILE);
        // Nicht lesbare Daten meldet `fx::looks`
        let Ok(m) = raw.and_then(|raw| monarch::load(&raw)) else {
            return Kinds::new();
        };
        let kind = |s: monarch::SkillData| match s.effect.r#type.as_str() {
            "backstab" => (s.effect.range, false),
            t => (0.0, t == "damageOverTime"),
        };
        m.skills.into_iter().map(|(id, s)| (id, kind(s))).collect()
    })
}

/// Umkreis (Units) um den Ort des Ereignisses, in dem `skill` Gegner trifft: der des Ereignisses, beim Stich seine Reichweite.
/// 0 = trifft niemanden.
pub fn spell_reach(skill: &str, radius: f64) -> f64 {
    kinds().get(skill).map_or(radius, |k| radius.max(k.0))
}

/// Ob `skill` über Sekunden in jedem Takt trifft (Gewitter); alle anderen treffen einmal.
pub fn is_storm(skill: &str) -> bool {
    kinds().get(skill).is_some_and(|k| k.1)
}

/// Ereignisse runden ihren Ort auf eine Nachkommastelle.
const ROUNDING: f64 = 0.1;

/// Ein Zauber, der im Bild noch nicht eingeschlagen ist.
#[derive(Clone, Copy, Debug, PartialEq)]
struct Blast {
    x: f64,
    reach: f64,
    /// Darstellungszeit des Einschlags
    at: f64,
    storm: bool,
}

/// Die ausstehenden Einschläge einer Stufe: Was ein Zauber in der Simulation schon getroffen hat, zeigt sich erst mit ihnen.
#[derive(Clone, Debug, Default)]
pub struct Blasts(Vec<Blast>);

impl Blasts {
    /// Merkt die Zauber eines Frames zur Darstellungszeit `now`. Ein Zauber trifft nur in seinem Frame, ein Gewitter in jedem.
    pub fn note<'a>(&mut self, events: impl Iterator<Item = &'a SimEvent>, now: f64) {
        self.0.retain(|b| b.storm && b.at > now);
        for d in events.filter(|d| d.get("type").and_then(|t| t.as_str()) == Some("skillCast")) {
            let number = |key: &str| d.get(key).and_then(serde_json::Value::as_f64);
            let skill = d.get("skill").and_then(|s| s.as_str()).unwrap_or("");
            let (reach, hit) = (
                spell_reach(skill, number("radius").unwrap_or(0.0)),
                spell_time(skill).hit,
            );
            if let Some(x) = number("x").filter(|_| reach > 0.0 && hit > 0.0) {
                self.0.push(Blast {
                    x,
                    reach,
                    at: now + hit,
                    storm: is_storm(skill),
                });
            }
        }
    }

    /// Sekunden, die ein Treffer, Tod oder Fund bei `x` zur Zeit `now` auf den Einschlag wartet; `beyond` weitet den Umkreis.
    pub fn wait(&self, x: f64, beyond: f64, now: f64) -> f64 {
        let near = self.0.iter().filter(|b| (b.x - x).abs() <= b.reach + ROUNDING + beyond);
        near.map(|b| b.at - now).fold(0.0, f64::max)
    }

    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }

    pub fn clear(&mut self) {
        self.0.clear();
    }
}

#[cfg(test)]
#[path = "spelltime_tests.rs"]
mod spelltime_tests;

#[cfg(test)]
mod flight_tests {
    use super::*;

    /// B-1506: Anzeige und Simulation rechnen mit derselben Flugzeit.
    #[test]
    fn flugzeit_wie_in_der_simulation() {
        for skill in [
            "fireball",
            "meteor",
            "iceWall",
            "lightningStorm",
            "heal",
            "groupHeal",
            "resurrection",
        ] {
            let flight = k3c_sim::skills::impact::flight(skill);
            assert_eq!(flight, Some(spell_time(skill).hit), "{skill}");
        }
    }
}
