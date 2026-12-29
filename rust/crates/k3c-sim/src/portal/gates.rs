//! B-1545, nur native Regeln: Schnellreise. Je Stufe steht ein Portal in der Stadt; wo ein Dämonenportal zerstört ist, baut
//! man gegen Münzen ein weiteres (Zahlziel `Gate`). Gereist wird über die Inselkarte (`island/gate_travel.rs`).
//! Gebaute Portale stehen in `World::gates` und im Spielstand. Kein rng.

use crate::combat::spots::{CombatSpot, SpotKind};
use crate::state::{World, WorldValues};

/// Ein Portal gilt an diesem Ort als gebaut.
fn built(w: &World, x: f64) -> bool {
    w.gates.iter().any(|g| (g - x).abs() < 0.01)
}

/// Alle Portale der Stufe von links nach rechts: die gebauten und, sobald es eines gibt, das der Stadt.
pub fn gates(w: &World, v: &WorldValues) -> Vec<f64> {
    if !v.native_rules || w.unfounded || w.gates.is_empty() {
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

#[cfg(test)]
#[path = "gates_tests.rs"]
mod gates_tests;
