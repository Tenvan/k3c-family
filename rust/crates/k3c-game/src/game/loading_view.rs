//! Welches gemalte Ladebild gilt (B-1383): beim Start und Laden das der Welt, in einer Tiefe das der Ebene. Es steht
//! auf dem Ladebildschirm und über der Hälfte, deren Ebene beim Wechsel noch lädt.

use k3c_platform::{Canvas, Rect};

use crate::art::{LAYERS, Library, STANDARD_WORLD, WorldViews, draw_view};
use crate::game::Game;

/// Ob es gemalte Weltbilder gibt; dann lädt das Menü die großen Papierblätter nicht.
pub(super) fn painted_worlds(lib: &Library) -> bool {
    WorldViews::shared()
        .of(STANDARD_WORLD)
        .is_some_and(|v| lib.still_has(&v.card))
}

impl Game {
    /// Das gemalte Ladebild der Ebene in der Welt der aktuellen Insel (`""` ohne Zuordnung).
    pub(in crate::game) fn loading_view(&self, level: &str) -> &'static str {
        let island = &self.frame.campaign.island;
        let route = self.frame.route.iter().find(|r| r.id == *island);
        let world = route.map_or(STANDARD_WORLD, |r| r.world.as_str());
        WorldViews::shared().loading(level, world)
    }

    /// Gibt frei, was im letzten Bild niemand gezeichnet hat.
    pub(super) fn turn_stills(&mut self, c: &mut dyn Canvas) {
        let at_once = !self.args.shots.is_empty();
        let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) else {
            return;
        };
        let mut lib = lib.borrow_mut();
        lib.stills.at_once = at_once;
        lib.turn_stills(c);
    }

    /// Ob das Ladebild der Ebene zuletzt ganz über einer dunklen Hälfte stand. Lädt es noch, bleibt die Blende schwarz: Sonst
    /// erschiene es mitten im Aufblenden.
    pub(super) fn view_stands(&self, level: &str) -> bool {
        let id = self.loading_view(level);
        self.parts.art.as_ref().and_then(|a| a.library()).is_some_and(|lib| {
            let lib = lib.borrow();
            !lib.chart_held() && LAYERS.iter().all(|(anim, _)| lib.still_clip(id, anim).is_some())
        })
    }

    /// Das Ladebild über der dunklen Hälfte des Spielers `player`, mit der Deckkraft der Blende.
    pub(in crate::game) fn draw_veil_view(&self, c: &mut dyn Canvas, player: i64, area: Rect, alpha: f32) {
        let seat = self.frame.seats.iter().find(|s| s.player == player);
        let stage = seat.and_then(|s| self.frame.stage(s.stage));
        let id = stage.map_or("", |s| self.loading_view(&s.level));
        let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) else {
            return;
        };
        let mut lib = lib.borrow_mut();
        if lib.chart_held() {
            return; // Karte und Ladebild zugleich wären zu viel für die Grafikkarte: Die Hälfte bleibt so lange schwarz
        }
        if alpha > 0.0 && !id.is_empty() && lib.still_has(id) && lib.still(id, c) {
            draw_view(c, &lib, id, area, self.frame.clock, alpha);
        }
    }
}

#[cfg(test)]
#[path = "loading_view_tests.rs"]
mod loading_view_tests;
