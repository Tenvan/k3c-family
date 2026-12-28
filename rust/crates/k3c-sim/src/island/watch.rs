//! Wache in der Tiefe (NW10.5, B-1398), nur native Regeln: Arbeiten in einer Stufe unter Tage Handwerker oder Bergleute, gehen
//! freie Kämpfer der Oberfläche von selbst dorthin, bis `folk.watchWarriors` Krieger und `folk.watchArchers` Schützen dort
//! sind. Oben bleiben je Seite und Art mindestens `folk.watchSurfaceMin`. Höchstens einer je Sekunde, nie bei Gefahr an der
//! Oberfläche. Niemand kehrt von selbst zurück, darum pendelt auch niemand; zurück holt sie nur ein Monarch. Kein rng.

use super::Island;
use super::crew::{MOVE_DOWN, reachable, skilled, target};
use super::errand::built_stairs;
use super::garrison::covers;
use crate::combat::{is_soldier, troop_side};
use crate::state::common::{danger_for, is_dangerous};
use crate::state::{Job, Troop, World, WorldValues};
use crate::unit::spot::Duty;

/// Kämpfer der gefragten Art: Krieger oder Schütze, jeweils auch die Elite.
fn is_kind(t: &Troop, warrior: bool) -> bool {
    !t.serving() && !t.is_wild() && is_soldier(t) == warrior
}

/// Ist er an der Oberfläche zu entbehren? Frei von Gruppe, Auftrag, Turm und Rast, nicht auf dem Weg zum Endboss, mindestens
/// halb gesund.
pub(super) fn is_free(w: &World, ti: usize) -> bool {
    let t = &w.troops[ti];
    let idle = t.group == 0 && t.job.is_none() && !t.shield_fetch && t.tower_id.is_none() && !t.resting;
    let marches = matches!(t.spot.key.duty, Duty::Boss | Duty::Halt);
    idle && !marches && t.hp * 2.0 >= t.max_hp && !danger_for(w, ti)
}

/// Wer von der Oberfläche geht: von der stärkeren Seite der Freie, der der Treppe am nächsten steht, dann die kleinere ID.
fn pick(w: &World, v: &WorldValues, warrior: bool) -> Option<usize> {
    let stairs = built_stairs(w, "stairsDown")?;
    let stays = |t: &&Troop| is_kind(t, warrior) && target(t).is_none() && !w.players.iter().any(|p| p.id == t.group);
    let count = |side: f64| {
        w.troops
            .iter()
            .filter(stays)
            .filter(|t| troop_side(w, t) == side)
            .count() as i64
    };
    let mut sides = [(-1.0, count(-1.0)), (1.0, count(1.0))];
    sides.sort_by_key(|s| -s.1);
    let spare = sides.into_iter().filter(|s| s.1 > v.folk.watch_surface_min);
    let far = |ti: &usize| (w.troops[*ti].x - stairs).abs();
    spare.map(|s| s.0).find_map(|side| {
        let fits =
            |ti: &usize| is_kind(&w.troops[*ti], warrior) && troop_side(w, &w.troops[*ti]) == side && is_free(w, *ti);
        let by_way = |a: &usize, b: &usize| far(a).total_cmp(&far(b)).then(w.troops[*a].id.cmp(&w.troops[*b].id));
        (0..w.troops.len()).filter(fits).min_by(by_way)
    })
}

/// Fehlt der Stufe `to` eine Wache dieser Art? Wer schon dorthin unterwegs ist, zählt mit.
fn lacks(isl: &Island, to: usize, warrior: bool, want: i64) -> bool {
    let there = isl.stages[to].troops.iter().filter(|t| target(t).is_none());
    let coming = isl
        .stages
        .iter()
        .flat_map(|w| &w.troops)
        .filter(|t| target(t) == Some(to));
    (there.chain(coming).filter(|t| is_kind(t, warrior)).count() as i64) < want
}

/// Bei Gefahr oben oder einem Feind in seiner Nähe, oder wenn ihn dort jemand anders braucht, bricht ab, wer noch auf dem Weg
/// zur Treppe ist.
fn call_off(w: &mut World) {
    for ti in 0..w.troops.len() {
        let t = &w.troops[ti];
        let on_way = !t.serving() && target(t).is_some();
        if on_way && (t.group != 0 || t.tower_id.is_some() || danger_for(w, ti)) {
            w.troops[ti].job = None;
        }
    }
}

/// Ein Schritt nach `crew::step_crew`.
pub(super) fn step_watch(isl: &mut Island, dt: f64) {
    let v = isl.values();
    if isl.stages.len() < 2 || !v.native_rules {
        return;
    }
    // auch unten: Die Verteilung (B-1533) schickt Kämpfer aus jeder Stufe los
    isl.stages.iter_mut().for_each(call_off);
    let time = isl.stages[0].time;
    if time.floor() == (time - dt).floor() || is_dangerous(&isl.stages[0]) {
        return;
    }
    for to in 1..isl.stages.len() {
        let works = |t: &Troop| skilled(t) && target(t).is_none() && (t.job.is_some() || t.carried.is_some());
        // B-1533: Stufen mit Mauern besetzt die Verteilung
        if covers(isl, to) || !isl.stages[to].troops.iter().any(works) || !reachable(isl, 0, to) {
            continue;
        }
        for (warrior, want) in [(true, v.folk.watch_warriors), (false, v.folk.watch_archers)] {
            if !lacks(isl, to, warrior, want) {
                continue;
            }
            if let Some(ti) = pick(&isl.stages[0], &v, warrior) {
                isl.stages[0].troops[ti].job = Some(Job {
                    r#type: MOVE_DOWN.into(),
                    site_id: to as i64,
                    ..Job::default()
                });
                return;
            }
        }
    }
}

#[cfg(test)]
#[path = "watch_tests.rs"]
mod watch_tests;
