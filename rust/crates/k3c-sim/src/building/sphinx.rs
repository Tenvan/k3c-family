//! Sphinx (B-1418, Ägypten): Einmal je Nacht jagt sie die vorderste Welle zurück, sobald deren erster Gegner am Tor steht.

use serde_json::json;

use super::special::{Gates, SPHINX, attacks, standing};
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::{Enemy, World, WorldValues};

pub(super) fn step(w: &mut World, v: &WorldValues) {
    if w.cycle.phase != "night" || w.special.sphinx_night == w.cycle.day || w.portals.is_empty() {
        return;
    }
    let Some((x, d)) = standing(w, v, SPHINX) else {
        return;
    };
    let gates = Gates::of(w, v);
    let chased = |e: &Enemy| attacks(e) && !e.boss;
    let wave = w.enemies.iter().filter(|e| chased(e)).map(|e| gates.before(e.x));
    let Some((side, front)) = wave
        .filter(|(_, at)| *at <= d.near_units)
        .min_by(|a, b| a.1.total_cmp(&b.1))
    else {
        return;
    };
    let mut count = 0;
    for e in w.enemies.iter_mut().filter(|e| chased(e)) {
        let (s, at) = gates.before(e.x);
        if s == side && at <= front + d.pack_units {
            (e.fleeing, e.windup) = (true, None);
            count += 1;
        }
    }
    w.special.sphinx_night = w.cycle.day;
    let ev = json!({"x": unit_x(x), "side": side as i64, "count": count});
    emit(w, "sphinxRoar", event(ev));
}
