//! Sonnentempel (B-1418, Ägypten): lädt sich am Tag auf und verbrennt nachts den ersten starken Gegner am Tor, Elite oder Boss.

use serde_json::json;

use super::special::{Gates, SUN_TEMPLE, standing};
use crate::events::{emit, unit_x};
use crate::state::common::{apply_damage, event};
use crate::state::{Enemy, World, WorldValues};

fn is_strong(v: &WorldValues, e: &Enemy) -> bool {
    let elite = || v.enemies.get(&e.kind).is_some_and(|d| d.tier == "elite");
    e.hp > 0.0 && !e.fleeing && !e.guard && (e.boss || elite())
}

pub(super) fn step(w: &mut World, v: &WorldValues, dt: f64) {
    let Some((x, d)) = standing(w, v, SUN_TEMPLE) else {
        return;
    };
    if w.cycle.phase == "day" && w.special.sun < 1.0 {
        // die Uhr läuft mit `cycle_speed`: Ein kurzer Tag lädt genauso viel
        w.special.sun = (w.special.sun + dt * w.cycle_speed / d.charge_seconds.max(1.0)).min(1.0);
    }
    if w.cycle.phase != "night" || w.special.sun <= 0.0 {
        return;
    }
    let gates = Gates::of(w, v);
    let near = |e: &&Enemy| is_strong(v, e) && gates.before(e.x).1 <= d.near_units;
    let first = w.enemies.iter().filter(near).min_by(|a, b| {
        let at = |e: &Enemy| gates.before(e.x).1;
        at(a).total_cmp(&at(b)).then(a.id.cmp(&b.id))
    });
    let Some(e) = first else {
        return;
    };
    let full = if e.boss { d.boss_damage } else { e.max_hp };
    let (id, to, damage) = (e.id, e.x, full * w.special.sun);
    w.special.sun = 0.0;
    let ev = json!({"x": unit_x(x), "to": unit_x(to), "id": id});
    emit(w, "sunBeam", event(ev));
    apply_damage(w, id, damage);
}
