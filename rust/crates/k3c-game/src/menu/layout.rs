//! Port von `native/k3c-game/menu/layout.go`.
//!
//! Farben, Zeilenzahl und Maße der Menü-Seiten. Alle Maße folgen der Fensterhöhe, damit 720p und 1080p gleich aussehen;
//! die Lage rechnet `scenic.rs`.

use crate::view::cell::Rectangle;

/// Rgba ist Gos `color.RGBA`: vormultipliziert, je Kanal ein `u8`.
pub type Rgba = [u8; 4];

/// MAX_ROWS ist die Höchstzahl sichtbarer Zeilen einer Seite (Lobby: 7; längere Listen rollen).
pub const MAX_ROWS: usize = 7;

/// Gos `rgb`: 0xRRGGBB, deckend.
pub const fn rgb(v: u32) -> Rgba {
    [(v >> 16) as u8, (v >> 8) as u8, v as u8, 255]
}

/// Schrift einer Fehlermeldung.
pub const COL_BAD: Rgba = rgb(0xff7a6e);

/// Geom sind die Maße einer Seite im Fenster `win`.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Geom {
    pub win: Rectangle,
    /// Maßstab gegenüber 1080p
    pub k: f64,
    pub title_y: f64,
    pub sub_y: f64,
    pub row_x: f64,
    pub row_w: f64,
    pub row_top: f64,
    pub row_h: f64,
    pub note_y: f64,
    pub hint_y: f64,
    pub title_px: f64,
    pub row_px: f64,
    pub small_px: f64,
}

/// Die Vergrößerung der Debug-Schrift (16 px hoch) für die Schriftgröße `size`, mindestens 1.
pub fn text_scale(size: f64) -> f64 {
    (size / 16.0).round().max(1.0)
}

/// Liefert `c` mit Deckkraft `a` (vormultipliziert); `as u8` schneidet ab wie Gos `uint8(...)`.
pub fn fade(c: Rgba, a: f64) -> Rgba {
    [
        (f64::from(c[0]) * a) as u8,
        (f64::from(c[1]) * a) as u8,
        (f64::from(c[2]) * a) as u8,
        (255.0 * a) as u8,
    ]
}
