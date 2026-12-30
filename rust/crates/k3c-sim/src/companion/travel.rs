//! Beitreten, Gehen, Springen und Mitkommen über die Stufen der Insel.

use serde_json::json;

use super::{Companion, CompanionCommand, FIRST_INDEX, Jump, find, say, work};
use crate::island::Island;
use crate::state::common::sign;
use crate::state::{Coin, Player, World};
use crate::world::vals;

/// Ein Monarch der Insel: Index, Stufe, gesteuert.
type Lord = (i64, usize, bool);

fn lords(isl: &Island) -> Vec<Lord> {
    let stages = isl.stages.iter().enumerate();
    let mut out: Vec<Lord> = stages
        .flat_map(|(si, w)| w.players.iter().map(move |p| (p.index, si, !p.free)))
        .collect();
    out.sort_by_key(|l| l.0);
    out
}

/// Ein Spieler übernimmt den Begleiter `index` (2 oder 3), mitten im Spiel. Ein wartender behält Beutel und Monarchen. Liefert den
/// Index seines Monarchen.
pub fn join(isl: &mut Island, index: i64) -> Result<i64, String> {
    let cfg = isl.stages.first().and_then(|w| w.companions.cfg.clone());
    let Some(cfg) = cfg.filter(|_| isl.values().native_rules) else {
        return Err("Begleiter gibt es nur mit den nativen Regeln".to_string());
    };
    if !(FIRST_INDEX..FIRST_INDEX + cfg.max).contains(&index) || isl.stage_of(index).is_some() {
        return Err(format!("Begleiter {index} gibt es nicht"));
    }
    let lords = lords(isl);
    let old = find(isl, index).map(|(si, c)| (si, c.clone()));
    if let Some((_, c)) = &old
        && !c.free
    {
        return Err(format!("Begleiter {index} spielt schon mit"));
    }
    let load = |lord: i64| {
        let all = isl.stages.iter().flat_map(|w| &w.companions.list);
        all.filter(|c| !c.free && c.lord == lord).count()
    };
    let kept = old
        .as_ref()
        .and_then(|(_, c)| lords.iter().find(|l| l.0 == c.lord && l.2));
    let free = || lords.iter().filter(|l| l.2).min_by_key(|l| (load(l.0), l.0));
    let Some(&(lord, to, _)) = kept.or_else(free) else {
        return Err("kein Monarch im Spiel".to_string());
    };
    let c = Companion {
        index,
        gold: old.as_ref().map_or(0, |(_, c)| c.gold),
        pay_cooldown: vals(&isl.stages[to]).economy.pay_interval_seconds, // der Beitritts-Druck zahlt nicht
        safe_for: cfg.hit.safe_seconds,
        can_swap: lords.iter().any(|l| l.0 != lord && l.2),
        ..Companion::default()
    };
    if let Some((si, _)) = old {
        isl.stages[si].companions.list.retain(|c| c.index != index);
    }
    settle(&mut isl.stages[to], c, lord, "join");
    Ok(lord)
}

/// Der Spieler geht: Anzahlung und Beutel fallen zu Boden, der Begleiter verschwindet. `false`, wenn es ihn nicht gibt.
pub fn leave(isl: &mut Island, index: i64) -> bool {
    let Some((si, _)) = find(isl, index) else {
        return false;
    };
    let w = &mut isl.stages[si];
    let Some(c) = take(w, index) else {
        return false;
    };
    for _ in 0..c.gold {
        let coin = Coin {
            id: w.new_id(),
            x: c.x,
            ..Coin::default()
        };
        w.coins.push(coin);
    }
    true
}

/// Niemand steuert den Begleiter mehr (Verbindung weg): Er wartet mit seinem Beutel, bis `join` ihn wieder holt.
pub fn rest(isl: &mut Island, index: i64) {
    let Some((si, _)) = find(isl, index) else {
        return;
    };
    let w = &mut isl.stages[si];
    if let Some(c) = take(w, index) {
        let id = w.new_id();
        let quiet = Companion {
            id,
            index,
            lord: c.lord,
            x: c.x,
            facing: c.facing,
            gold: c.gold,
            free: true,
            ..Companion::default()
        };
        insert(w, quiet);
    }
}

/// Wohin ein Begleiter in diesem Takt gehört.
struct Move {
    index: i64,
    from: usize,
    lord: i64,
    to: usize,
    by: &'static str,
}

