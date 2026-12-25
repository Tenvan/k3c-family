//! Rechenhilfen der Anzeige: Zelle als Rechteck, Schriftgröße zur Breite, Leerzeichen, Ort der Welt im Fenster.

use super::layout::Rect;
use crate::view::cell::{Cell, Rectangle};

/// Innenabstand einer Zeile Text in px bei 1080.
pub const BOX_PAD_X: f64 = 8.0;
pub const BOX_PAD_Y: f64 = 4.0;
/// So viel bleibt oben für Zeilen der Anzeige frei.
const TOP_FREE: f64 = 110.0;

/// rect_of rechnet ein ganzzahliges Fensterrechteck in px (Go: `rectOf`).
pub fn rect_of(r: Rectangle) -> Rect {
    Rect::new(r.min.x as f64, r.min.y as f64, r.dx() as f64, r.dy() as f64)
}

/// fit_px verkleinert die Schriftgröße px im Verhältnis, wenn ein Text der Breite w nicht in max_w passt (Meldung über
/// die Breite der Zelle, B-813); sonst bleibt sie. Stufen von 2 px (jede Größe ist eine eigene Schrift-Größe).
pub fn fit_px(px: f64, w: f64, max_w: f64) -> f64 {
    if w <= max_w || w <= 0.0 || max_w <= 0.0 {
        return px;
    }
    f64::max(2.0, (px * max_w / w / 2.0).floor() * 2.0)
}

/// space_w ist die Breite eines Leerzeichens in der Größe size (Abstand der Teile der Spielerkarte).
pub fn space_w(size: f64) -> f64 {
    size * 0.3
}

/// screen_at ist der Fenster-Punkt `h` Units über dem Boden bei Welt-x `x` in der Zelle; None außerhalb der Zelle.
pub fn screen_at(c: &Cell, x: f64, h: f64, k: f64) -> Option<(f64, f64)> {
    let sx = c.camera.screen_x(x);
    if sx < c.rect.min.x as f64 || sx > c.rect.max.x as f64 {
        return None;
    }
    Some((sx, (c.rect.min.y as f64 + TOP_FREE * k).max(c.screen_y(h))))
}
