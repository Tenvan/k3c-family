//! B-1516: Wann der Vorrat in der Stadt aufgeht.

use k3c_sim::state::common::outer_wall;
use k3c_sim::state::{Site, World};

/// Weite der Stadt ohne Mauer, in Units.
const CITY_UNITS: f64 = 15.0;

/// Ob der Monarch bei `x` in der Stadt steht (innerhalb der Mauer seiner Seite) und dort ein Bau, ein Ausbau oder der
/// Burg-Ausbau auf Material wartet.
pub(super) fn short_in_city(w: &World, x: f64) -> bool {
    let away = x - w.hub_x;
    let side = if away < 0.0 { -1.0 } else { 1.0 };
    let edge = outer_wall(w, side).map_or(CITY_UNITS, |m| (m.x - w.hub_x).abs());
    // Bei einem fertigen Bau zählt sein Ausbau
    let short = |s: &Site| {
        let state = if s.state == "built" { &s.upgrade } else { &s.state };
        matches!(state.as_str(), "waitingMaterial" | "waitingNextIsland")
    };
    away.abs() <= edge && w.sites.iter().chain(w.hub_site.as_ref()).any(short)
}
