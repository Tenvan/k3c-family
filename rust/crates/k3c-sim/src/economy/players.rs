//! Spielerschritt der Wirtschaft (Port von `engine/sim/economy.go`: `stepPlayers`, `movePlayer`, `toHub`, `collectCoins`,
//! `collectPickups`): Bewegung, Zahlen, Münzen und Truhen einsammeln.

use serde_json::json;

use super::fountain::fountain_coins;
use super::links::{chest_skill_point, merchant_at, speed_of, step_attack, step_skills};
use super::pay::{drop_coin, pay_one_coin, refund_pending, release_pending};
use super::{PayTarget, find_pay_target, key_of};
use crate::crown::crowned;
use crate::mounts::mount_factors;
use crate::state::common::{event, sign};
use crate::state::island_ref::IslandRef;
use crate::state::links::{add_pool_points, emit, unit_x};
use crate::state::purse::purse_max_of;
use crate::state::{Player, PlayerCommand, World, WorldValues};
use crate::world::vals;

/// Go: `stepPlayers`: Bewegung, Zahlen, Einsammeln der Spieler (Reihenfolge: Spieler 0, 1, …).
pub fn step_players(w: &mut World, commands: &[PlayerCommand], mut isl: Option<&mut IslandRef>, dt: f64) {
    let v = vals(w);
    for pi in 0..w.players.len() {
        let index = usize::try_from(w.players[pi].index).ok();
        let cmd = index.and_then(|i| commands.get(i)).cloned().unwrap_or_default();
        w.players[pi].pay_cooldown = (w.players[pi].pay_cooldown - dt).max(0.0);
        if !crowned(&w.players[pi]) {
            // ohne Krone nur laufen (Aufheben: stepCrowns), kein Schlag, kein Skill, kein Zahlen (kampf.md § 5)
            w.players[pi].paying = false;
            w.players[pi].skill_held = 0; // mit der Krone zählt der erste Druck wieder als neu (B-524)
            refund_pending(w, &v, isl.as_deref(), pi);
            move_player(w, &v, pi, &cmd, dt);
            continue;
        }
        move_player(w, &v, pi, &cmd, dt);
        // B-1385: Ein Druck an der Treppe wechselt die Stufe und zahlt nirgends
        let cmd = crate::world::travel::take_press(w, isl.as_deref(), pi, cmd);
        step_attack(w, &v, pi, &cmd, dt);
        step_skills(w, &v, pi, &cmd, dt);
        let pressed = cmd.pay && !w.players[pi].paying;
        w.players[pi].paying = cmd.pay;
        // RU62.8: Am Gatter kauft der Einwurf das Welt-Reittier; die Münze fällt nicht auf den Boden.
        let at_gate = crate::mounts::buy::step_gate(w, pi, cmd.pay, pressed);
        // RU62.10: An der Hütte des Einsiedlers zahlt der Einwurf den Bau seines Bauwerks; auch dort fällt keine Münze zu Boden.
        let at_gate = at_gate || crate::hermit::pay::step_hut(w, pi, cmd.pay, pressed);
        // B-1418: Trommelturm, Teehaus, Schwert im Stein und Tafelrunde nehmen den ganzen Preis auf einen Druck.
        let at_gate = at_gate || crate::building::special::step_press(w, &v, isl.as_deref(), pi, (cmd.pay, pressed));
        step_pay(w, &v, isl.as_deref(), pi, &cmd, (at_gate, pressed));
    }
    collect_coins(w, &v, isl.as_deref_mut());
    crate::island::founding::take_from_heap(w, &v);
    collect_pickups(w, &v, isl);
}

