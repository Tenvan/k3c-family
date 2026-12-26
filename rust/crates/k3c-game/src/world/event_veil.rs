//! Schleier der Welt-Events (WE8.8, B-995): Sandsturm und Nebel legen in ihrer Nacht einen Schleier über die Oberfläche
//! (Tiefe 0). Das Spiel zeichnet nur; Art und Nacht kommen aus `World::night_events` und `cycle.phase` der Sim (WE8.7).
//! Zwei Schleier in derselben Nacht: der mit der größeren Deckkraft gilt, sie überlagern sich nicht.

use k3c_platform::{Canvas, Rect};

use crate::view::cell::{Cell, Rectangle};
use crate::view::frame::Frame;
pub use crate::view::weather::{FOG_VEIL, SANDSTORM_VEIL, veil_of};
use crate::world::stage_of;

/// Der Schleier der Stufe, die die Zelle zeigt.
fn veil_in(f: &Frame, c: &Cell) -> Option<[f32; 4]> {
    veil_of(stage_of(f, c)?.world.as_deref()?)
}

/// Legt den Schleier der Nacht über die ganze Zelle, denn Ufer und Wasser gehören zum Bild. `dusty`: Den Sandsturm trägt der
/// gemalte Staub (`fx::painted_weather`); der Schleier färbt nur noch das Band der Figuren mit.
pub fn draw_painted_veil(dst: &mut dyn Canvas, f: &Frame, c: &Cell, dusty: bool) {
    if let Some(mut col) = veil_in(f, c) {
        if dusty && col == SANDSTORM_VEIL {
            col[3] *= 0.5;
        }
        lay(dst, c.rect, col);
    }
}

#[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
fn lay(dst: &mut dyn Canvas, r: Rectangle, col: [f32; 4]) {
    dst.rect(
        Rect::new(r.min.x as f32, r.min.y as f32, r.dx() as f32, r.dy() as f32),
        col,
    );
}

#[cfg(test)]
#[path = "event_veil_tests.rs"]
mod event_veil_tests;
