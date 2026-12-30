//! Eigene Truppen (Port von `engine/sim/unit_common.go`, `units.ts`):
//!   - Landstreicher wandern um ihr Camp, bis ein Monarch sie mit einer Münze rekrutiert.
//!   - Bauern holen Bögen, bauen bezahlte Gebäude und holen markierte Ressourcen. Bei Gefahr bleiben sie in der Burg.
//!   - Bogenschützen besetzen Türme oder stehen hinter der äußersten Mauer und schießen automatisch.
//!
//! Zeiger auf Truppen sind Indizes (`ti`); die Werte (`v`) holt der Aufrufer einmal je Schritt (kein `values(w)` je
//! Truppe). Die Aufträge (`find_job` …) stehen in `jobs.rs`.

mod aim;
pub mod archer;
pub mod armor;
pub mod arrivals;
pub mod camp_guard;
pub(crate) mod camp_place;
mod cover;
pub mod escort;
pub mod fetch;
pub mod flee;
pub mod hammer;
pub mod jobs;
pub mod melee;
pub mod ninja;
mod post;
pub mod professions;
mod rest;
mod sally;
pub mod spot;
pub mod walk;
pub mod warrior;

#[cfg(test)]
mod aim_tests;
#[cfg(test)]
mod archer_tests;
#[cfg(test)]
mod arrivals_tests;
#[cfg(test)]
mod attack_work_tests;
#[cfg(test)]
mod belt_tests;
#[cfg(test)]
mod camp_guard_tests;
#[cfg(test)]
mod combo_tests;
#[cfg(test)]
mod common_tests;
#[cfg(test)]
mod cover_tests;
#[cfg(test)]
mod danger_tests;
#[cfg(test)]
mod disarm_tests;
#[cfg(test)]
mod equip_tests;
#[cfg(test)]
mod escort_tests;
#[cfg(test)]
mod felling_tests;
#[cfg(test)]
mod fetch_tests;
#[cfg(test)]
mod flee_tests;
#[cfg(test)]
mod hammer_tests;
#[cfg(test)]
mod hire_tests;
#[cfg(test)]
mod job_choice_tests;
#[cfg(test)]
mod march_tests;
#[cfg(test)]
mod professions_tests;
#[cfg(test)]
mod rest_tests;
#[cfg(test)]
mod sally_tests;
#[cfg(test)]
mod shelter_tests;
#[cfg(test)]
mod spot_ground_tests;
#[cfg(test)]
mod spot_long_tests;
#[cfg(test)]
mod spot_squad_tests;
#[cfg(test)]
mod spot_takt_tests;
#[cfg(test)]
mod spot_tests;
#[cfg(test)]
pub(crate) mod spot_testutil;
#[cfg(test)]
mod spot_work_tests;
#[cfg(test)]
mod warrior_tests;

use serde_json::json;

use crate::building::tavern::of_tavern;
use crate::economy::add_stock;
use crate::island::crew::stairs_of;
use crate::island::storage::carry_to_stock;
use crate::state::common::{danger_for, event};
use crate::state::island_ref::IslandRef;
use crate::state::links::{
    add_pool, build_progress_event, finish_upgrade, gather_of, gather_vein, is_vein, outpost_job, pure, repair,
    scatter_coins, upgrade_job, vagrants_at, values, wander_radius,
};
use crate::state::{Job, World, WorldValues};
use archer::step_archer;
use flee::flee;
use hammer::spawn_vagrant_with;
use jobs::{find_job, release_job};
use professions::{mine_factor, work_factor};
use spot::work_x;
pub use walk::{shelter_x, walk_to, wander};
use warrior::{fetch_weapon, step_warrior};

/// Go: `arrive`: so nah gilt ein Ziel als erreicht.
pub const ARRIVE: f64 = 0.3;

/// Go: `arrowSpeed`: Fluggeschwindigkeit der Pfeile.
pub const ARROW_SPEED: f64 = 25.0;

/// Go: `spawnVagrant`: legt einen Landstreicher an und gibt seinen Index in `w.troops` zurück.
pub fn spawn_vagrant(w: &mut World, camp_x: f64, x: f64) -> usize {
    let v = values(w);
    spawn_vagrant_with(w, &v, camp_x, x)
}

/// Go: `stepCamps`.
pub fn step_camps(w: &mut World, v: &WorldValues, dt: f64) {
    camp_guard::step_native_rules(w, v);
    let c = &v.economy.recruit_camp;
    if pure(w) || arrivals::per_day(v) > 0 {
        return; // B-1246: Nachwuchs je Tag statt nach Zeit (`arrivals`)
    }
    for ci in 0..w.camps.len() {
        let camp_x = w.camps[ci].x;
        if vagrants_at(w, camp_x) >= c.max_vagrants {
            w.camps[ci].respawn_in = c.respawn_seconds;
            continue;
        }
        w.camps[ci].respawn_in -= dt;
        if w.camps[ci].respawn_in <= 0.0 {
            let x = camp_x + (w.rng.next() - 0.5) * c.wander_units;
            spawn_vagrant_with(w, v, camp_x, x);
            w.camps[ci].respawn_in = c.respawn_seconds;
        }
    }
}

