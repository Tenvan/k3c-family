//! B-1545, nur native Regeln: Schnellreise. Je Stufe steht ein Portal in der Stadt; wo ein Dämonenportal zerstört ist, baut
//! man gegen Münzen ein weiteres (Zahlziel `Gate`). Ein neuer Druck auf Bezahlen an einem Portal springt zum nächsten in
//! Blickrichtung, am Ende herum. Gebaute Portale stehen in `World::gates` und im Spielstand. Kein rng.

use crate::combat::spots::{CombatSpot, SpotKind};
use crate::economy::find_pay_target;
use crate::state::island_ref::IslandRef;
use crate::state::{World, WorldValues};

/// Ein Portal gilt an diesem Ort als gebaut.
fn built(w: &World, x: f64) -> bool {
    w.gates.iter().any(|g| (g - x).abs() < 0.01)
}

/// Alle Portale der Stufe von links nach rechts: das der Stadt und die gebauten.
pub fn gates(w: &World, v: &WorldValues) -> Vec<f64> {
    if !v.native_rules || w.unfounded {
        return Vec::new();
    }
    let mut out = w.gates.clone();
    out.push(w.hub_x + v.economy.combat.gate_offset_units);
    out.sort_by(f64::total_cmp);
    out
}

/// Zahlziele zum Bauen: je zerstörtem Dämonenportal ohne Schnellreiseportal eines; `side` ist sein Platz in der Liste.
pub fn build_spots(w: &World, v: &WorldValues) -> Vec<CombatSpot> {
    if !v.native_rules {
        return Vec::new();
    }
    (w.portals_down.iter().enumerate())
        .filter(|(_, x)| !built(w, **x))
        .map(|(i, &x)| CombatSpot {
            kind: SpotKind::Gate,
            side: i as i64,
            x,
        })
        .collect()
}

/// Das Portal in Zahl-Reichweite von `x`.
fn gate_at(w: &World, v: &WorldValues, x: f64) -> Option<f64> {
    gates(w, v)
        .into_iter()
        .find(|g| (g - x).abs() <= v.economy.pay_range_units)
}

/// Wohin es von hier mit Blick `facing` geht; `None`, wenn hier kein Portal steht oder es nur dieses gibt.
pub fn destination(w: &World, v: &WorldValues, x: f64, facing: i64) -> Option<f64> {
    let here = gate_at(w, v, x)?;
    let all = gates(w, v);
    let i = all.iter().position(|g| *g == here)?;
    let step = if facing < 0 { all.len() - 1 } else { 1 };
    (all.len() > 1).then(|| all[(i + step) % all.len()])
}

/// Vor dem Zahlen: `true`, wenn der Druck dem Portal gehört (dann fällt keine Münze). Gesprungen wird nur beim neuen Druck.
pub fn step_travel(w: &mut World, v: &WorldValues, isl: Option<&IslandRef>, pi: usize, pay: (bool, bool)) -> bool {
    let (held, pressed) = pay;
    let p = &w.players[pi];
    if !held || gate_at(w, v, p.x).is_none() || find_pay_target(w, v, isl, p).is_some() {
        return false;
    }
    let Some(x) = destination(w, v, p.x, p.facing) else {
        return false; // nur ein Portal: die Münze darf fallen
    };
    if pressed {
        let p = &mut w.players[pi];
        (p.x, p.vx) = (x, 0.0);
    }
    true
}

#[cfg(test)]
#[path = "gates_tests.rs"]
mod gates_tests;
