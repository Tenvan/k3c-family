//! Das Gefolge nimmt mit seinem Monarchen die Treppe (NW10.2, B-1398), nur native Regeln in der Variante `groups`: Mit kommt,
//! wer höchstens `folk.stairsUnits` von der Treppe entfernt ist, die übrigen werden frei. Kein rng.

use super::errand::{built_stairs, place, take};
use crate::combat::leave_squad;
use crate::state::{Troop, World, WorldValues};

/// Die Treppe, durch die der Weg führt: hinab `down`, sonst hinauf; ohne gebaute Treppe `or`.
fn stairs(w: &World, down: bool, or: f64) -> f64 {
    built_stairs(w, if down { "stairsDown" } else { "stairsUp" }).unwrap_or(or)
}

/// Nimmt das Gefolge des Monarchen `pi` aus der Stufe, die er durch die Treppe (`down`) verlässt; wer zu weit weg ist, wird
/// frei. Das Banner behält er, gilt drüben aber als noch nicht ausgerückt.
pub(super) fn leave(w: &mut World, v: &WorldValues, pi: usize, down: bool) -> Vec<Troop> {
    let at = stairs(w, down, w.players[pi].x);
    leave_at(w, v, pi, at)
}

/// Wie `leave`, gemessen ab dem Ort `at` (B-1545: Portal).
pub(super) fn leave_at(w: &mut World, v: &WorldValues, pi: usize, at: f64) -> Vec<Troop> {
    w.players[pi].banner_out = false;
    let lord = w.players[pi].id;
    let mut party = Vec::new();
    let mut ti = 0;
    while ti < w.troops.len() {
        if w.troops[ti].group == lord {
            if (w.troops[ti].x - at).abs() <= v.folk.stairs_units {
                party.push(take(w, ti));
                continue; // der Nächste ist auf `ti` nachgerückt
            }
            leave_squad(w, ti);
        }
        ti += 1;
    }
    party
}

/// Stellt das Gefolge an die Gegentreppe der neuen Stufe; es folgt dort der neuen ID `lord` seines Monarchen.
pub(super) fn arrive(w: &mut World, party: Vec<Troop>, lord: i64, down: bool) {
    let x = stairs(w, !down, w.hub_x);
    arrive_at(w, party, lord, x);
}

/// Wie `arrive`, an den Ort `x`.
pub(super) fn arrive_at(w: &mut World, party: Vec<Troop>, lord: i64, x: f64) {
    for t in party {
        place(w, t, x, 0);
        if let Some(new) = w.troops.last_mut() {
            new.group = lord;
        }
    }
}
