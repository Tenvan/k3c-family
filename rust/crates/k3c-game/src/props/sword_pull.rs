//! Vergeblicher Zug am Schwert im Stein (B-1418): Es ruckt ein Stück heraus, fällt zurück und federt einmal nach. In der
//! Bildhälfte des Königs, dessen Versuch damit vorbei ist, erlischt dabei sein Leuchten. Funken und Staub zeichnet `fx`.

use k3c_sim::building::king_sword;
use k3c_sim::crown::crowned;
use k3c_sim::state::World;

use super::buildings::Look;
use crate::art::spelltime::SWORD_FALL as FALL;
use crate::view::frame::Event;

const ASSET: &str = "objekte/schwert-im-stein";
/// Sekunden, bis das Leuchten fort ist.
const DARK: f64 = 1.3;
/// Hub der Klinge: Bild und Sekunde, bis zu der es steht.
const LIFT: [(Option<&str>, f64); 6] = [
    (Some("halb"), 0.07),
    (Some("hoch"), 0.33),
    (Some("halb"), FALL),
    (None, FALL + 0.08),
    (Some("halb"), FALL + 0.16),
    (None, DARK),
];
/// Deckkraft des Schwerts im Stein, wenn es ein König führt und der andere noch ziehen darf.
const GHOST: f32 = 0.35;

/// Ein vergeblicher Zug: König und Sekunden seither.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Pull {
    pub player: i64,
    pub age: f64,
}

/// Die laufenden Züge einer Stufe mit der Darstellungszeit ihres Beginns.
#[derive(Clone, Debug, Default)]
pub struct Pulls(Vec<(i64, f64)>);

impl Pulls {
    /// Merkt die vergeblichen Züge dieses Takts und vergisst die abgelaufenen.
    pub fn update<'a>(&mut self, now: f64, events: impl Iterator<Item = &'a Event>) {
        self.0.retain(|(_, at)| (0.0..DARK).contains(&(now - at)));
        for e in events.filter(|e| e.type_() == "swordPull") {
            let won = e.data.get("won").and_then(serde_json::Value::as_bool);
            let player = e.data.get("player").and_then(serde_json::Value::as_i64);
            if let (Some(false), Some(player)) = (won, player) {
                self.0.push((player, now));
            }
        }
    }

    /// Der jüngste Zug zur Darstellungszeit `now`.
    pub fn last(&self, now: f64) -> Option<Pull> {
        let (player, at) = *self.0.last()?;
        Some(Pull { player, age: now - at })
    }
}

/// Das Schwert über dem Stein für den König `viewer` (Index in `w.players`; `None` = keiner): Es ruft, solange er in der
/// Blutmond-Nacht noch ziehen darf, fehlt, solange ein König es führt, und ruckt beim vergeblichen Zug `pull`.
#[allow(clippy::cast_possible_truncation)]
pub fn parts(w: &World, viewer: Option<usize>, pull: Option<Pull>) -> Vec<(Look, f32)> {
    let mine = |i: usize| viewer.is_none_or(|v| v == i);
    let mut players = w.players.iter().enumerate();
    let calls = players.any(|(i, p)| mine(i) && crowned(p) && king_sword::is_open(w, p));
    let held = king_sword::is_out(w);
    let look = |anim| Look::new(ASSET, anim);
    if held {
        return calls.then(|| (look("ruf"), GHOST)).into_iter().collect();
    }
    let Some(pull) = pull else {
        return vec![(look(if calls { "ruf" } else { "stand" }), 1.0)];
    };
    let lift = LIFT.iter().find(|(_, until)| pull.age < *until).and_then(|(l, _)| *l);
    if let Some(anim) = lift {
        return vec![(look(anim), 1.0)];
    }
    if calls {
        return vec![(look("ruf"), 1.0)];
    }
    // Das Leuchten vergeht weich, statt zu flackern
    let glow = (1.0 - (pull.age - FALL) / (DARK - FALL)).clamp(0.0, 1.0) as f32;
    let mut out = vec![(look("stand"), 1.0)];
    out.extend((glow > 0.0).then(|| (look("ruf"), glow)));
    out
}

#[cfg(test)]
#[path = "sword_pull_tests.rs"]
mod sword_pull_tests;
