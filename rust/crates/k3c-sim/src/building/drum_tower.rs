//! Trommelturm (B-1418, Sengoku): Ein Monarch trommelt, wenn Gegner am Tor stehen. Alle Kämpfer, auch die der Türme, laufen
//! dann eine Weile schneller auf die stärker bedrohte Seite; danach gehen sie auf ihre eigene zurück.

use serde_json::json;

use super::special::{DRUM_TOWER, Gates, attacks, side_of, standing};
use crate::combat::home_side;
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::special::SpecialData;
use crate::state::{Troop, World, WorldValues};

/// Die Seite mit den meisten Lebenspunkten der Gegner am Tor; `None`: Niemand greift an.
fn threatened(w: &World, v: &WorldValues, d: &SpecialData) -> Option<f64> {
    let gates = Gates::of(w, v);
    let mut sum = [0.0; 2];
    for e in w.enemies.iter().filter(|e| attacks(e)) {
        let (side, at) = gates.before(e.x);
        if at <= d.near_units {
            sum[usize::from(side > 0.0)] += e.hp;
        }
    }
    let side = if sum[0] > sum[1] { -1.0 } else { 1.0 };
    (sum[0] + sum[1] > 0.0).then_some(side)
}

pub(super) fn is_open(w: &World, v: &WorldValues, d: &SpecialData) -> bool {
    w.special.drum_left <= 0.0 && w.special.drum_wait <= 0.0 && threatened(w, v, d).is_some()
}

pub(super) fn beat(w: &mut World, v: &WorldValues, x: f64) {
    let Some((d, side)) = v.special.get(DRUM_TOWER).and_then(|d| Some((d, threatened(w, v, d)?))) else {
        return;
    };
    (w.special.drum_side, w.special.drum_left) = (side, d.seconds);
    let ev = json!({"x": unit_x(x), "side": side as i64, "seconds": d.seconds});
    emit(w, "drumCall", event(ev));
}

/// Die Uhren laufen auch, wenn der Bau gerade keinen Platz hat.
pub(super) fn step(w: &mut World, v: &WorldValues, dt: f64) {
    if w.special.drum_left <= 0.0 {
        w.special.drum_wait = (w.special.drum_wait - dt).max(0.0);
        return;
    }
    w.special.drum_left = (w.special.drum_left - dt).max(0.0);
    if w.special.drum_left > 0.0 {
        return;
    }
    w.special.drum_side = 0.0;
    leave_foreign_towers(w);
    w.special.drum_wait = v.special.get(DRUM_TOWER).map_or(0.0, |d| d.cooldown_seconds);
    if let Some((x, _)) = standing(w, v, DRUM_TOWER) {
        emit(w, "drumEnded", event(json!({"x": unit_x(x)})));
    }
}

/// Nach dem Ruf geben Schützen die Türme der anderen Seite frei und gehen zurück.
fn leave_foreign_towers(w: &mut World) {
    for ti in 0..w.troops.len() {
        let t = &w.troops[ti];
        let tower = t.tower_id.and_then(|id| w.site(id));
        if tower.is_some_and(|s| side_of(w, s.x) != home_side(w, t)) {
            w.troops[ti].tower_id = None;
        }
    }
}

/// Die Seite, auf die die Trommel den Kämpfer `t` gerade ruft. Wer angreift, läuft weiter.
pub fn called_side(w: &World, t: &Troop) -> Option<f64> {
    let free = !t.serving() && !t.is_wild() && !t.attacking && t.sortie == 0.0;
    (w.special.drum_left > 0.0 && free).then_some(w.special.drum_side)
}

/// Tempo von `t` als Vielfaches: 1 ohne Ruf.
pub fn pace(w: &World, v: &WorldValues, t: &Troop) -> f64 {
    let called = called_side(w, t).and_then(|_| v.special.get(DRUM_TOWER));
    called.map_or(1.0, |d| d.speed_factor)
}
