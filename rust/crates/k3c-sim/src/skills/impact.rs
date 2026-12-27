//! B-1506: Zauber mit Flugzeit wirken erst, wenn sie ankommen (native Regeln). Die Anzeige rechnet mit denselben Zeiten
//! (`k3c-game` › `art::spelltime`).

use super::cast_effect;
use crate::state::World;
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
    let mut e = c.effect.clone();
    if c.area {
        e.range = e.radius;
    }
    w.players[pi].x = c.x;
    for _ in 0..=u8::from(c.echo) {
        let _ = cast_effect(w, pi, &e);
    }
    w.players[pi].x = here;
}

#[cfg(test)]
#[path = "impact_tests.rs"]
mod impact_tests;
