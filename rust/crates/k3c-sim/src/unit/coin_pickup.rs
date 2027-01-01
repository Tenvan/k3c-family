//! B-1585: Bürger im Dienst und Kämpfer heben Münzen auf, die unterwegs liegen, und behalten sie im Beutel (`Troop::purse`).
//! Steht ein Monarch vor ihnen, werfen sie ihm alles zu, was noch in seinen Beutel passt. Nur native Regeln.

use super::escort::escorts;
use super::fetch::FETCH_UNITS;
use super::flee::NEAR_REST;
use super::ninja::NINJA;
use super::walk_to;
use crate::crown::crowned;
use crate::events::{emit, unit_x};
use crate::state::common::{danger_for, event, way_clear};
use crate::state::island_ref::IslandRef;
use crate::state::purse::purse_max_of;
use crate::state::{Coin, Player, World, WorldValues};
use serde_json::json;

// ponytail: Konstanten wie in `fetch.rs`: ein neues Feld in economy.json ändert die eingefrorenen Golden der Welt-Werte.
/// So weit geht jemand ohne Auftrag für eine Münze vom Weg ab.
pub const SEE_UNITS: f64 = 8.0;
/// So weit, wer gerade Material trägt: Die Münzen des eben gefällten Baums liegen gleich neben ihm.
pub const CARRY_SEE_UNITS: f64 = 3.0;
/// Mehr trägt keiner (🧑 2026-12-31).
pub const PURSE_MAX: i64 = 20;
/// So nah muss ein Monarch stehen, damit die Münze ihm bleibt.
pub const KING_UNITS: f64 = 6.0;
/// So nah steht der Monarch „vor“ jemandem.
pub const TOSS_UNITS: f64 = 2.0;
/// Schneller ist er nur auf der Durchreise (Units je Sekunde).
const STANDS: f64 = 0.5;
/// Flugzeit der ersten Münze und Abstand zur nächsten (Sekunden).
const TOSS_SECONDS: (f64, f64) = (0.4, 0.08);
/// So nah liegt die Münze in der Hand.
const GRAB: f64 = 0.6;

/// Ist der Weg frei? Etwas weiter als die Hörweite der Leute: Sonst liefen sie los, hörten den Gegner, kehrten um und liefen
/// gleich wieder hin.
fn is_safe(w: &World, from: f64, to: f64) -> bool {
    way_clear(w, from.min(to) - NEAR_REST, from.max(to) + NEAR_REST)
}

/// Darf jemand die Münze nehmen? Nicht im Flug, nicht vorgemerkt, nicht neben einem Monarchen; eine geworfene Münze bleibt
/// für Landstreicher liegen, die in Reichweite sind oder am Lager dort ankommen.
fn is_free(w: &World, c: &Coin) -> bool {
    let near = |x: f64, d: f64| (x - c.x).abs() <= d;
    let thrown = c.blocked_player_id.is_some() && !c.loot && !c.returned;
    let hired = || {
        w.troops.iter().any(|t| t.is_wild() && near(t.x, FETCH_UNITS))
            || w.camps.iter().any(|camp| near(camp.x, FETCH_UNITS))
    };
    w.time >= c.lands_at
        && w.time >= c.blocked_until
        && !w.players.iter().any(|p| crowned(p) && near(p.x, KING_UNITS))
        && !(thrown && hired())
}

/// Wer ist gerade nicht gebunden? Turmschützen, Gruppen, Gefolge, Angreifer und das Geleit zum Endboss bleiben, wo sie sind.
fn off_duty(w: &World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize) -> bool {
    let t = &w.troops[ti];
    let bound = t.tower_id.is_some() || t.group != 0 || t.attacking || t.shield_fetch || t.resting;
    t.job.is_none() && !bound && (t.serving() || escorts(w, v, isl, t).is_none())
}

/// Ein Takt Münzen sammeln; `true`, wenn die Figur dafür läuft und ihr normaler Schritt entfällt.
pub fn collect(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, ti: usize, dt: f64) -> bool {
    let t = &w.troops[ti];
    if !v.native_rules || w.unfounded || t.is_wild() || t.kind == NINJA || w.coins.is_empty() || t.purse >= PURSE_MAX {
        return false;
    }
    if t.fleeing || danger_for(w, ti) {
        return false;
    }
    let free = off_duty(w, v, isl, ti);
    let t = &w.troops[ti];
    let carries = t.job.as_ref().is_some_and(|j| j.r#type == "carry");
    let see = match (free, carries) {
        (true, _) => SEE_UNITS,
        (_, true) => CARRY_SEE_UNITS,
        _ => GRAB,
    };
    let dist = |i: usize| (w.coins[i].x - t.x).abs();
    let coin = (0..w.coins.len())
        .filter(|&i| dist(i) <= see && is_free(w, &w.coins[i]) && is_safe(w, t.x, w.coins[i].x))
        .min_by(|&a, &b| dist(a).total_cmp(&dist(b)));
    let Some(i) = coin else {
        return false;
    };
    let x = w.coins[i].x;
    if dist(i) > GRAB {
        walk_to(w, v, ti, x, dt);
        return true;
    }
    w.coins.remove(i);
    w.troops[ti].purse += 1;
    false
}

/// Wirft dem Monarchen, der davor steht, die Münzen zu; sie fliegen im Bogen und landen bei ihm. Was nicht mehr in seinen
/// Beutel passt, behält die Figur. Für die Siegvariante gold zählt die Münze erst, wenn er sie hat (`collect_coins`).
pub fn toss(w: &mut World, isl: Option<&IslandRef>, ti: usize) {
    let (from, purse) = (w.troops[ti].x, w.troops[ti].purse);
    if purse <= 0 {
        return;
    }
    let room = |p: &Player| {
        let coming = w
            .coins
            .iter()
            .filter(|c| c.lands_at > w.time && (c.x - p.x).abs() <= TOSS_UNITS);
        purse_max_of(w, p, isl) - p.gold - coming.count() as i64
    };
    let before = |p: &&Player| crowned(p) && !p.free && p.vx.abs() < STANDS && (p.x - from).abs() <= TOSS_UNITS;
    // Stehen beide davor, bekommt es der mit mehr Platz, bei gleich viel der erste
    let found = w.players.iter().filter(before).map(|p| (room(p), p));
    let best = found.reduce(|a, b| if b.0 > a.0 { b } else { a });
    let Some((room, p)) = best.filter(|b| b.0 > 0) else {
        return;
    };
    let (index, x, n) = (p.index, p.x, room.min(purse));
    for i in 0..n {
        let (id, launch_at) = (w.new_id(), w.time + i as f64 * TOSS_SECONDS.1);
        w.coins.push(Coin {
            id,
            x,
            from_x: from,
            launch_at,
            lands_at: launch_at + TOSS_SECONDS.0,
            ..Coin::default()
        });
    }
    w.troops[ti].purse -= n;
    emit(w, "coinDrop", event(json!({"player": index, "x": unit_x(from)})));
}
