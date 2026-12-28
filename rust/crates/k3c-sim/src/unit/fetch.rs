//! B-1473: Landstreicher holen sich Münzen vom Boden und sind damit angeworben. Nur native Regeln.
use crate::building::tavern::of_tavern;
use crate::state::World;
use crate::state::WorldValues;

/// So weit sieht ein Landstreicher eine Münze (Ralf: zuerst eine halbe Bildschirmbreite, am 27.12. etwas mehr).
// ponytail: Konstante, nicht in data/: ein neues Feld in economy.json ändert die eingefrorenen Golden der Welt-Werte.
pub const FETCH_UNITS: f64 = 26.0;
/// B-1503: Zur Münze läuft er, statt zu schlendern (Vielfaches seines Schritts).
const RUSH: f64 = 2.0;
/// So nah liegt die Münze dann in der Hand.
const GRAB: f64 = 0.3;

/// Die Münze, zu der der Landstreicher `ti` läuft: die nächste, die kein anderer näher hat.
fn wanted(w: &World, v: &WorldValues, ti: usize) -> Option<usize> {
    let me = &w.troops[ti];
    let rank = |x: f64, t: &crate::state::Troop| ((t.x - x).abs(), t.id);
    let mine = |x: f64| {
        !w.troops
            .iter()
            .any(|t| t.is_wild() && t.id != me.id && !of_tavern(w, v, t.anchor_x) && rank(x, t) < rank(x, me))
    };
    (0..w.coins.len())
        // Fontänen-Münzen erst, wenn sie gelandet sind
        .filter(|&i| w.time >= w.coins[i].lands_at)
        .filter(|&i| (w.coins[i].x - me.x).abs() <= FETCH_UNITS && mine(w.coins[i].x))
        .min_by(|&a, &b| {
            let d = |i: usize| (w.coins[i].x - me.x).abs();
            d(a).total_cmp(&d(b))
        })
}

/// Ein Takt zur Münze; `false`, wenn keine da ist und der Landstreicher weiter wandert.
pub fn fetch_coin(w: &mut World, v: &WorldValues, ti: usize, dt: f64) -> bool {
    // vor der Gründung bleibt das Gold fürs Baustellenschild liegen
    if !v.native_rules || (w.unfounded && crate::island::founding::spare_gold(w, v) <= 0) {
        return false;
    }
    let Some(ci) = wanted(w, v, ti) else {
        return false;
    };
    let x = w.coins[ci].x;
    // der Werfer hebt sie nicht wieder auf, solange jemand kommt
    w.coins[ci].blocked_until = w.time + v.economy.drop_pickup_delay_seconds;
    if (w.troops[ti].x - x).abs() > GRAB {
        super::walk_to(w, v, ti, x, RUSH * dt);
        return true;
    }
    let coin = w.coins.remove(ci);
    crate::economy::pay::hire(w, v, ti, coin.blocked_player_id);
    true
}
