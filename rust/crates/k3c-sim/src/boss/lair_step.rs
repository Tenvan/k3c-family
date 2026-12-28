//! B-1544: Der Endboss wehrt sich. Wurde er getroffen und erreicht keinen, geht er auf den nächsten Angreifer zu, aber nie
//! weiter als `triggerUnits` von seinem Bau weg; ohne Angreifer kehrt er zurück. Nur native Regeln.

use crate::boss::endboss::lair_x;
use crate::state::{World, WorldValues};

/// Ein Schritt für den Endboss am Bau; `false`: `ei` ist keiner (dann gilt die normale Bewegung).
pub(crate) fn step_lair_boss(w: &mut World, v: &WorldValues, ei: usize, has_target: bool, dt: f64) -> bool {
    let e = &w.enemies[ei];
    let Some(b) = w
        .lair_boss
        .as_ref()
        .filter(|b| v.native_rules && e.boss && b.id == e.kind)
    else {
        return false;
    };
    let Some(lair) = lair_x(w) else {
        return false;
    };
    if has_target {
        return true;
    }
    let near = |x: f64| (x - lair).abs() <= b.lair.trigger_units;
    let players = w.players.iter().filter(|p| p.crown.is_none()).map(|p| p.x);
    let troops = w
        .troops
        .iter()
        .filter(|t| !t.is_wild() && t.kind != "peasant")
        .map(|t| t.x);
    let goal = (e.hp < e.max_hp)
        .then(|| {
            players
                .chain(troops)
                .filter(|x| near(*x))
                .min_by(|a, c| (a - e.x).abs().total_cmp(&(c - e.x).abs()))
        })
        .flatten()
        .unwrap_or(lair);
    let step = e.speed() * w.weather_speed * dt;
    let e = &mut w.enemies[ei];
    let d = goal - e.x;
    e.x += d.signum() * d.abs().min(step);
    true
}
