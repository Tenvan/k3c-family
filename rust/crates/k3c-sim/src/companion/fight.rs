//! Kampf, Heilen und Treffer der Begleiter.

use k3c_data::companion::CompanionData;
use serde_json::json;

use super::{CompanionCommand, say};
use crate::economy::nearest;
use crate::enemies::target::{Target, TargetKind};
use crate::enemies::traits::invulnerable_in;
use crate::state::common::{apply_damage, event, sign};
use crate::state::links::{arrow_event, emit, hit_event, unit_x};
use crate::state::{Coin, Projectile, World, WorldValues};

/// Eine Taste: naher Gegner bekommt den Schlag, sonst fliegt ein Pfeil zum nächsten; ohne Gegner ein Schlag ins Leere.
pub(super) fn attack(w: &mut World, v: &WorldValues, cfg: &CompanionData, ci: usize, cmd: &CompanionCommand) {
    let c = &w.companions.list[ci];
    if !cmd.attack || c.attack_cooldown > 0.0 {
        return;
    }
    let (x, from) = (c.x, c.id);
    let reach = (cfg.bow.range * w.weather_range * w.weather_range_def).max(cfg.melee.range);
    let foe = nearest(
        &w.enemies,
        |e| e.x,
        x,
        reach,
        |e| e.hp > 0.0 && !invulnerable_in(v, w.time, e),
    );
    let foe = foe.map(|ei| (w.enemies[ei].id, w.enemies[ei].x));
    let c = &mut w.companions.list[ci];
    if let Some((_, ex)) = foe
        && ex != x
    {
        c.facing = sign(ex - x) as i64;
    }
    c.safe_for = 0.0; // wer angreift, ist wieder ein Ziel
    match foe {
        Some((target_id, ex)) if (ex - x).abs() > cfg.melee.range => {
            c.attack_cooldown = cfg.bow.cooldown;
            let arrow = Projectile {
                id: w.new_id(),
                x,
                target_id,
                team: "player".into(),
                damage: cfg.bow.damage,
                speed: cfg.bow.arrow_speed,
                ..Projectile::default()
            };
            arrow_event(w, &arrow, from);
            w.projectiles.push(arrow);
        }
        _ => {
            c.attack_cooldown = cfg.melee.cooldown;
            let ev = json!({"from": from, "x": unit_x(x), "hit": foe.is_some()});
            emit(w, "strike", event(ev));
            if let Some((id, _)) = foe {
                apply_damage(w, id, cfg.melee.damage);
            }
        }
    }
}

/// Heilt verletzte eigene Leute im Umkreis und weckt benommene Mitbegleiter; ohne Bedarf geschieht nichts.
pub(super) fn heal(w: &mut World, cfg: &CompanionData, ci: usize, cmd: &CompanionCommand) {
    let c = &w.companions.list[ci];
    if !cmd.heal || c.heal_cooldown > 0.0 {
        return;
    }
    let (x, index) = (c.x, c.index);
    let near = |at: f64| (at - x).abs() <= cfg.heal.radius_units;
    let mut count = 0;
    for t in &mut w.troops {
        if near(t.x) && !t.is_wild() && t.hp > 0.0 && t.hp < t.max_hp {
            t.hp = t.max_hp.min(t.hp + cfg.heal.amount);
            count += 1;
        }
    }
    for o in &mut w.companions.list {
        if near(o.x) && !o.free && o.dazed_for > 0.0 {
            o.dazed_for = 0.0;
            count += 1;
        }
    }
    if count == 0 {
        return;
    }
    w.companions.list[ci].heal_cooldown = cfg.heal.cooldown;
    say(w, "companionHeal", index, x, json!({"count": count}));
}

/// Die Begleiter, die ein Gegner angreifen kann.
pub(crate) fn targets(w: &World) -> impl Iterator<Item = Target> + '_ {
    let open = w.companions.list.iter().filter(|c| c.awake() && c.safe_for <= 0.0);
    open.map(|c| Target {
        id: c.id,
        x: c.x,
        kind: TargetKind::Companion,
        player: None,
    })
}

/// Ein Treffer: Münzen fallen vom Gegner weg zu Boden, danach ist der Begleiter benommen und eine Weile kein Ziel.
pub(crate) fn hit(w: &mut World, ci: usize) {
    let Some(cfg) = w.companions.cfg.clone() else {
        return;
    };
    let c = &w.companions.list[ci];
    if !c.awake() || c.safe_for > 0.0 {
        return;
    }
    let (id, index, x) = (c.id, c.index, c.x);
    let foe = nearest(&w.enemies, |e| e.x, x, f64::INFINITY, |e| e.hp > 0.0 && e.x != x);
    let back = foe.map_or(-(c.facing as f64), |ei| sign(x - w.enemies[ei].x));
    let c = &mut w.companions.list[ci];
    let lost = c.gold.min(cfg.hit.coins).max(0);
    c.gold -= lost;
    c.vx = 0.0;
    c.dazed_for = cfg.hit.daze_seconds;
    c.safe_for = cfg.hit.daze_seconds + cfg.hit.safe_seconds;
    let v = crate::world::vals(w);
    let d = &v.monarch.crown; // Münzen fallen wie beim Monarchen
    for i in 0..lost {
        let at = x + back * (d.coin_offset_units + d.coin_step_units * i as f64);
        let coin = Coin {
            id: w.new_id(),
            x: at.clamp(0.0, w.width_units.max(0.0)),
            blocked_player_id: Some(id),
            blocked_until: w.time + d.block_seconds,
            loot: true,
            ..Coin::default()
        };
        w.coins.push(coin);
    }
    hit_event(w, "companion", index, x, lost as f64);
    say(w, "companionDazed", index, x, json!({"lost": lost}));
}