/// Der Zahl-Teil von `step_players` für den lebenden Monarchen `pi`: eine Münze im Takt, Erstattung beim Loslassen.
fn step_pay(
    w: &mut World,
    v: &WorldValues,
    isl: Option<&IslandRef>,
    pi: usize,
    cmd: &PlayerCommand,
    (at_gate, pressed): (bool, bool),
) {
    let p = &w.players[pi];
    // RU62.1: An einem nutzbaren Ladeplatz zahlt `cargo::step` in die Fracht; hier fiele die Münze sonst auf den Boden.
    let at_cargo_bay = w.cargo_bays.iter().any(|b| (p.x - b.x).abs() <= b.range);
    if cmd.pay
        && !at_cargo_bay
        && !at_gate
        && p.pay_cooldown <= 0.0
        && (p.gold > 0 || merchant_at(w, v, p.x) == Some("sell"))
    {
        // B-1480: Ein neuer Druck ohne Zahlziel wirft immer, auch neben einem Bau; nur Festhalten verliert dort nichts.
        let target = || find_pay_target(w, v, isl, &w.players[pi]);
        if v.native_rules && pressed && w.players[pi].gold > 0 && target().is_none() {
            drop_coin(w, v, pi);
        } else {
            pay_one_coin(w, v, isl, pi);
        }
        w.players[pi].pay_cooldown = v.economy.pay_interval_seconds;
    }
    // Aufgehört zu halten (oder das Ziel gewechselt), bevor der Betrag voll war: Münzen kommen zurück.
    if let Some(key) = w.players[pi].pay_key.as_deref() {
        let same = cmd.pay && {
            let target: Option<PayTarget> = find_pay_target(w, v, isl, &w.players[pi]);
            key_of(w, target.as_ref()) == key
        };
        if !cmd.pay {
            release_pending(w, v, isl, pi);
        } else if !same {
            refund_pending(w, v, isl, pi);
        }
    }
}

/// Go: `movePlayer`: Beschleunigung zum Zieltempo, Sprint auf dem Reittier, Grenzen der Welt.
pub fn move_player(w: &mut World, v: &WorldValues, pi: usize, cmd: &PlayerCommand, dt: f64) {
    let mut mult = 1.0;
    // AU1: Mit den nativen Regeln begrenzt die Ausdauer den Galopp; ohne sie gilt der Sprint wie in Go.
    let gallop = cmd.sprint && cmd.move_x != 0.0;
    let sprinting = if v.native_rules {
        crate::mounts::step_stamina(w, pi, gallop, dt)
    } else {
        cmd.sprint
    };
    w.players[pi].galloping = v.native_rules && sprinting;
    if sprinting {
        mult = v.monarch.sprint_multiplier * mount_factors(w, v, pi).1; // Sprint auf dem Reittier (RU62.8: gekauftes)
    }
    let target = cmd.move_x * speed_of(w, v, pi) * mult;
    let width = w.width_units;
    let p = &mut w.players[pi];
    p.vx += (target - p.vx) * (1.0 - (-v.monarch.acceleration * dt).exp());
    p.x = (p.x + p.vx * dt).max(0.0).min(width);
    if p.vx.abs() > 0.05 {
        p.facing = sign(p.vx) as i64;
    }
}

/// Go: `toHub`: stellt den Monarchen `pi` nach einem Burgfall oder Stufenwechsel neben die Burg (er behält seine Krone
/// oder deren Verlust).
pub fn to_hub(w: &mut World, pi: usize) {
    let hub_x = w.hub_x;
    let p = &mut w.players[pi];
    p.vx = 0.0;
    p.x = hub_x + 3.0;
    if p.index % 2 == 0 {
        p.x = hub_x - 3.0;
    }
}

