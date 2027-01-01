//! Teehaus (B-1418, Sengoku): Rastende am Heilplatz heilen schneller, und am Morgen kommt ein wandernder Meister, der gegen
//! Münzen als Held bleibt (`round_table` hält, was allen Helden gemeinsam ist).

use serde_json::json;

use super::round_table::heroes;
use super::special::{TEA_HOUSE, standing};
use crate::events::{emit, unit_x};
use crate::state::common::event;
use crate::state::{World, WorldValues};
use crate::unit::jobs::make_fighter;
use crate::unit::spawn_vagrant;

pub(super) fn step(w: &mut World, v: &WorldValues, dt: f64) {
    let Some((x, d)) = standing(w, v, TEA_HOUSE) else {
        return;
    };
    rest(w, v, d.rest_factor, dt);
    let due = w.cycle.phase == "dawn" && w.cycle.day >= w.special.guest_day;
    if due && !w.special.guest && heroes(w, TEA_HOUSE) < d.heroes {
        w.special.guest = true;
        emit(w, "masterArrived", event(json!({"x": unit_x(x)})));
    }
}

/// Der Zuschlag zur Heilung des Heilplatzes (`healer::step_healing`), nur für Rastende.
fn rest(w: &mut World, v: &WorldValues, factor: f64, dt: f64) {
    let Some(heal) = v.buildings.get("healer").map(|b| &b.heal) else {
        return;
    };
    let extra = heal.hp_per_second * (factor - 1.0).max(0.0) * dt;
    let World { sites, troops, .. } = w;
    for t in troops.iter_mut().filter(|t| t.resting && t.hp < t.max_hp) {
        let near = |s: &crate::state::Site| (s.x - t.x).abs() <= heal.radius_units;
        if sites
            .iter()
            .any(|s| s.kind == "healer" && s.state == "built" && near(s))
        {
            t.hp = t.max_hp.min(t.hp + extra);
        }
    }
}

/// Der wartende Meister bleibt.
pub(super) fn hire(w: &mut World, v: &WorldValues, x: f64) {
    let hub = w.hub_x;
    let ti = spawn_vagrant(w, hub, x);
    w.troops[ti].hero = TEA_HOUSE.into();
    make_fighter(w, ti, "warrior");
    w.special.guest = false;
    w.special.guest_day = w.cycle.day + v.special.get(TEA_HOUSE).map_or(1, |d| d.every_days);
    let id = w.troops[ti].id;
    emit(
        w,
        "heroJoined",
        event(json!({"troop": id, "hero": TEA_HOUSE, "x": unit_x(x)})),
    );
}
