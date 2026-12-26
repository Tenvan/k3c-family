//! Hilfen der props-Tests: Plätze als Literal, Blätter mit fester Größe und eine `FixedSimView` mit festen
//! Werten.

use std::rc::Rc;

use k3c_sim::state::{Player, Site, World};

use super::plan::Sheets;
use crate::view::cell::{Camera, new_camera, rect};
use crate::view::simview::{CombatSpot, SimView, SpotState};
use k3c_sim::economy::Economy;

/// `wall_at` ist eine Mauer an x (Go: `wallAt` in buildings_test.go).
pub fn wall_at(id: i64, x: f64, level: i64, state: &str) -> Site {
    Site {
        id,
        kind: "wall".to_string(),
        x,
        level,
        state: state.to_string(),
        ..Default::default()
    }
}

/// `FixedSimView` liefert in jedem Aufruf dieselben, vom Test gesetzten Werte.
#[derive(Debug, Clone, Default)]
pub struct FixedSimView {
    pub economy: Economy,
    pub gold_left: (i64, bool),
    pub payable: bool,
    pub needs_clearing: bool,
    pub shield_rack: (f64, i64, bool),
    pub combat_spots: Vec<CombatSpot>,
    pub at_lair: bool,
    pub spot_near: bool,
    pub spot_state: SpotState,
}

impl SimView for FixedSimView {
    fn economy_of(&self, _w: &World) -> Economy {
        self.economy.clone()
    }
    fn site_gold_left(&self, _w: &World, _s: &Site) -> (i64, bool) {
        self.gold_left
    }
    fn site_payable(&self, _w: &World, _s: &Site) -> bool {
        self.payable
    }
    fn site_needs_clearing(&self, _w: &World, _s: &Site) -> bool {
        self.needs_clearing
    }
    fn shield_rack(&self, _w: &World) -> (f64, i64, bool) {
        self.shield_rack
    }
    fn combat_spots(&self, _w: &World) -> Vec<CombatSpot> {
        self.combat_spots.clone()
    }
    fn at_lair(&self, _w: &World, _p: &Player) -> bool {
        self.at_lair
    }
    fn spot_near(&self, _w: &World, _s: &CombatSpot, _p: &Player) -> bool {
        self.spot_near
    }
    fn spot_state(&self, _w: &World, _s: &CombatSpot, _p: &Player) -> SpotState {
        self.spot_state
    }
}

/// `StubSheets`: Jedes Blatt ist geladen und eine Unit groß.
#[derive(Debug)]
pub struct StubSheets;

impl StubSheets {
    pub fn rc() -> Rc<dyn Sheets> {
        Rc::new(StubSheets)
    }
}

impl Sheets for StubSheets {
    fn size_of(&self, _asset: &str, _anim: &str) -> Option<(f64, f64)> {
        Some((1.0, 1.0))
    }
}

/// `camera`: Zelle 1280 × 360 um x, 27 Pixel je Unit.
pub fn camera(x: f64) -> Camera {
    new_camera(rect(0, 0, 1280, 360), x, 27.0)
}

#[test]
fn fixed_sim_view_liefert_feste_werte() {
    let v = FixedSimView {
        payable: true,
        shield_rack: (3.0, 2, true),
        ..Default::default()
    };
    let w = World::default();
    assert!(v.site_payable(&w, &Site::default()));
    assert_eq!(v.shield_rack(&w), (3.0, 2, true));
    assert!(!v.at_lair(&w, &Player::default()));
}