/// Nach den Wechseln der Monarchen: führt die gewünschten Sprünge aus und holt nach, wessen Monarch weg ist.
pub(crate) fn follow(isl: &mut Island) {
    if isl.stages.iter().all(|w| w.companions.is_empty()) {
        return; // das normale Spiel zu zweit
    }
    let lords = lords(isl);
    let mut moves = Vec::new();
    for si in 0..isl.stages.len() {
        for ci in 0..isl.stages[si].companions.list.len() {
            moves.extend(decide(&mut isl.stages[si], si, ci, &lords));
        }
    }
    for m in moves {
        let Some(mut c) = take(&mut isl.stages[m.from], m.index) else {
            continue;
        };
        let w = &mut isl.stages[m.to];
        if let Some(cfg) = w.companions.cfg.as_ref() {
            c.safe_for = c.safe_for.max(cfg.hit.safe_seconds);
            if m.by != "follow" {
                c.swap_wait = cfg.swap_wait_seconds;
            }
        }
        settle(w, c, m.lord, m.by);
    }
}

fn decide(w: &mut World, si: usize, ci: usize, lords: &[Lord]) -> Option<Move> {
    let cfg = w.companions.cfg.clone()?;
    let c = &mut w.companions.list[ci];
    let (index, lord, x, jump) = (c.index, c.lord, c.x, c.jump.take());
    let to = |l: &Lord, by| Move {
        index,
        from: si,
        lord: l.0,
        to: l.1,
        by,
    };
    let other = lords.iter().find(|l| l.0 != lord && l.2);
    c.can_swap = other.is_some();
    match (jump, other) {
        (Some(Jump::Key), Some(o)) => return Some(to(o, "key")),
        (Some(Jump::Edge), Some(o)) => return Some(to(o, "edge")),
        _ => {}
    }
    let own = lords.iter().find(|l| l.0 == lord);
    let Some(own) = own.filter(|l| l.2 || other.is_none()) else {
        return other.map(|o| to(o, "follow")); // sein Spieler ist gegangen
    };
    let far = |p: &Player| p.index == lord && (p.x - x).abs() > cfg.limit_units + cfg.snap_units;
    (own.1 != si || w.players.iter().any(far)).then(|| to(own, "follow"))
}

/// Nimmt den Begleiter aus der Stufe; seine Anzahlung bleibt als Münzen liegen.
fn take(w: &mut World, index: i64) -> Option<Companion> {
    let ci = w.companions.list.iter().position(|c| c.index == index)?;
    let (v, isl) = (vals(w), w.island_ref_view());
    work::refund(w, &v, isl.as_ref(), ci);
    let c = w.companions.list.remove(ci);
    if !c.free {
        say(w, "companionLeft", index, c.x, json!({"monarch": c.lord}));
    }
    Some(c)
}

fn insert(w: &mut World, c: Companion) {
    let list = &mut w.companions.list;
    let at = list.iter().position(|o| o.index > c.index).unwrap_or(list.len());
    list.insert(at, c);
}

/// Stellt den Begleiter hinter den Monarchen `lord` der Stufe.
pub(super) fn settle(w: &mut World, mut c: Companion, lord: i64, by: &str) {
    c.id = w.new_id();
    c.lord = lord;
    c.vx = 0.0;
    (c.building, c.jump, c.idle_for) = (None, None, 0.0);
    if let Some(cfg) = w.companions.cfg.clone()
        && let Some(p) = w.players.iter().find(|p| p.index == lord)
    {
        let side = if p.facing == 0 { -1.0 } else { -sign(p.facing as f64) };
        let away = cfg.beside_units * (c.index - FIRST_INDEX + 1) as f64;
        c.x = (p.x + side * away).clamp(0.0, w.width_units.max(0.0));
        c.facing = p.facing;
    }
    let (index, x, free) = (c.index, c.x, c.free);
    insert(w, c);
    if !free {
        say(w, "companionArrived", index, x, json!({"monarch": lord, "by": by}));
    }
}

/// Inselwechsel: Alle Begleiter der alten Insel stehen in der ersten Stufe der neuen neben ihrem Monarchen.
pub(crate) fn bring(cur: &Island, next: &mut Island) {
    let Some(first) = next.stages.first_mut() else {
        return;
    };
    if first.companions.cfg.is_none() {
        return;
    }
    for c in cur.stages.iter().flat_map(|w| &w.companions.list) {
        let c = Companion {
            pay_key: None,
            pay_amount: 0,
            paying: false,
            cmd: CompanionCommand::default(),
            ..c.clone()
        };
        let lord = c.lord;
        settle(first, c, lord, "follow");
    }
}
