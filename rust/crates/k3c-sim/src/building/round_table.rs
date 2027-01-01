//! Tafelrunde (B-1418, Britannien) und was alle Helden gemeinsam haben: `Troop::hero` nennt den Bau, der ihn zum Helden
//! gemacht hat; dessen Werte gelten für seine Lebenspunkte und seinen Schaden. Fällt er, ist er kein Held mehr (`lose_layer`).

use serde_json::json;

use super::special::{ROUND_TABLE, TEA_HOUSE};
use crate::combat::is_soldier;
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::special::SpecialData;
use crate::state::{Troop, World, WorldValues};
use crate::unit::ninja::NINJA;

/// Die Bauten, die Helden machen, in der Reihenfolge von `SpecialState::heroes_elsewhere`.
pub const HERO_KINDS: [&str; 2] = [TEA_HOUSE, ROUND_TABLE];

/// Lebende Helden des Baus in dieser Stufe.
pub fn heroes_here(w: &World, kind: &str) -> i64 {
    w.troops.iter().filter(|t| t.hero == kind).count() as i64
}

/// Lebende Helden des Baus auf der ganzen Insel.
pub(super) fn heroes(w: &World, kind: &str) -> i64 {
    let i = HERO_KINDS.iter().position(|k| *k == kind);
    heroes_here(w, kind) + i.map_or(0, |i| w.special.heroes_elsewhere[i])
}

/// Der freie Krieger, der der Burg am nächsten ist.
fn candidate(w: &World) -> Option<usize> {
    let free = |t: &Troop| is_soldier(t) && t.kind != NINJA && t.hero.is_empty() && !t.shield_fetch && t.job.is_none();
    let away = |ti: usize| (w.troops[ti].x - w.hub_x).abs();
    let all = (0..w.troops.len()).filter(|&ti| free(&w.troops[ti]));
    all.min_by(|&a, &b| away(a).total_cmp(&away(b)))
}

pub(super) fn is_open(w: &World, d: &SpecialData) -> bool {
    heroes(w, ROUND_TABLE) < d.heroes && candidate(w).is_some()
}

/// Ein Krieger bekommt seinen Platz an der Tafel.
pub(super) fn seat(w: &mut World, v: &WorldValues) {
    let Some(ti) = candidate(w) else {
        return;
    };
    let t = &mut w.troops[ti];
    t.hero = ROUND_TABLE.into();
    t.max_hp *= hp_factor(v, t);
    t.hp = t.max_hp;
    let ev = json!({"troop": t.id, "hero": ROUND_TABLE, "x": unit_x(t.x)});
    emit(w, "heroJoined", event(ev));
}

/// Lebenspunkte von `t` als Vielfaches seiner Figur: 1, wenn er kein Held ist.
pub fn hp_factor(v: &WorldValues, t: &Troop) -> f64 {
    v.special.get(&t.hero).map_or(1.0, |d| d.hp_factor)
}

/// Schaden von `t` als Vielfaches seiner Figur. An der Tafelrunde gibt jeder andere Held in der Stufe etwas dazu.
pub fn damage_factor(w: &World, v: &WorldValues, t: &Troop) -> f64 {
    if t.hero.is_empty() {
        return 1.0; // fast alle: kein Zählen
    }
    let Some(d) = v.special.get(&t.hero) else {
        return 1.0;
    };
    let others = if d.hero_bonus > 0.0 {
        heroes_here(w, &t.hero) - 1
    } else {
        0
    };
    d.damage_factor * (1.0 + d.hero_bonus * others as f64)
}
