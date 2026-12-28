//! Leute gehen dorthin, wo Arbeit wartet (B-1392, materialien-gebaeude.md § 1): Neue Leute gibt es nur an der Oberfläche.
//! Wartet in einer anderen Stufe Arbeit, geht ein freier Handwerker (`Troop::hammer`) oder Bergmann über die gebauten
//! Treppen dorthin. Arbeit ist, was die Leute dort sofort annähmen: markierte Knoten und Adern, dazu für Handwerker
//! bezahlte Bauplätze. Bürger ohne Gürtel und Beruf können nichts davon (`jobs::may_gather`) und bleiben.
//!
//! Zuteilung einmal je Sekunde, ohne Zufall: Die Stufe mit der meisten offenen Arbeit zuerst, bei Gleichstand die obere;
//! die Leute kommen aus der obersten Stufe mit Überschuss. Eine Stufe gibt nur ab, was über ihre eigene offene Arbeit
//! hinausgeht, und nie ihren letzten Handwerker: Adern sind unendlich, sonst baute oben niemand mehr.
//! Kein Pendeln: Unter Tage geht erst wieder, wer `REST_SECONDS` lang nichts zu tun hatte, und nur zu Arbeit.
//! Wie bei der Besorgung (`errand`) ist der Auftrag flüchtig und ohne native Regeln gibt es ihn nicht.

use super::Island;
use super::errand::{ASCEND, built_stairs, place, take};
use super::storage::resource_full;
use crate::state::common::{danger_for, is_worker, way_clear};
use crate::state::links::{each_site, gather_of};
use crate::state::{Job, Troop, World, WorldValues};
use crate::unit::flee::enemy_within;
use crate::world::vein::{vein_blocked, vein_cap, vein_workers};

/// Aufträge zum Wechsel der Stufe; `site_id` ist der Index der Zielstufe, `amount` 1 heißt: an der Treppe angekommen.
pub const MOVE_DOWN: &str = "moveDown";
pub const MOVE_UP: &str = "moveUp";

/// So lange (Sekunden) hatte unter Tage jemand nichts zu tun, bevor er die Stufe wieder wechselt.
pub const REST_SECONDS: f64 = 30.0;

/// Die Treppe, zu der ein Auftrag führt; `None`, wenn er keiner zur Treppe ist.
pub fn stairs_of(job: &str) -> Option<&'static str> {
    match job {
        ASCEND | MOVE_UP => Some("stairsUp"),
        MOVE_DOWN => Some("stairsDown"),
        _ => None,
    }
}

/// Offene Arbeit und Überschuss einer Stufe.
#[derive(Default)]
struct Crew {
    /// Freie Plätze an markierten Knoten und wartende Bauplätze, für die in der Stufe niemand frei ist.
    dig: i64,
    build: i64,
    /// Indizes derer, die gehen können; der nächste steht hinten.
    miners: Vec<usize>,
    crafts: Vec<usize>,
}

/// Kann bauen (Handwerker) oder wenigstens abbauen (Bergmann) und ist an kein Gebäude gebunden.
pub(super) fn skilled(t: &Troop) -> bool {
    t.serving() && (t.hammer || t.profession == "miner") && t.work_site == 0 && t.errand_from == 0
}

fn idle(t: &Troop) -> bool {
    skilled(t) && t.job.is_none() && t.carried.is_none() && !t.fleeing
}

/// Freie Plätze an markierten Knoten, höchstens `cap` (mehr Leute gibt es nicht).
fn open_digs(w: &World, v: &WorldValues, cap: i64) -> i64 {
    let view = w.island_ref_view();
    let mut n = 0;
    for node in w.nodes.iter().filter(|n| n.marked && !n.gone) {
        if n >= cap {
            break;
        }
        let Some(g) = gather_of(v, &node.kind) else {
            continue;
        };
        let free = match v.economy.veins.get(&node.kind) {
            Some(vein) if !vein_blocked(w, v, node) => (vein_cap(v, vein) - vein_workers(w, node)).max(0),
            Some(_) => 0,
            None => i64::from(!is_worker(w, node.worker_id)),
        };
        if free > 0 && !resource_full(w, v, view.as_ref(), &g.resource) && way_clear(w, w.hub_x, node.x) {
            n += free;
        }
    }
    n.min(cap)
}

