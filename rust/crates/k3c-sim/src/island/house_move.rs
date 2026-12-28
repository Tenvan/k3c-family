//! Häuser hinstellen, umziehen und wegnehmen (B-1437, B-1448), nur native Regeln: Einmal je Sekunde bekommt jedes Haus der
//! Stufe den Ort aus `houses::layout`. Wer keinen hat, liegt in `World::parked`: nicht gezeichnet, kein Zahlziel, keine
//! Wirkung, aber mit Regal und Vorräten, bis wieder Platz ist. Häuser stehen immer fertig, ihre Stufe folgt der Hub-Stufe.

use serde_json::json;

use super::Island;
use super::houses::{SIDES, half_width, is_house, layout};
use crate::economy::refund_pending;
use crate::state::common::{event, sign};
use crate::state::{Site, World, WorldValues};
use crate::unit::jobs::release_job;
use crate::world::vals;

/// Die Häuser, an denen gerade ein Spieler zahlt: Sie ziehen erst danach um.
fn paid_at(w: &World) -> Vec<i64> {
    let key = |p: &crate::state::Player| {
        let (_, id) = p.pay_key.as_deref().filter(|_| p.pay_amount > 0)?.split_once(':')?;
        id.split('.').next()?.parse().ok()
    };
    w.players.iter().filter_map(key).collect()
}

/// Stellt die Häuser der Stufe an ihren Ort. Die Häuser, die dabei neu erscheinen, kommen als IDs zurück.
pub(crate) fn settle(w: &mut World) -> Vec<i64> {
    let v = vals(w);
    if !v.native_rules {
        return Vec::new();
    }
    let pinned = paid_at(w);
    let mut shown = Vec::new();
    for side in SIDES {
        for (id, x) in layout(w, side, &pinned) {
            match x {
                Some(x) => {
                    if unpark(w, id) {
                        shown.push(id);
                    }
                    move_to(w, &v, id, x);
                }
                None => park(w, id),
            }
        }
    }
    raise(w);
    shown
}

/// Nimmt das Haus aus der Stufe; Aufträge dorthin enden.
fn park(w: &mut World, id: i64) {
    let Some(si) = w.sites.iter().position(|s| s.id == id) else {
        return;
    };
    let bound = |t: &crate::state::Troop| t.job.as_ref().is_some_and(|j| j.site_id == id);
    for ti in 0..w.troops.len() {
        if bound(&w.troops[ti]) {
            release_job(w, ti);
        }
    }
    let s = w.sites.remove(si);
    w.parked.push(s);
}

/// Holt das Haus zurück, an seine alte Stelle in der Liste (nach ID); `true`, wenn es weg war.
fn unpark(w: &mut World, id: i64) -> bool {
    let Some(i) = w.parked.iter().position(|s| s.id == id) else {
        return false;
    };
    let s = w.parked.remove(i);
    let at = w.sites.iter().position(|o| o.id > id).unwrap_or(w.sites.len());
    w.sites.insert(at, s);
    true
}

/// Das Haus der Art `kind` auf der Seite von `x` (Index in `w.sites`), nur native Regeln.
pub(crate) fn house_on_side(w: &World, kind: &str, x: f64) -> Option<usize> {
    let side = sign(x - w.hub_x);
    let own = |s: &Site| s.kind == kind && !s.ruin && sign(s.x - w.hub_x) == side;
    let moves = vals(w).native_rules && is_house(kind);
    moves.then(|| w.sites.iter().position(own)).flatten()
}

/// Holt alle Häuser zurück (Laden: Der Spielstand findet jeden Platz in `World::sites`).
pub(crate) fn unpark_all(w: &mut World) {
    while let Some(id) = w.parked.first().map(|s| s.id) {
        unpark(w, id);
    }
}

/// Stellt das Haus an `x`: Landstreicher der Taverne ziehen mit, Bäume und Felsen darunter verschwinden.
fn move_to(w: &mut World, v: &WorldValues, id: i64, x: f64) {
    let Some(s) = w.site_mut(id) else {
        return;
    };
    let (from, kind) = (s.x, s.kind.clone());
    s.x = x;
    if kind == "tavern" && from != x {
        let guests = w.troops.iter_mut().filter(|t| t.is_wild() && t.anchor_x == from);
        guests.for_each(|t| t.anchor_x = x);
    }
    clear_ground(w, v, x, half_width(w, &kind));
}

