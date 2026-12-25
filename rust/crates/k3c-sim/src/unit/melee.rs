//! Der Schritt der Krieger: zum Posten, dann zuschlagen (Port von `engine/sim/unit_warrior.go`, `warriorPost`, `stepWarrior`).

use k3c_data::troops::TroopData;

use super::aim::strike;
use super::escort::escort_post;
use super::spot::effect_x;
use super::{post, walk_to};
use crate::combat::squad_post;
use crate::economy::nearest;
use crate::enemies::BODY;
use crate::state::common::{apply_damage, outer_wall};
use crate::state::island_ref::IslandRef;
use crate::state::{World, WorldValues};

/// Go: `warriorPost`: innen vor der äußersten gebauten Mauer der Seite (das Tor, B-652); ohne Mauer wie ein
/// Bogenschütze ohne Mauer. `front` ist der Ort, von dem aus der Krieger am Posten zuschlägt: die Sperre selbst, damit
/// er Gegner trifft, die an ihr stehen (ohne Mauer der Posten).
pub fn warrior_post(w: &World, v: &WorldValues, side: f64) -> (f64, f64) {
    match outer_wall(w, side) {
        None => {
            let post = w.hub_x + side * 10.0;
            (post, post)
        }
        Some(wall) => {
            let units = v.troops.get("warrior").map_or(0.0, |t| t.post_units);
            (wall.x - side * units, wall.x)
        }
    }
}

/// Läuft zum Posten nach den Regeln vor B-1396; liefert den Ort, von dem aus der Krieger zuschlägt.
fn old_post(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize, dt: f64) -> f64 {
    let side = if w.troops[ti].anchor_x < w.hub_x { -1.0 } else { 1.0 };
    let (mut post, mut front) = warrior_post(w, v, side);
    if let Some(ex) = escort_post(w, v, isl, &w.troops[ti]) {
        (post, front) = (ex, ex); // Begleitschutz: der Krieger geht zum Endboss (unit_escort.go)
    } else if let Some(sx) = squad_post(w, v, &w.troops[ti]) {
        (post, front) = (sx, sx); // Angriff der Kampfvariante (combat.go)
    }
    let from = w.troops[ti].x;
    if walk_to(w, v, ti, post, dt) { front } else { from }
}

/// Go: `stepWarrior`: zum Posten, dann den nächsten Gegner in Reichweite schlagen. Gemessen wird wie bei Gegnern an
/// einer Mauer (Reichweite + Körper + 0.1, `buildingTargets`), am Posten von der Sperre aus, sonst von der eigenen
/// Position. Mit nativen Regeln steht er neben den anderen (`post`): Er schlägt zu, wen er selbst erreicht, sonst wen er
/// von der Front der Reihe aus erreicht.
pub fn step_warrior(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize, dt: f64) {
    let from = if v.native_rules {
        post::go(w, v, isl, ti, dt);
        [w.troops[ti].x, effect_x(&w.troops[ti])]
    } else {
        [old_post(w, v, isl, ti, dt); 2]
    };
    let t = &mut w.troops[ti];
    t.cooldown = (t.cooldown - dt).max(0.0);
    if t.cooldown > 0.0 {
        return;
    }
    let fallback = TroopData::default();
    let d = v.troops.get(t.data_kind()).unwrap_or(&fallback);
    let (range, damage, rate) = (d.range, d.damage, d.attacks_per_second);
    let damage = damage * crate::hermit::bonus::damage_factor(w); // RU62.10: Dojo
    let reach = range + BODY + 0.1;
    let target = if v.native_rules {
        strike(w, v, from, reach)
    } else {
        nearest(&w.enemies, |e| e.x, from[0], reach, |_| true).map(|ei| w.enemies[ei].id)
    };
    let Some(id) = target else {
        return;
    };
    apply_damage(w, id, damage);
    w.troops[ti].cooldown = 1.0 / rate;
}
