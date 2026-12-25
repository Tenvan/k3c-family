//! Boss ohne ladbares Sheet (B-1322, B-993 › Ausnahmefälle): Sein Asset fällt vor dem Laden aus der Liste des Levels,
//! das Spiel läuft weiter und zeichnet ihn als Platzhalter; je Asset genau ein Log. Nur Boss-Sheets laden so weich, alle
//! andere Grafik hält weiter mit „Grafik fehlt“ an.

use k3c_platform::{Canvas, Rect};

use super::Actors;
use super::figures::Figure;
use crate::view::cell::Camera;

/// Breite des Platzhalters als Anteil der Spielhöhe der Figur.
const WIDTH_PER_HEIGHT: f64 = 0.6;
/// Farbe des Platzhalters (Magenta, fällt als fehlende Grafik auf).
const COLOR: [f32; 3] = [0.75, 0.2, 0.65];

impl Actors {
    /// Nimmt die nicht ladbaren Sheets aus `bosses` aus `assets` heraus und merkt sie als Platzhalter. Nur beim Planen
    /// eines Levels (liest Dateien), nie im Zeichenpfad. Ohne Bibliothek bleibt die Liste vollständig.
    pub(super) fn drop_unloadable_bosses(&self, assets: &mut Vec<String>, bosses: &[String]) {
        let Some(lib) = &self.lib else {
            return;
        };
        let lib = lib.borrow();
        let mut placeholders = self.placeholders.borrow_mut();
        for asset in bosses {
            if lib.usable(asset) {
                placeholders.remove(asset);
                continue;
            }
            assets.retain(|a| a != asset);
            if placeholders.insert(asset.clone()) {
                k3c_platform::log::warn(
                    "🚫 Boss-Sheet fehlt oder ist kaputt, der Boss erscheint als Platzhalter",
                    &[("asset", asset)],
                );
            }
        }
    }

    /// Ob das Sheet `asset` fehlt und als Platzhalter erscheint. Ohne Allokation.
    pub(super) fn is_placeholder(&self, asset: &str) -> bool {
        self.placeholders.borrow().contains(asset)
    }
}

/// Zeichnet den Platzhalter der Figur `fg`: ein Block in ihrer Spielhöhe mit dem Fußpunkt bei Welt-x `x`, Bild-y `y`.
#[allow(clippy::cast_possible_truncation)]
pub(super) fn draw_placeholder(dst: &mut dyn Canvas, k: &Camera, fg: &Figure, x: f64, y: f64) {
    let width = fg.look.height * WIDTH_PER_HEIGHT;
    if !k.visible(x, width) {
        return;
    }
    let (w, h) = (width * k.scale, fg.look.height * k.scale);
    #[cfg(test)]
    crate::art::asked::form("Platzhalter");
    let [r, g, b] = COLOR;
    dst.rect(
        Rect::new((k.screen_x(x) - w / 2.0) as f32, (y - h) as f32, w as f32, h as f32),
        [r, g, b, fg.alpha as f32],
    );
}

#[cfg(test)]
#[path = "placeholder_tests.rs"]
mod placeholder_tests;
