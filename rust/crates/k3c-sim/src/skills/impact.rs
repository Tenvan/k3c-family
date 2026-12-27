//! B-1506: Zauber mit Flugzeit wirken erst, wenn sie ankommen (native Regeln). Die Anzeige rechnet mit denselben Zeiten
//! (`k3c-game` › `art::spelltime`).

use super::cast_effect;
use super::caster::spell_center;
use crate::state::World;
use crate::state::shared::CROWN_ENEMY;
use crate::state::shared::PendingCast;
use k3c_data::monarch::SkillEffect;

/// Sekunden vom Wirken bis zum Einschlag der Fertigkeit `skill`; `None`: wirkt sofort.
pub fn flight(skill: &str) -> Option<f64> {
    match skill {
        "fireball" => Some(0.62),
        "meteor" => Some(1.35),
        "iceWall" => Some(0.45),
        "lightningStorm" => Some(0.60),
        "heal" => Some(0.25),
        "groupHeal" | "resurrection" => Some(0.35),
        _ => None,
    }
}

/// Ob der fliegende Zauber `e` von `pi` jetzt ein Ziel hat; ohne Ziel kostet er nichts (B-321).
pub(super) fn has_target(w: &World, pi: usize, e: &SkillEffect) -> bool {
    let px = w.players[pi].x;
    match e.r#type.as_str() {
        "areaDamage" | "slow" | "damageOverTime" => spell_center(w, pi, e).is_some(),
        "heal" => {
            let hurt = |t: &crate::state::Troop| t.hp > 0.0 && t.hp < t.max_hp;
            w.troops.iter().any(|t| hurt(t) && (t.x - px).abs() <= e.range)
        }
        "reviveCrown" => w.players.iter().any(|q| {
            let lies = |c: &crate::state::Crown| c.state != CROWN_ENEMY && (c.x - px).abs() <= e.radius;
            q.crown.as_ref().is_some_and(lies)
        }),
        _ => true,
    }
}

/// Schickt den Zauber von Spieler `pi` los; `(at, radius)` ist der Wirkort beim Wirken.
pub(super) fn launch(w: &mut World, pi: usize, e: &SkillEffect, (at, radius): (f64, f64), wait: f64, echo: bool) {
    let from = w.players[pi].id;
    let cast = PendingCast {
        wait,
        from,
        effect: e.clone(),
        x: at,
        area: radius > 0.0,
        echo,
    };
    w.combat.casts.push(cast);
}

/// Lässt die fliegenden Zauber weiterfliegen und die angekommenen am gezielten Ort wirken.
pub fn step_casts(w: &mut World, dt: f64) {
    if w.combat.casts.is_empty() {
        return;
    }
    let mut flying = std::mem::take(&mut w.combat.casts);
    flying.retain_mut(|c| {
        c.wait -= dt;
        if c.wait > 1e-9 {
            return true;
        }
        land(w, c);
        false
    });
    flying.append(&mut w.combat.casts);
    w.combat.casts = flying;
}

/// Der Zauber wirkt, als stünde der Wirkende am Ziel; ein Flächenzauber trifft nur, was dann im Umkreis ist.
fn land(w: &mut World, c: &PendingCast) {
    let Some(pi) = w.players.iter().position(|p| p.id == c.from) else {
        return;
    };
    let here = w.players[pi].x;
    w.players[pi].x = c.x;
    w.combat.aim = c.area.then_some(c.x);
    for _ in 0..=u8::from(c.echo) {
        let _ = cast_effect(w, pi, &c.effect);
    }
    w.combat.aim = None;
    w.players[pi].x = here;
}

#[cfg(test)]
#[path = "impact_tests.rs"]
mod impact_tests;