/// Go: `collectCoins`: Münzen am Boden wandern zum ersten Monarchen in Reichweite, der sie tragen kann; Münzen in der
/// Luft (Fontäne) und für den Werfer gesperrte bleiben liegen.
pub fn collect_coins(w: &mut World, v: &WorldValues, isl: Option<&mut IslandRef>) {
    let reach = v.economy.pickup_range_units; // je Aufruf einmal: Münzen × Spieler
    let ro: Option<&IslandRef> = isl.as_deref();
    // vor der Gründung holt ohne überschüssiges Gold niemand (`unit/fetch.rs`): dann ist auch nichts vorgemerkt
    let hiring = !(w.unfounded && crate::island::founding::spare_gold(w, v) <= 0);
    let mut coins = std::mem::take(&mut w.coins);
    let mut collected = 0;
    // B-1473: eine frisch geworfene Münze neben einem Landstreicher gehört ihm, auch gegenüber dem Mitspieler
    let waiting: Vec<f64> = (w.troops.iter())
        .filter(|t| v.native_rules && hiring && t.is_wild())
        .map(|t| t.x)
        .collect();
    let reserved = |c: &crate::state::Coin, now: f64| {
        c.blocked_player_id.is_some()
            && now < c.blocked_until
            && waiting
                .iter()
                .any(|x| (x - c.x).abs() <= crate::unit::fetch::FETCH_UNITS)
    };
    // B-1529: Wer steht, wo er geworfen hat, bleibt gesperrt; erst nach dem Weggehen gehört ihm die Münze wieder
    for c in coins
        .iter_mut()
        .filter(|c| v.native_rules && !c.loot && w.time < c.blocked_until)
    {
        let near = |p: &Player| Some(p.id) == c.blocked_player_id && (p.x - c.x).abs() <= reach;
        if w.players.iter().any(near) || crate::companion::stands_at(w, c.blocked_player_id, c.x, reach) {
            c.blocked_until = w.time + v.economy.drop_pickup_delay_seconds;
        } else if !reserved(c, w.time) {
            c.blocked_until = 0.0;
        }
    }
    coins.retain(|c| {
        if w.time < c.lands_at {
            return true; // noch in der Luft (Fontäne)
        }
        if reserved(c, w.time) {
            return true;
        }
        let taker = (0..w.players.len()).find(|&pi| {
            let p = &w.players[pi];
            if (p.x - c.x).abs() > reach {
                return false;
            }
            let blocked = c.blocked_player_id == Some(p.id) && w.time < c.blocked_until;
            crowned(p) && p.gold < purse_max_of(w, p, ro) && !blocked
        });
        let Some(pi) = taker else {
            return true;
        };
        w.players[pi].gold += 1;
        collected += 1; // Siegvariante gold (island/victory.rs)
        let (index, x) = (w.players[pi].index, c.x);
        emit(w, "coinPickup", event(json!({"player": index, "x": unit_x(x)})));
        false
    });
    w.coins = coins;
    if let Some(i) = isl {
        i.gold_collected += collected;
    }
}

/// Go: `collectPickups`: Truhen und Skill-Punkte am Boden gehen an den ersten Monarchen in 1,5-facher Reichweite.
pub fn collect_pickups(w: &mut World, v: &WorldValues, mut isl: Option<&mut IslandRef>) {
    let r = v.economy.pickup_range_units * 1.5;
    let mut pickups = std::mem::take(&mut w.pickups);
    crate::coop::chest::begin(w);
    let coop_on = crate::coop::chest::is_on(w);
    pickups.retain(|pk| {
        // RU62.3: Eine wirksame Doppel-Truhe öffnet nur mit zwei gesteuerten Monarchen (Solo: normale Truhe).
        if coop_on && pk.kind == "chest" && crate::coop::chest::is_marked(w, pk) {
            return crate::coop::chest::try_open(w, v, isl.as_deref_mut(), pk, r);
        }
        let taker = (0..w.players.len()).find(|&i| crowned(&w.players[i]) && (w.players[i].x - pk.x).abs() <= r);
        let Some(pi) = taker else {
            return true;
        };
        let index = w.players[pi].index;
        if pk.kind == "chest" {
            let gold = w.rng.int(v.economy.chest_gold[0], v.economy.chest_gold[1]);
            fountain_coins(w, v, pk.x, gold);
            w.events
                .push(event(json!({"type": "chest", "player": index, "gold": gold})));
            chest_skill_point(w, v, isl.as_deref_mut(), pi);
        } else {
            add_pool_points(w, isl.as_deref_mut(), v.monarch.skill_point_sources.hidden);
            let total = w.skill_points;
            w.events
                .push(event(json!({"type": "skillPoint", "player": index, "total": total})));
        }
        false
    });
    w.pickups = pickups;
}

#[cfg(test)]
#[path = "coin_drop_tests.rs"]
mod coin_drop_tests;
