//! B-1333: Entfernt sich ein Begleiter von seinem Monarchen, weitet sich dessen Bild in festen Grenzen
//! (`data/look.json › companion`). Reicht der kleinste Maßstab nicht, rückt die Kamera zum Begleiter; der Monarch bleibt im Bild.
//! Beides hängt nur an den Abständen, darum kommt das Bild von selbst zurück. Den Maßstab führt `layout_castle.rs` mit.

use k3c_data::look::{self, CompanionView};
use k3c_sim::companion::ViewSpan;

use crate::view::cell::{Camera, Cell};
use crate::view::frame::Frame;
use crate::world::camera::{FOLLOW_RATE, clamp_x, half_units};

/// Faktor auf den normalen Maßstab `c.camera.scale` der Zelle (eine von `n`), mit dem der Monarch bei `x` in der Mitte bleibt und `span` hineinpasst.
pub fn factor(v: &CompanionView, (c, n): (&Cell, usize), x: f64, span: ViewSpan) -> f64 {
    let scale = c.camera.scale.max(1e-6);
    let reach = (x - span.from).max(span.to - x).max(1e-6);
    let least = if n > 1 { v.min_factor } else { v.solo_min_factor };
    let floor = least.max(look::current().min_figure_px / look::MONARCH_UNITS / scale);
    (c.camera.half / reach / scale).max(floor).min(1.0)
}

/// Kamera-Mitte für den Monarchen bei `x`: so nah an `base` wie möglich, mit `span` im Bild. Passen zwei Begleiter an beiden
/// Enden nicht zusammen hinein, liegt sie dazwischen. Der Monarch hält immer `lord_margin_units` Abstand zum Rand.
pub fn center(v: &CompanionView, base: f64, half: f64, x: f64, span: ViewSpan) -> f64 {
    let (lo, hi) = (span.to - half, span.from + half);
    let want = if lo <= hi {
        base.clamp(lo, hi)
    } else {
        f64::midpoint(lo, hi)
    };
    let room = (half - v.lord_margin_units).max(0.0);
    want.clamp(x - room, x + room)
}

/// Um wie viel die Kamera eines Spielers gegenüber ihrer Regel gerückt ist.
#[derive(Clone, Copy, Debug, Default)]
pub struct Pull(f64);

impl Pull {
    /// Die Kamera des vorigen Takts ohne den Zug: So folgt die Regel dem Monarchen, als gäbe es keinen Begleiter.
    pub fn undo(self, prev: Camera) -> Camera {
        Camera {
            x: prev.x - self.0,
            ..prev
        }
    }

    /// Rückt die Kamera der Zelle, weich oder nach einem Schnitt (`jump`) sofort.
    pub fn apply(&mut self, f: &Frame, c: &mut Cell, jump: bool) {
        let base = c.camera.x;
        let goal = goal(f, c).unwrap_or(base) - base;
        self.0 = if jump || (goal - self.0).abs() < 0.01 {
            goal
        } else {
            self.0 + (goal - self.0) * FOLLOW_RATE
        };
        c.camera.x = base + self.0;
    }
}

fn goal(f: &Frame, c: &Cell) -> Option<f64> {
    let (x, span) = (f.monarch(c.player)?.x, f.companion_span(c)?);
    let half = half_units(&c.camera);
    let at = center(&look::current().companion, c.camera.x, half, x, span);
    Some(clamp_x(at, half, f.world(c)?.width_units))
}

#[cfg(test)]
#[path = "layout_companion_tests.rs"]
mod layout_companion_tests;
