//! Ein Takt der Begleiter einer Stufe, nach den Monarchen (`world/step.rs`).

use k3c_data::companion::CompanionData;
use serde_json::json;

use super::{Companion, CompanionCommand, Jump, fight, say, work};
use crate::state::common::sign;
use crate::state::{IslandRef, World, WorldValues};

pub(crate) fn step(w: &mut World, v: &WorldValues, isl: Option<&mut IslandRef>, dt: f64) {
    if w.companions.is_empty() || !v.native_rules {
        return;
    }
    let Some(cfg) = w.companions.cfg.clone() else {
        return;
    };
    for ci in 0..w.companions.list.len() {
        if w.companions.list[ci].free {
            continue;
        }
        let cmd = take_command(&mut w.companions.list[ci], dt);
        walk(w, &cfg, ci, &cmd, dt);
        ask_swap(w, ci, &cmd);
        if w.companions.list[ci].jump.is_some() {
            work::refund(w, v, isl.as_deref(), ci); // angefangene Zahlungen bleiben hier
            continue;
        }
        fight::attack(w, v, &cfg, ci, &cmd);
        fight::heal(w, &cfg, ci, &cmd);
        work::build(w, v, &cfg, ci, &cmd, dt);
        work::pay(w, v, isl.as_deref(), ci, &cmd);
    }
    work::collect(w, v, &cfg, isl);
}

/// Lässt die Zeiten ablaufen und liefert die Eingabe, die jetzt gilt: benommen keine, beim Wechsel nur der Druck.
fn take_command(c: &mut Companion, dt: f64) -> CompanionCommand {
    for t in [
        &mut c.pay_cooldown,
        &mut c.attack_cooldown,
        &mut c.heal_cooldown,
        &mut c.swap_wait,
        &mut c.dazed_for,
        &mut c.safe_for,
    ] {
        *t = (*t - dt).max(0.0);
    }
    let pressed = c.cmd.swap && !c.swap_held;
    c.swap_held = c.cmd.swap;
    if c.dazed_for > 0.0 {
        return CompanionCommand::default();
    }
    CompanionCommand {
        swap: pressed,
        ..c.cmd.clone()
    }
}

/// Laufen nach Eingabe, ohne sie zurück zum Monarchen; die Bildgrenze hält ihn fest oder löst den Sprung aus.
fn walk(w: &mut World, cfg: &CompanionData, ci: usize, cmd: &CompanionCommand, dt: f64) {
    let width = w.width_units;
    let c = &mut w.companions.list[ci];
    let lord = w.players.iter().find(|p| p.index == c.lord);
    let idle = *cmd == CompanionCommand::default() && c.building.is_none() && c.dazed_for <= 0.0;
    c.idle_for = if idle { c.idle_for + dt } else { 0.0 };
    let (mut dir, mut sprint) = (cmd.move_x, cmd.sprint);
    if let Some(p) = lord.filter(|p| c.idle_for >= cfg.follow_after_seconds && (p.x - c.x).abs() > cfg.follow_units) {
        (dir, sprint) = (sign(p.x - c.x), p.galloping);
    }
    let target = dir * cfg.speed * if sprint { cfg.sprint_factor } else { 1.0 };
    c.vx += (target - c.vx) * (1.0 - (-cfg.acceleration * dt).exp());
    c.x = (c.x + c.vx * dt).clamp(0.0, width.max(0.0));
    if let Some(p) = lord {
        let gap = c.x - p.x;
        if gap.abs() >= cfg.limit_units && gap.abs() <= cfg.limit_units + cfg.snap_units {
            // weiter weg steht er nur, wenn der Monarch versetzt wurde: dann holt ihn `travel::follow`
            c.x = p.x + sign(gap) * cfg.limit_units;
            c.vx = p.vx;
            if c.can_swap && cmd.move_x * gap > 0.0 && c.swap_wait <= 0.0 {
                c.jump = Some(Jump::Edge);
            }
        }
    }
    if c.vx.abs() > 0.05 {
        c.facing = sign(c.vx) as i64;
    }
}

/// Die Wechsel-Taste; während der Wartezeit und ohne zweiten Monarchen meldet er nur, dass es nicht geht.
fn ask_swap(w: &mut World, ci: usize, cmd: &CompanionCommand) {
    if !cmd.swap {
        return;
    }
    let c = &mut w.companions.list[ci];
    let reason = match (c.can_swap, c.swap_wait <= 0.0) {
        (true, true) => {
            c.jump = Some(Jump::Key);
            return;
        }
        (true, false) => "wait",
        (false, _) => "alone",
    };
    let (index, x) = (c.index, c.x);
    say(w, "companionSwapDenied", index, x, json!({"reason": reason}));
}