/// Räumt Bäume und Felsen im Umkreis `half` um `x` weg. Angezahltes Gold kommt zurück, Aufträge daran enden.
fn clear_ground(w: &mut World, v: &WorldValues, x: f64, half: f64) {
    let under =
        |n: &crate::state::ResourceNode| !n.plant && (n.kind == "tree" || n.kind == "rock") && (n.x - x).abs() < half;
    let gone: Vec<i64> = w.nodes.iter().filter(|n| under(n)).map(|n| n.id).collect();
    for id in &gone {
        let key = format!("node:{id}");
        for pi in 0..w.players.len() {
            if w.players[pi].pay_key.as_deref() == Some(key.as_str()) {
                refund_pending(w, v, None, pi);
            }
        }
        for ti in 0..w.troops.len() {
            if w.troops[ti].job.as_ref().is_some_and(|j| j.node_id == *id) {
                release_job(w, ti);
            }
        }
    }
    if !gone.is_empty() {
        w.nodes.retain(|n| !gone.contains(&n.id));
    }
}

/// Häuser stehen fertig und unbeschädigt da, ihre Stufe und die der gekauften Baumschulen folgen der Hub-Stufe (B-1448).
pub(crate) fn raise(w: &mut World) {
    let v = vals(w);
    if !v.native_rules {
        return;
    }
    let hub_level = w.hub_level.max(1);
    for s in w.sites.iter_mut().chain(&mut w.parked) {
        let grown = s.kind == "nursery" && s.state == "built" && s.level.max(1) < hub_level;
        // B-1557: Die Kaserne baut man selbst aus; sie erscheint in Stufe 1 und behält ihre Stufe
        let own = s.kind == "barracks" && s.state == "built";
        if grown || (is_house(&s.kind) && !s.ruin && !own) {
            stand(s, &v, if s.kind == "barracks" { 1 } else { hub_level });
        }
    }
}

fn stand(s: &mut Site, v: &WorldValues, hub_level: i64) {
    let Some(b) = v.buildings.get(&s.kind) else {
        return;
    };
    let level = hub_level.min(b.levels.len() as i64);
    let hp = usize::try_from(level - 1).ok().and_then(|i| b.levels.get(i));
    if level > 0 {
        s.level = level;
    }
    s.max_hp = hp.map_or(b.hp, |l| l.hp);
    s.hp = s.max_hp;
    if s.state != "built" {
        s.state = "built".into();
    }
    s.build_progress = 1.0;
    s.worker_id = None;
    s.upgrade.clear();
    (s.paid_gold, s.upgrade_paid) = (0, 0);
}

/// Häuser aus Ruinen des Levels sind Kulisse (B-1448): Sie stehen nicht unter den Plätzen und wirken nicht.
pub(super) fn ruins_to_scenery(w: &mut World) {
    if vals(w).native_rules {
        let all = std::mem::take(&mut w.sites);
        (w.scenery, w.sites) = all.into_iter().partition(|s| s.ruin && is_house(&s.kind));
    }
}

/// Je Takt die Stufen der Häuser, einmal je Sekunde ihre Orte: Hub-Stufen, Mauern und Türme ändern sich.
pub(super) fn step_houses(isl: &mut Island, dt: f64) {
    // B-1469: vor der Gründung bleiben die Häuser beiseite
    for w in isl.stages.iter_mut().filter(|w| !w.unfounded) {
        raise(w);
        if w.time.floor() == (w.time - dt).floor() {
            continue;
        }
        for id in settle(w) {
            if let Some((kind, x)) = w.site(id).map(|s| (s.kind.clone(), s.x)) {
                w.events.push(event(
                    json!({"type": "built", "kind": kind, "x": crate::state::links::unit_x(x)}),
                ));
            }
        }
    }
}

#[cfg(test)]
#[path = "house_move_tests.rs"]
mod house_move_tests;

#[cfg(test)]
#[path = "house_save_tests.rs"]
mod house_save_tests;

#[cfg(test)]
#[path = "house_place_tests.rs"]
mod house_place_tests;
