//! Wann die Bilder der gemalten Seekarte gebraucht werden (B-1382, NW8.3): solange ein Monarch nahe am fertigen Schiff
//! steht und während der Fahrt; dazu die Fahrzeit der gemalten Überfahrt. Der Abstand steht in sea-chart.json.

use k3c_platform::Canvas;

use super::Game;
use super::voyage::voyage_seconds;
use crate::hud::seekarte_input::SHIP_KIND;
use crate::view::frame::Frame;

/// Ob ein Monarch höchstens `near` Units vom fertigen Schiff steht (der Wechselpunkt ist dann offen).
pub fn near_ship(f: &Frame, near: f64) -> bool {
    f.seats.iter().any(|seat| {
        let world = f.stage(seat.stage).and_then(|s| s.world.as_deref());
        let (Some(m), Some(w)) = (f.monarch(seat.player), world) else {
            return false;
        };
        w.island_switch.as_ref().is_some_and(|s| s.open)
            && w.sites.iter().any(|s| s.kind == SHIP_KIND && (m.x - s.x).abs() <= near)
    })
}

impl Game {
    /// Ob die Karten gemalt sind (gemalte Grafik geladen).
    fn painted_chart(&self) -> bool {
        let lib = self.parts.art.as_ref().and_then(|a| a.library());
        lib.is_some_and(|l| l.borrow().packs.is_some())
    }

    /// Fragt das Paket der Karte an, wenn es gleich gebraucht wird; es lädt neben dem Spiel.
    pub(super) fn feed_chart(&mut self, c: &mut dyn Canvas, room: &mut u64) {
        let Ok(rule) = k3c_data::scenes_sea::sea_chart() else {
            return;
        };
        if !self.voy.on && !near_ship(&self.frame, rule.load.near) {
            return;
        }
        let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) else {
            return;
        };
        let mut lib = lib.borrow_mut();
        // Ein Ladebild ist gleich wieder weg; bis dahin wartet das Vorladen, nur die Fahrt nicht
        if self.voy.on || lib.chart_held() || !lib.stills_busy() {
            lib.chart_share(c, room);
        }
    }

    /// Fahrzeit: die der gemalten Karte, auf Papier die aus data/native.json.
    pub(super) fn voyage_duration(&self) -> f64 {
        match k3c_data::scenes_sea::sea_chart() {
            Ok(rule) if self.painted_chart() => rule.voyage.seconds,
            _ => voyage_seconds(),
        }
    }
}

#[cfg(test)]
#[path = "chart_tests.rs"]
mod chart_tests;