/// Bezahlte Bauplätze und Ausbauten, die auf einen Handwerker warten.
fn open_builds(w: &World) -> i64 {
    let mut n = 0;
    each_site(w, &mut |s| {
        let waiting = s.state == "waitingWorker" || s.upgrade == "waitingWorker";
        n += i64::from(waiting && !is_worker(w, s.worker_id) && way_clear(w, w.hub_x, s.x));
    });
    n
}

impl Crew {
    /// Arbeit und Leute der Stufe `w`; `cap` ist die Zahl der freien Leute der Insel.
    fn of(w: &World, v: &WorldValues, cap: i64) -> Self {
        let free: Vec<usize> = (0..w.troops.len()).filter(|&ti| idle(&w.troops[ti])).collect();
        let (crafts, miners): (Vec<usize>, Vec<usize>) = free.into_iter().partition(|&ti| w.troops[ti].hammer);
        let (have_c, have_m) = (crafts.len() as i64, miners.len() as i64);
        let (digs, builds) = (open_digs(w, v, cap), open_builds(w));
        let left = (digs - have_m).max(0); // was die Bergleute übrig lassen
        let stays = |t: &&Troop| skilled(t) && t.hammer && target(t).is_none();
        let tools = w.troops.iter().filter(stays).count() as i64;
        let ready = |list: Vec<usize>, spare: i64| -> Vec<usize> {
            let can_go = |ti: &usize| w.troops[*ti].errand_wait <= 0.0 && !danger_for(w, *ti);
            let mut out: Vec<usize> = list.into_iter().filter(can_go).collect();
            out.truncate(usize::try_from(spare).unwrap_or(0));
            out.reverse();
            out
        };
        Self {
            dig: (left - (have_c - builds).max(0)).max(0),
            build: (builds - have_c).max(0),
            miners: ready(miners, have_m - digs),
            crafts: ready(crafts, (have_c - builds - left).min(tools - 1)),
        }
    }

    /// Jemand kommt: eine offene Arbeit weniger.
    fn fill(&mut self, hammer: bool) {
        if hammer && self.build > 0 {
            self.build -= 1;
        } else if self.dig > 0 {
            self.dig -= 1;
        }
    }
}

/// Führt eine lückenlose Kette gebauter Treppen von der Stufe `from` zur Stufe `to`?
pub(super) fn reachable(isl: &Island, from: usize, to: usize) -> bool {
    let (lo, hi) = (from.min(to), from.max(to));
    let joined = |k: usize| isl.stages[k + 1].biome.depth == isl.stages[k].biome.depth + 1;
    (lo..hi).all(|k| {
        let stairs = if from < to {
            built_stairs(&isl.stages[k], "stairsDown")
        } else {
            built_stairs(&isl.stages[k + 1], "stairsUp")
        };
        joined(k) && stairs.is_some()
    })
}

/// Die Stufe mit der meisten offenen Arbeit, bei Gleichstand die obere.
fn neediest(crews: &[Crew]) -> Option<usize> {
    let mut best: Option<(usize, i64)> = None;
    for (i, c) in crews.iter().enumerate() {
        let n = c.dig + c.build;
        if n > 0 && best.is_none_or(|(_, b)| n > b) {
            best = Some((i, n));
        }
    }
    best.map(|(i, _)| i)
}

