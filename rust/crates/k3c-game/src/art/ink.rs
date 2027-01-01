//! Farben und Farbhelfer der Anzeigen: eine Quelle für `hud` und `devtools`.

/// Farbe als RGBA (Go: `color.RGBA`, vormultipliziert).
pub type Rgba = [u8; 4];

pub const WHITE: Rgba = [255, 255, 255, 255];
pub const BLACK: Rgba = [0, 0, 0, 255];
pub const PAPER_C: Rgba = [0xff, 0xf1, 0xd0, 255];
/// Farbe längerer Texte: warmes Papierweiß; Zahlen und Titel tragen Metall.
pub const INK: Rgba = PAPER_C;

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

/// straight rechnet die vormultiplizierte Farbe clr (Go: `color.RGBA`) in die gerade Farbe, die `Canvas` für Rechtecke
/// und Tönungen erwartet (Go: `ColorScale.ScaleWithColor`).
pub fn straight(clr: Rgba) -> [f32; 4] {
    let a0 = f32::from(clr[3]) / 255.0;
    if a0 <= 0.0 {
        return [0.0; 4];
    }
    let [r, g, b, _] = clr.map(|v| (f32::from(v) / 255.0 / a0).min(1.0));
    [r, g, b, a0]
}
