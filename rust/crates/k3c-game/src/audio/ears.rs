//! Die Ohren der lokalen Spieler: der sichtbare Ausschnitt jeder Zelle. Alles Gedämpfte rechnet mit dem lautesten Ohr, so
//! klingt es bei zwei Spielern für jeden richtig (aus `mix` ausgelagert, B-1338).

use super::events::Ear;
use crate::view::cell::{Cell, world_share};
use crate::view::frame::Frame;

/// Seitenverhältnis des Fensters für Frames ohne Zellen (Tests): Dann gilt eine feste Breite um den Monarchen.
pub const ASPECT: f64 = 16.0 / 9.0;

/// Sichtbare Breite einer Zelle in Units (Look-Profil: `world_share`). Im Split-Screen liegen die Zellen übereinander, jede
/// ist halb so hoch und zeigt doppelt so viel Breite.
pub fn span_per_seat() -> f64 {
    ASPECT * k3c_data::look::current().view_units / world_share()
}

/// Sammelt in `out` die Ausschnitte der lokalen Spieler, die in Stufe `stage` stehen: der sichtbare Bereich ihrer Zelle
/// (`Frame::cells`, Kamera), ohne Zelle die feste Breite um ihren Monarchen.
#[allow(clippy::cast_precision_loss)]
pub fn ears_in(f: &Frame, stage: i64, out: &mut Vec<Ear>) {
    out.clear();
    let span = span_per_seat() * f.seats.len().max(1) as f64;
    for s in f.seats.iter().filter(|s| s.stage == stage) {
        if let Some(e) = cell_ear(&f.cells, s.player) {
            out.push(e);
        } else if let Some(m) = f.monarch(s.player) {
            out.push(Ear { center: m.x, span });
        }
    }
}

/// Der sichtbare Bereich der Zelle des Spielers `player` (None ohne Zelle oder Maßstab).
pub fn cell_ear(cells: &[Cell], player: i64) -> Option<Ear> {
    let c = cells.iter().find(|c| c.player == player && c.camera.scale > 0.0)?;
    let (l, r) = c.camera.span();
    Some(Ear {
        center: (l + r) / 2.0,
        span: r - l,
    })
}