/// Go: `stepTroops`.
pub fn step_troops(w: &mut World, v: &WorldValues, mut isl: Option<&mut IslandRef>, dt: f64) {
    rest::choose(w, v, isl.as_deref());
    for ti in 0..w.troops.len() {
        if matches!(w.troops[ti].kind.as_str(), "warrior" | "archer") && armor::step_errand(w, v, ti, dt) {
            continue; // EQ1.1: auf dem Weg zum Rüstungsschmied; sein Platz in der Reihe bleibt frei
        }
        w.troops[ti].spot.live = false;
        let moves = w.troops[ti]
            .job
            .as_ref()
            .is_some_and(|j| stairs_of(&j.r#type).is_some());
        if moves && !w.troops[ti].serving() {
            jobs::to_stairs(w, v, ti, dt); // NW10.5: als Wache in die Tiefe
            spot::release(&mut w.troops[ti]);
            continue;
        }
        match w.troops[ti].kind.as_str() {
            crate::state::CITIZEN if w.troops[ti].wild => {
                let anchor = w.troops[ti].anchor_x;
                let radius = wander_radius(w, ti);
                // B-1558: Gäste der Taverne holen keine Münzen, sie wollen angeworben werden
                if of_tavern(w, v, anchor) || !fetch::fetch_coin(w, v, ti, dt) {
                    wander(w, v, ti, anchor, radius, dt);
                }
            }
            crate::state::CITIZEN => {
                flee::listen(w, v, ti);
                if !w.troops[ti].fleeing || !flee(w, v, ti, dt) {
                    step_peasant(w, v, ti, isl.as_deref_mut(), dt);
                }
            }
            "warrior" | "eliteWarrior" => step_warrior(w, v, isl.as_deref(), ti, dt),
            ninja::NINJA => ninja::step_ninja(w, v, isl.as_deref(), ti, dt),
            _ => step_archer(w, v, isl.as_deref(), ti, dt),
        }
        spot::release(&mut w.troops[ti]);
    }
}

/// Die Art des Auftrags, aus dem Text von Go einmal gelesen (kein Text-Vergleich je Zweig).
#[derive(Clone, Copy, PartialEq, Eq)]
enum JobKind {
    Fetch,
    Build,
    Repair,
    Gather,
    Carry,
    Haul,
    Stairs,
    Other,
}

fn job_kind(j: &Job) -> JobKind {
    match j.r#type.as_str() {
        "fetchBow" | "fetchSword" | "fetchHammer" | "pickup" => JobKind::Fetch,
        "build" => JobKind::Build,
        "repair" => JobKind::Repair,
        "gather" => JobKind::Gather,
        "carry" => JobKind::Carry,
        "haulWood" | "haulGold" => JobKind::Haul,
        t if stairs_of(t).is_some() => JobKind::Stairs,
        _ => JobKind::Other,
    }
}

/// Go: `stepPeasant`.
pub fn step_peasant(w: &mut World, v: &WorldValues, ti: usize, mut isl: Option<&mut IslandRef>, dt: f64) {
    let t = &mut w.troops[ti];
    if t.job.is_none() && t.carried.is_some() {
        t.job = t.carried.take(); // nach dem Bauauftrag das behaltene Material weitertragen
    }
    if w.troops[ti].job.is_none() {
        w.troops[ti].job = find_job(w, v, ti, isl.as_deref_mut());
    }
    let danger = danger_for(w, ti);
    // Bei Gefahr: Arbeit außerhalb der Mauern und Ausbauten liegen lassen und in die Burg.
    if danger && jobs::must_leave(w, v, ti) {
        release_job(w, ti);
    }
    if !danger {
        w.troops[ti].shelter = 0; // nächste Gefahr legt den Platz neu fest
    }
    let Some(kind) = w.troops[ti].job.as_ref().map(job_kind) else {
        if danger {
            flee::seek_shelter(w, v, ti, dt);
        } else if let Some(x) = rest::place(w, v, ti) {
            walk_to(w, v, ti, x, dt);
        } else {
            let hub_x = w.hub_x;
            wander(w, v, ti, hub_x, v.hub.home_radius_units, dt);
        }
        return;
    };
    match kind {
        JobKind::Fetch => fetch_weapon(w, v, ti, dt),
        JobKind::Build => build(w, v, ti, dt),
        JobKind::Repair => repair(w, v, ti, dt),
        JobKind::Gather => gather(w, v, ti, dt),
        JobKind::Carry => carry(w, v, ti, isl.as_deref(), dt),
        JobKind::Haul => crate::island::founding::haul(w, v, ti, dt),
        JobKind::Stairs => jobs::to_stairs(w, v, ti, dt),
        JobKind::Other => {}
    }
}

/// Go: `leaveOnDanger`: Sammeln, Reparatur, Ausbau, der Weg zur Treppe und jeder Auftrag an einem Vorposten (building_outpost.go) bleiben bei
/// Gefahr liegen.
pub fn leave_on_danger(w: &World, j: Option<&Job>) -> bool {
    j.is_some_and(|j| {
        let typ = j.r#type.as_str();
        typ == "gather"
            || typ == "repair"
            || typ == "haulWood"
            || typ == "haulGold"
            || stairs_of(typ).is_some()
            || upgrade_job(w, j)
            || outpost_job(w, j)
    })
}

/// Go: `build`.
fn build(w: &mut World, v: &WorldValues, ti: usize, dt: f64) {
    let Some(sid) = w.troops[ti].job.as_ref().map(|j| j.site_id) else {
        return;
    };
    let Some(site) = w.site(sid) else {
        w.troops[ti].job = None;
        return;
    };
    let upgrading = site.upgrade == "waitingWorker";
    if site.state != "waitingWorker" && !upgrading {
        w.troops[ti].job = None;
        return;
    }
    let site_x = site.x;
    if jobs::helper_leaves(w, v, ti, site) {
        w.troops[ti].job = None;
        return;
    }
    let sx = work_x(w, v.native_rules, ti, site_x);
    if !walk_to(w, v, ti, sx, dt) {
        return;
    }
    let Some(site) = w.site(sid) else {
        return;
    };
    let fallback = Default::default();
    let b = v.buildings.get(site.kind.as_str()).unwrap_or(&fallback);
    let seconds = jobs::build_time(w, v, site);
    let before = site.build_progress;
    let hp = b.hp;
    let progress = before + dt * work_factor(w, v, ti, "builder") / seconds.max(0.1);
    if let Some(s) = w.site_mut(sid) {
        s.build_progress = progress;
    }
    build_progress_event(w, sid, before);
    if progress >= 1.0 && upgrading {
        finish_upgrade(w, sid);
        w.troops[ti].job = None;
    } else if progress >= 1.0 && crate::building::rubble::finish_build(w, sid, hp) {
        w.troops[ti].job = None;
    }
}

/// Go: `gather`.
fn gather(w: &mut World, v: &WorldValues, ti: usize, dt: f64) {
    let Some(nid) = w.troops[ti].job.as_ref().map(|j| j.node_id) else {
        return;
    };
    let Some(node) = w.node(nid) else {
        w.troops[ti].job = None;
        return;
    };
    let nx = work_x(w, v.native_rules, ti, node.x);
    if !walk_to(w, v, ti, nx, dt) {
        return;
    }
    let Some(node) = w.node(nid) else {
        return;
    };
    let fallback = Default::default(); // unbekannte Art: Nullwerte wie Gos Map-Zugriff
    let g = gather_of(v, &node.kind).unwrap_or(&fallback);
    let mine = dt * mine_factor(w, v, ti, &g.resource);
    if is_vein(v, node) {
        gather_vein(&mut w.troops[ti], g, mine);
        return;
    }
    let progress = node.progress + mine / g.work_seconds;
    if let Some(n) = w.node_mut(nid) {
        n.progress = progress;
    }
    if progress < 1.0 {
        return;
    }
    let Some(i) = w.nodes.iter().position(|n| n.id == nid) else {
        return;
    };
    let mut node = w.nodes.remove(i);
    node.gone = true;
    if node.kind == "tree" && !node.plant {
        // Holzfällen bringt Gold (B-952)
        let tg = v.economy.tree_gold;
        let coins = w.rng.int(tg[0], tg[1]);
        scatter_coins(w, node.x, coins);
    }
    w.troops[ti].job = Some(Job {
        r#type: "carry".into(),
        resource: g.resource.clone(), // einmal je gefälltem Baum oder Stein
        amount: crate::building::nile_gauge::harvest(w, v, node.plant, g.amount),
        ..Job::default()
    });
}

/// Go: `carry`.
fn carry(w: &mut World, v: &WorldValues, ti: usize, isl: Option<&IslandRef>, dt: f64) {
    if isl.is_some() {
        carry_to_stock(w, v, ti, isl, dt);
        return;
    }
    let hub_x = w.hub_x;
    let there = if danger_for(w, ti) {
        flee::run_home(w, v, ti, hub_x, dt)
    } else {
        walk_to(w, v, ti, hub_x, dt)
    };
    if !there {
        return;
    }
    let Some(job) = w.troops[ti].job.take() else {
        return;
    };
    add_stock(w, v, isl, &job.resource, job.amount);
    w.events.push(event(
        json!({"type": "gathered", "resource": job.resource, "amount": job.amount}),
    ));
    gather_pressure(w);
}

/// Go: `gatherPressure` erhöht den Aggressionspool je vollständig abgegebenem Sammel-Auftrag.
pub(crate) fn gather_pressure(w: &mut World) {
    let percent = w.biome.cycle.percent_per_gather;
    add_pool(w, percent);
}

#[cfg(test)]
#[path = "night_work_tests.rs"]
mod night_work_tests;