/// Verteilt die freien Leute; siehe Modul.
fn assign(isl: &mut Island, v: &WorldValues) {
    let free = |w: &World| w.troops.iter().filter(|t| idle(t)).count() as i64;
    let cap: i64 = isl.stages.iter().map(free).sum();
    if cap == 0 {
        return;
    }
    let mut crews: Vec<Crew> = isl.stages.iter().map(|w| Crew::of(w, v, cap)).collect();
    for t in isl.stages.iter().flat_map(|w| &w.troops).filter(|t| t.serving()) {
        if let Some(c) = target(t).and_then(|to| crews.get_mut(to)) {
            c.fill(t.hammer); // schon unterwegs dorthin
        }
    }
    while let Some(to) = neediest(&crews) {
        let digs = crews[to].dig > 0;
        let from = (0..crews.len()).find(|&i| {
            let any = !crews[i].crafts.is_empty() || (digs && !crews[i].miners.is_empty());
            i != to && any && reachable(isl, i, to)
        });
        let Some(from) = from else {
            (crews[to].dig, crews[to].build) = (0, 0); // dorthin kann niemand
            continue;
        };
        let miner = if digs { crews[from].miners.pop() } else { None };
        let Some(ti) = miner.or_else(|| crews[from].crafts.pop()) else {
            return;
        };
        crews[to].fill(miner.is_none());
        isl.stages[from].troops[ti].job = Some(Job {
            r#type: if from < to { MOVE_DOWN } else { MOVE_UP }.into(),
            site_id: to as i64,
            ..Job::default()
        });
    }
}

/// Die Zielstufe dessen, der gerade die Stufe wechselt.
pub(super) fn target(t: &Troop) -> Option<usize> {
    let job = t
        .job
        .as_ref()
        .filter(|j| j.r#type == MOVE_DOWN || j.r#type == MOVE_UP)?;
    usize::try_from(job.site_id).ok()
}

/// Wer an der Treppe steht, wechselt die Stufe. Gibt es dort nichts mehr zu tun, lässt er es; ist ein Gegner am Ausgang,
/// wartet er.
fn cross(isl: &mut Island, v: &WorldValues) {
    let near = v.troops.get("peasant").map_or(0.0, |t| t.fetch_enemy_distance);
    let mut moved: Vec<(usize, f64, Troop)> = Vec::new();
    for i in 0..isl.stages.len() {
        let mut ti = 0;
        while ti < isl.stages[i].troops.len() {
            let t = &isl.stages[i].troops[ti];
            let at_stairs = t.job.as_ref().is_some_and(|j| j.amount == 1);
            let Some(to) = target(t).filter(|_| at_stairs) else {
                ti += 1;
                continue;
            };
            let open = |w: &World| open_digs(w, v, 1) > 0 || (t.hammer && open_builds(w) > 0);
            let Some(w) = isl.stages.get(to).filter(|_| to != i && reachable(isl, i, to)) else {
                isl.stages[i].troops[ti].job = None;
                continue;
            };
            let exit = built_stairs(w, if i < to { "stairsUp" } else { "stairsDown" }).unwrap_or(w.hub_x);
            let guard = !t.serving(); // NW10.5: Die Wache geht auch ohne offene Arbeit und zu Gegnern am Ausgang
            if !guard && enemy_within(w, exit, near) {
                ti += 1;
            } else if guard || open(w) {
                moved.push((to, exit, take(&mut isl.stages[i], ti)));
            } else {
                isl.stages[i].troops[ti].job = None;
            }
        }
    }
    for (to, exit, t) in moved {
        place(&mut isl.stages[to], t, exit, 0);
        if let Some(t) = isl.stages[to].troops.last_mut().filter(|t| t.serving()) {
            t.errand_wait = REST_SECONDS;
        }
    }
}

/// Ein Schritt nach den Stufenschritten: Wechsel an den Treppen, einmal je Sekunde die Zuteilung. Die Wartezeit läuft in
/// `step_errands` ab.
pub(super) fn step_crew(isl: &mut Island, dt: f64) {
    let v = isl.values();
    if isl.stages.len() < 2 || !v.native_rules {
        return;
    }
    if isl.stages.iter().flat_map(|w| &w.troops).any(|t| target(t).is_some()) {
        cross(isl, &v);
    }
    let time = isl.stages[0].time;
    if time.floor() == (time - dt).floor() {
        return;
    }
    let deep = isl.stages.iter_mut().skip(1).flat_map(|w| &mut w.troops);
    for t in deep.filter(|t| skilled(t) && (t.job.is_some() || t.carried.is_some())) {
        t.errand_wait = REST_SECONDS;
    }
    assign(isl, &v);
}

#[cfg(test)]
#[path = "crew_tests.rs"]
mod crew_tests;
