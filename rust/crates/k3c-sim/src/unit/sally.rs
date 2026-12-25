//! Gegenfeuer (NW10.3, B-1398), nur native Regeln: Beschießt ein Fernkämpfer die Mauer von weiter weg, als die Schützen vom
//! Posten reichen, treten sie kurz davor und kehren danach zurück. Steht ein Nahkämpfer vor der Mauer, bleiben sie drinnen.

use super::aim::is_target;
use super::archer::archer_reach;
use super::post::ARCHERS;
use super::spot::{Duty, Key, Row};
use crate::combat::{is_soldier, troop_side};
use crate::state::common::outer_wall;
use crate::state::{Troop, World, WorldValues};

/// Die Reihe des Schützen `t` vor der äußersten Mauer seiner Seite; `None`: Er bleibt am Posten. Die ersten zwei finden vor
/// der Mauer Platz, die übrigen dahinter; alle wirken von `folk.sallyFrontUnits` vor der Mauer aus.
pub(super) fn sally(w: &World, v: &WorldValues, t: &Troop) -> Option<Row> {
    let f = &v.folk;
    if f.sally_units <= 0.0 || is_soldier(t) || t.group != 0 || t.tower_id.is_some() {
        return None;
    }
    let side = troop_side(w, t);
    let wall = outer_wall(w, side)?.x;
    let out = t.spot.key.duty == Duty::Sally;
    let hold = if out { f.sally_hold_units } else { 0.0 };
    let reach = archer_reach(w, v, t);
    let mut called = false;
    for e in w.enemies.iter().filter(|e| e.hp > 0.0 && !e.fleeing) {
        let d = (e.x - wall) * side; // so weit vor der Mauer
        if !e.has("ranged") {
            if d.abs() < f.sally_safe_units {
                return None;
            }
        } else if is_target(w, v, e) {
            // wer draußen ist, kehrt erst um, wenn das Ziel `hold` Units weiter weg oder näher ist
            called |= d <= f.sally_front_units + reach + hold && d > reach - ARCHERS - hold;
        }
    }
    called.then(|| Row {
        key: Key {
            back: -side,
            ..Key::new(Duty::Sally)
        },
        base: wall,
        start: -f.sally_units,
        front: wall + side * f.sally_front_units,
    })
}
