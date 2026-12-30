//! Wege der Leute: laufen, bummeln und der Schutzplatz bei Gefahr (Port von `engine/sim/unit_common.go`).

use super::ARRIVE;
use super::spot::{Duty, Key, beside};
use crate::state::common::approach;
use crate::state::{World, WorldValues};

/// Go: `wander`: um `center` herumlaufen; die zwei Würfe (Ziel, dann Wartezeit) stehen in dieser Reihenfolge.
pub fn wander(w: &mut World, v: &WorldValues, ti: usize, center: f64, radius: f64, dt: f64) {
    let weather = w.weather_speed; // RU62.5: Taifun bremst (sonst 1.0)
    let speed = v.troops.get(w.troops[ti].data_kind()).map_or(0.0, |d| d.speed) * 0.5 * weather;
    if v.native_rules {
        find_place(w, ti, center, radius);
        let t = &mut w.troops[ti];
        t.x = approach(t.x, t.target_x, speed, dt); // genau auf den Platz, sonst stünde er zu nah am nächsten
    } else if (w.troops[ti].target_x - center).abs() > radius {
        w.troops[ti].target_x = center;
    }
    let t = &mut w.troops[ti];
    if (t.x - t.target_x).abs() < ARRIVE {
        t.cooldown -= dt;
        if t.cooldown <= 0.0 {
            t.target_x = center + (w.rng.next() * 2.0 - 1.0) * radius;
            t.cooldown = 1.0 + w.rng.next() * 3.0;
        }
        return;
    }
    if !v.native_rules {
        t.x = approach(t.x, t.target_x, speed, dt);
    }
}

/// Legt das Ziel eines Bummelnden auf einen freien Platz (B-1396). Im Gedränge liegt der auch weiter außen als `radius`.
fn find_place(w: &mut World, ti: usize, center: f64, radius: f64) {
    let key = Key::at(Duty::Idle, center);
    let t = &mut w.troops[ti];
    if t.spot.key != key && (t.target_x - center).abs() > radius {
        t.target_x = center;
    }
    let want = t.target_x;
    let x = beside(w, ti, key, want, f64::INFINITY);
    w.troops[ti].target_x = x;
}

/// Go: `walkTo`: `true`, sobald die Truppe `x` erreicht hat.
pub fn walk_to(w: &mut World, v: &WorldValues, ti: usize, x: f64, dt: f64) -> bool {
    pace_to(w, v, ti, x, 1.0, dt)
}

/// `walk_to` mit dem Tempo mal `factor` (Flucht, `flee.rs`).
pub(super) fn pace_to(w: &mut World, v: &WorldValues, ti: usize, x: f64, factor: f64, dt: f64) -> bool {
    let weather = w.weather_speed; // RU62.5: Taifun bremst (sonst 1.0)
    let factor = factor * crate::building::drum_tower::pace(w, v, &w.troops[ti]); // B-1418
    let t = &mut w.troops[ti];
    t.x = approach(
        t.x,
        x,
        v.troops.get(t.data_kind()).map_or(0.0, |d| d.speed) * weather * factor,
        dt,
    );
    (t.x - x).abs() < ARRIVE
}

/// Go: `shelterX`: Schutzplatz bei Gefahr, über 5 Plätze um den Hub gestreut. Maßgeblich ist der Index der Truppe in
/// `w.troops`, nicht ihre Entity-ID: Neue Bauplätze oder andere Entities verschieben so keine Schutzplätze (B-260). Der
/// Platz wird beim ersten Aufruf je Gefahr gemerkt (`Troop::shelter`): Sterben andere Truppen oder kommen welche hinzu,
/// bleibt er bis zum Ende der Gefahr (B-605). Mit nativen Regeln stehen die Leute daneben (`flee::refuge`).
pub fn shelter_x(w: &mut World, ti: usize) -> f64 {
    let t = &mut w.troops[ti];
    if t.shelter == 0 {
        t.shelter = ti as i64 % 5 + 1;
    }
    w.hub_x + (t.shelter - 3) as f64
}
