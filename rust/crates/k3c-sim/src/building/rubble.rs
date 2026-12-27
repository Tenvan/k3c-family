//! B-1513: Eine eingerissene Mauer bleibt als Ruine stehen und kommt zum halben Preis ihrer Stufe wieder (native Regeln).

use crate::events::unit_x;
use crate::state::common::event;
use crate::state::{World, WorldValues};
use k3c_data::buildings::{BuildingData, Cost};
use serde_json::json;

/// Stufe, die der zerstörte Platz als Ruine behält; `0`: keine Ruine.
pub fn fallen_level(v: &WorldValues, level: i64, fallen: i64, was_built: bool, kind: &str) -> i64 {
    if !v.native_rules || kind != "wall" {
        return 0;
    }
    if was_built { level.max(1) } else { fallen }
}

/// Halber Preis der Stufe `level`, je Gut aufgerundet.
pub fn rebuild_cost(v: &WorldValues, kind: &str, level: i64) -> Cost {
    v.buildings
        .get(kind)
        .map_or_else(Cost::default, |b| half_price(b, level))
}

/// `rebuild_cost` für die Gebäudewerte `b` (auch die Anzeige).
pub fn half_price(b: &BuildingData, level: i64) -> Cost {
    let upgrade = usize::try_from(level - 1)
        .ok()
        .filter(|i| *i > 0)
        .and_then(|i| b.levels.get(i));
    let c = upgrade.map_or(&b.cost, |l| &l.cost);
    let half = |n: i64| (n + 1) / 2;
    Cost {
        gold: half(c.gold),
        wood: half(c.wood),
        stone: half(c.stone),
        copper: half(c.copper),
        iron: half(c.iron),
        crystal: half(c.crystal),
    }
}

/// Der Platz `sid` ist fertig gebaut (`hp` für Stufe 1); aus einer Ruine kommt die alte Stufe wieder.
pub fn finish_build(w: &mut World, sid: i64, hp: f64) -> bool {
    let v = crate::world::vals(w);
    let Some(s) = w.site_mut(sid) else {
        return false;
    };
    let level = std::mem::take(&mut s.fallen);
    let old = v
        .buildings
        .get(&s.kind)
        .and_then(|b| b.levels.get(usize::try_from(level - 1).unwrap_or(0)));
    let hp = match old {
        Some(l) if level > 1 => l.hp,
        _ => hp,
    };
    if level > 1 {
        s.level = level;
    }
    s.state = "built".into();
    s.build_progress = 1.0;
    s.hp = hp;
    s.max_hp = hp;
    s.worker_id = None;
    let (kind, x) = (s.kind.clone(), s.x); // einmal je gebautem Platz
    w.events
        .push(event(json!({"type": "built", "kind": kind, "x": unit_x(x)})));
    true
}

#[cfg(test)]
#[path = "rubble_tests.rs"]
mod rubble_tests;
