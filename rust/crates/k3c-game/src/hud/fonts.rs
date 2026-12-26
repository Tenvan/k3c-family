//! Farben, Maßstab und Schriftgröße der Anzeige (Port von `native/k3c-game/hud/fonts.go`, docs/rules/bedienung.md § 2):
//! Größen in px bezogen auf 1080 Bildpunkte Fensterhöhe, das Fenster skaliert sie mit seiner Höhe (`scale_of`).

use crate::view::cell::Cell;

/// Farbe als RGBA (Go: `color.RGBA`, vormultipliziert).
pub type Rgba = [u8; 4];

/// REF_HEIGHT ist die Bezugshöhe der Größen (Browser: GAME_HEIGHT).
pub const REF_HEIGHT: f64 = 1080.0;

pub const WHITE: Rgba = [255, 255, 255, 255];
pub const BLACK: Rgba = [0, 0, 0, 255];
pub const PAPER_C: Rgba = [0xff, 0xf1, 0xd0, 255];

/// Schriftgröße der Geschichtszeile (B-974).
pub const STORY_PX: f64 = 32.0;

/// scale_of ist der Maßstab des HUD in der Zelle c: Fensterhöhe / 1080. Die Zellen liegen übereinander (game/layout.go),
/// die Fensterhöhe ist also Zellenhöhe × Zahl der Zellen.
pub fn scale_of(c: &Cell, cells: i64) -> f64 {
    let h = (c.rect.dy() * cells.max(1)) as f64;
    if h <= 0.0 {
        return 1.0;
    }
    h / REF_HEIGHT
}

/// luminance ist die relative Helligkeit nach WCAG.
pub fn luminance(c: Rgba) -> f64 {
    let ch = |v: u8| -> f64 {
        let x = f64::from(v) / 255.0;
        if x <= 0.03928 {
            return x / 12.92;
        }
        ((x + 0.055) / 1.055).powf(2.4)
    };
    0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2])
}

/// contrast_ratio ist das Kontrastverhältnis zweier Farben nach WCAG (1 bis 21).
pub fn contrast_ratio(a: Rgba, b: Rgba) -> f64 {
    let (la, lb) = (luminance(a), luminance(b));
    (la.max(lb) + 0.05) / (la.min(lb) + 0.05)
}

/// rgb macht aus 0xRRGGBB eine Farbe mit Deckkraft alpha (0..1, vormultipliziert).
pub fn rgb(hex: u32, alpha: f64) -> Rgba {
    let a = alpha.clamp(0.0, 1.0);
    [
        (f64::from(hex >> 16 & 0xff) * a) as u8,
        (f64::from(hex >> 8 & 0xff) * a) as u8,
        (f64::from(hex & 0xff) * a) as u8,
        (255.0 * a) as u8,
    ]
}
