//! Schwert im Stein (B-1418, Britannien): In der Blutmond-Nacht hat jeder Monarch einen Versuch. Gelingt er, führt er bis zum
//! Morgengrauen das Königsschwert. Der Ausgang folgt aus Stufe, Nacht und Monarch: Neu laden ändert ihn nicht.

use k3c_rng::Rng;
use serde_json::json;

use super::special::SWORD_STONE;
use crate::events::moon::event_active;
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::{Player, World, WorldValues};

/// Steht `p` in der Blutmond-Nacht noch sein Versuch zu?
pub fn is_open(w: &World, p: &Player) -> bool {
    let blood = crate::events::values::night(w, "bloodMoon");
    p.sword_night != w.cycle.day && blood.is_some_and(|b| event_active(w, &b))
}

pub(super) fn attempt(w: &mut World, v: &WorldValues, pi: usize) {
    let (night, index, x) = (w.cycle.day, w.players[pi].index, w.players[pi].x);
    let chance = v.special.get(SWORD_STONE).map_or(0.0, |d| d.chance);
    let won = Rng::new(&format!("{}|kingSword|{night}|{index}", w.seed)).next() < chance;
    let p = &mut w.players[pi];
    (p.sword_night, p.king_sword) = (night, won);
    emit(
        w,
        "swordPull",
        event(json!({"player": index, "x": unit_x(x), "won": won})),
    );
}

/// Führt `p` gerade das Königsschwert?
pub fn is_held(w: &World, p: &Player) -> bool {
    p.king_sword && w.cycle.phase == "night" && p.sword_night == w.cycle.day
}

/// Könige auf dieser Stufe, die das Königsschwert führen.
pub fn carriers(w: &World) -> i64 {
    w.players.iter().filter(|p| is_held(w, p)).count() as i64
}

/// Fehlt das Schwert im Stein? Ja, solange es ein König auf irgendeiner Stufe der Insel führt.
pub fn is_out(w: &World) -> bool {
    carriers(w) + w.special.swords_elsewhere > 0
}

/// Schaden des Schlags von `p` als Vielfaches: 1 ohne Königsschwert.
pub fn strike_factor(w: &World, v: &WorldValues, p: &Player) -> f64 {
    let sword = v.special.get(SWORD_STONE).filter(|_| is_held(w, p));
    sword.map_or(1.0, |d| d.damage_factor)
}
