//! Taverne (Port von `engine/sim/building_tavern.go`, B-116, Q30): Bei jedem Morgengrauen entstehen an jeder gebauten Taverne
//! Landstreicher, solange dort weniger als das Maximum stehen; sie sind an die Taverne gebunden (`anchor_x`) und wandern in
//! ihrem Radius (data/buildings.json › tavern.vagrants).

use crate::links::pure;
use crate::state::{World, WorldValues};
use crate::unit::hammer::spawn_vagrant_with;
use crate::world::values_room::values;

/// Go: `tavernDawn`: der Wirt bringt zum Morgengrauen Landstreicher. Der Wurf je Landstreicher steht vor `spawn_vagrant`.
pub fn tavern_dawn(w: &mut World) {
    if pure(w) {
        return;
    }
    let v = values(w);
    let Some(tavern) = v.buildings.get("tavern") else {
        return;
    };
    let vg = &tavern.vagrants;
    for si in 0..w.sites.len() {
        if w.sites[si].kind != "tavern" || w.sites[si].state != "built" {
            continue;
        }
        let sx = w.sites[si].x;
        // B-1558: je zerstörtem Lager gehört ein Landstreicher zur Taverne
        let max = if v.native_rules {
            vg.max.min(w.camps_gone.len() as i64)
        } else {
            vg.max
        };
        for _ in 0..vg.per_dawn {
            if vagrants_at(w, sx) >= max {
                break;
            }
            let x = sx + (w.rng.next() - 0.5) * vg.wander_units;
            spawn_vagrant_with(w, &v, sx, x);
        }
    }
}

/// B-1558: Gehört der Landstreicher `ti` zu einer Taverne (nur native Regeln)? Er kommt nur gegen den Preis mit.
pub fn of_tavern(w: &World, v: &WorldValues, anchor: f64) -> bool {
    v.native_rules && w.sites.iter().any(|s| s.kind == "tavern" && s.x == anchor)
}

/// Go: `vagrantsAt` zählt die Landstreicher, die an `x` gebunden sind (Camp oder Taverne).
pub fn vagrants_at(w: &World, x: f64) -> i64 {
    w.troops.iter().filter(|t| t.is_wild() && t.anchor_x == x).count() as i64
}

/// Go: `wanderRadius`: Landstreicher einer Taverne wandern im Radius der Taverne, alle anderen um ihr Camp.
pub fn wander_radius(w: &World, ti: usize) -> f64 {
    let v = values(w);
    let ax = w.troops[ti].anchor_x;
    if w.sites.iter().any(|s| s.kind == "tavern" && s.x == ax) {
        v.buildings.get("tavern").map_or(0.0, |b| b.vagrants.wander_units)
    } else {
        v.economy.recruit_camp.wander_units
    }
}
