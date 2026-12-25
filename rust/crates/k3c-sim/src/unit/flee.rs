//! Flucht der Bürger (Port von `engine/sim/unit_flee.go`, docs/rules/kampf.md § 4, B-928): Ein getroffener Bürger lässt
//! seine Arbeit liegen und läuft zum Schutzplatz an der Burg, ohne Statusverlust. Er arbeitet wieder, sobald er dort ist
//! und kein Gegner in Hörweite ist. Mit nativen Regeln läuft er um `fleeSpeedFactor` schneller (B-1420, 🧑 2026-12-24), ebenso,
//! wer bei Gefahr zum Schutzplatz geht oder seine Last in die Burg trägt, solange ein Feind in Hörweite ist.

use super::jobs::release_job;
use super::shelter_x;
use super::spot::{Duty, Key, beside};
use super::walk::pace_to;
use crate::state::{World, WorldValues};

/// Go: `enemyWithin`: Steht ein lebender Gegner höchstens `dist` Units von `x` entfernt (Wachen eines Lagers zählen mit)?
pub fn enemy_within(w: &World, x: f64, dist: f64) -> bool {
    w.enemies.iter().any(|e| e.hp > 0.0 && (e.x - x).abs() <= dist)
}

/// Ein Feind in Hörweite bleibt nah, bis er so viele Units weiter weg ist: Gefahr (`danger_for`), Tempo und Bild flackern an
/// der Grenze nicht.
pub const NEAR_REST: f64 = 2.0;

/// Merkt sich je Takt, ob dem Bürger `ti` ein Feind nah ist (`Troop::near_foe`); das Bild liest dieselbe Angabe.
pub(super) fn listen(w: &mut World, v: &WorldValues, ti: usize) {
    if !v.native_rules {
        return;
    }
    let hearing = v.troops.get("peasant").map_or(0.0, |t| t.fetch_enemy_distance);
    let rest = if w.troops[ti].near_foe { NEAR_REST } else { 0.0 };
    w.troops[ti].near_foe = enemy_within(w, w.troops[ti].x, hearing + rest);
}

/// Hört der Bürger `ti` einen Feind: in Hörweite `near` oder, einmal gehört, bis `NEAR_REST` weiter? Dann holt er nichts.
pub(super) fn hears_foe(w: &World, ti: usize, near: f64) -> bool {
    let t = &w.troops[ti];
    t.near_foe || enemy_within(w, t.x, near)
}

/// Tempo-Faktor eines Bürgers, der davonläuft.
fn haste(v: &WorldValues) -> f64 {
    let factor = v.troops.get("peasant").map_or(0.0, |t| t.flee_speed_factor);
    if v.native_rules && factor > 0.0 { factor } else { 1.0 }
}

/// Bei Gefahr in die Burg nach `x`: vor einem nahen Feind laufend, sonst im normalen Tempo; `true`, sobald er dort ist.
pub(crate) fn run_home(w: &mut World, v: &WorldValues, ti: usize, x: f64, dt: f64) -> bool {
    let factor = if w.troops[ti].near_foe { haste(v) } else { 1.0 };
    pace_to(w, v, ti, x, factor, dt)
}

/// Der Schutzplatz (`shelter_x`), mit nativen Regeln der nächste freie daneben (B-1396).
fn refuge(w: &mut World, v: &WorldValues, ti: usize) -> f64 {
    let x = shelter_x(w, ti);
    if v.native_rules {
        beside(w, ti, Key::new(Duty::Shelter), x, f64::INFINITY)
    } else {
        x
    }
}

/// Bei Gefahr ohne Auftrag zum Schutzplatz.
pub(super) fn seek_shelter(w: &mut World, v: &WorldValues, ti: usize, dt: f64) {
    let x = refuge(w, v, ti);
    run_home(w, v, ti, x, dt);
}

/// Go: `flee` läuft zum Schutzplatz; `true`, solange der Bürger noch flieht (der Aufrufer macht dann nichts weiter).
pub fn flee(w: &mut World, v: &WorldValues, ti: usize, dt: f64) -> bool {
    // getragenes Material bleibt beim Bauern, er trägt es nach der Flucht weiter
    if w.troops[ti].job.as_ref().is_none_or(|j| j.r#type != "carry") {
        release_job(w, ti);
    }
    let x = refuge(w, v, ti);
    let near = v.troops.get("peasant").map_or(0.0, |t| t.fetch_enemy_distance);
    if pace_to(w, v, ti, x, haste(v), dt) && !enemy_within(w, w.troops[ti].x, near) {
        let t = &mut w.troops[ti];
        t.fleeing = false;
        t.shelter = 0;
        return false;
    }
    true
}
