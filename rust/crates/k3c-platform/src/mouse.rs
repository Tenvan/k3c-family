//! Maus je Takt: Zeiger und Linksklick in logischen Koordinaten der Zeichenfläche ([`crate::Canvas::size`]). Das
//! Spiel braucht sie nur auf der Werte-Seite der Entwickler; Menüs und Spielfiguren hören nicht auf sie.

use crate::LOGICAL;

/// Zeiger und Klick; das Backend füllt sie zwischen zwei Takten.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct MouseState {
    /// Zeiger; `None` = außerhalb des Fensters.
    pub at: Option<(f32, f32)>,
    /// Stelle des Linksklicks seit dem letzten Takt.
    pub clicked: Option<(f32, f32)>,
}

impl MouseState {
    pub fn move_to(&mut self, x: f32, y: f32) {
        self.at = Some((x, y));
    }

    /// Der Zeiger verlässt das Fenster; ein Klick dieses Takts bleibt.
    pub fn leave(&mut self) {
        self.at = None;
    }

    /// Linke Taste gedrückt; ohne Zeiger im Fenster geschieht nichts.
    pub fn click(&mut self) {
        self.clicked = self.at.or(self.clicked);
    }

    pub(crate) fn end_step(&mut self) {
        self.clicked = None;
    }
}

/// Punkt `px` im Fenster der Größe `size` (Pixel) auf der Zeichenfläche der Breite `width`; `None` ohne Fläche
/// (minimiert).
pub(crate) fn to_logical(px: (f64, f64), size: (u32, u32), width: f32) -> Option<(f32, f32)> {
    if size.0 == 0 || size.1 == 0 {
        return None;
    }
    let x = px.0 / f64::from(size.0) * f64::from(width);
    let y = px.1 / f64::from(size.1) * f64::from(LOGICAL.1);
    Some((x as f32, y as f32))
}

#[cfg(test)]
#[path = "mouse_tests.rs"]
mod tests;
