//! Ausholen zum Flächenangriff (B-1370, Entscheidung 🧑 2026-12-24, nur mit `WorldValues::native_rules`): Beim Beginn
//! stehen Ort, Halbmesser und Restzeit fest (`Enemy::windup`), getroffen wird erst nach `windupSeconds` und genau diese
//! Fläche. Wer ausholt, steht; betäubt hält die Restzeit an; Tod, Flucht und eine neue Fähigkeit des Endbosses
//! verwerfen den Schlag.

use serde_json::json;

use super::traits::land_blow;
use crate::boss::abilities::throw_if_due;
use crate::state::common::event;
use crate::state::links::{emit, unit_x};
use crate::state::{AreaStrike, IslandRef, Windup, World, WorldValues};

/// Rundungs-Spielraum der Restzeit: 21 Takte zu 1/30 s ergeben nicht exakt 0,7 s. Getroffen wird im ersten Takt, in dem
/// die angekündigte Zeit um ist: nie früher, höchstens einen Takt später.
pub(crate) const EPS: f64 = 1e-9;

/// Meldet den Beginn (`windup`): `x` Angreifer, `at` und `r` die Fläche, `in` die Ausholzeit.
pub(crate) fn announce(w: &mut World, ei: usize, at: f64, r: f64, seconds: f64, ability: &str) {
    let (id, x) = (w.enemies[ei].id, w.enemies[ei].x);
    let ev = json!({"from": id, "x": unit_x(x), "at": unit_x(at), "r": r, "in": seconds, "ability": ability});
    emit(w, "windup", event(ev));
}

/// Beginnt das Ausholen des Gegners `ei` auf die Fläche um `at`.
pub(crate) fn begin(w: &mut World, ei: usize, ability: AreaStrike, at: f64, r: f64, seconds: f64) {
    w.enemies[ei].windup = Some(Windup {
        x: at,
        r,
        left: seconds,
        ability,
        ..Windup::default()
    });
    announce(w, ei, at, r, seconds, ability.name());
}

/// Das Ereignis des Flächenschlags; mit den nativen Regeln nennt es auch die Fläche.
pub(crate) fn strike_event(w: &mut World, v: &WorldValues, ei: usize, at: f64, r: f64) {
    let (id, x) = (w.enemies[ei].id, w.enemies[ei].x);
    let mut ev = event(json!({"from": id, "x": unit_x(x)}));
    if v.native_rules {
        ev.insert("at".into(), json!(unit_x(at)));
        ev.insert("r".into(), json!(r));
        ev.insert("ability".into(), json!(AreaStrike::Aoe.name()));
    }
    emit(w, "strike", ev);
}

/// Ein Takt des Ausholens; `true`: Der Gegner ist damit beschäftigt und tut sonst nichts.
pub(crate) fn step_windup(w: &mut World, v: &WorldValues, ei: usize, isl: Option<&IslandRef>, dt: f64) -> bool {
    let e = &mut w.enemies[ei];
    let Some(mut wu) = e.windup else {
        return false;
    };
    let flees = e.fleeing || (e.has("fleesAtHalfHp") && e.hp < e.max_hp / 2.0 && !w.portals.is_empty());
    if flees {
        e.windup = None;
        return false;
    }
    wu.left -= dt;
    if wu.left <= EPS {
        wu.left = 0.0;
    }
    e.windup = Some(wu);
    throw_if_due(w, ei);
    if wu.left > 0.0 {
        return true;
    }
    w.enemies[ei].windup = None;
    if wu.ability == AreaStrike::Aoe {
        if w.enemies[ei].boss {
            crate::boss::land_blow(w, v, ei, wu.x, wu.r, isl);
        } else {
            land_blow(w, v, ei, wu.x, wu.r, isl);
        }
    }
    true
}
