//! Gezeichnete Tasten (B-911): Kreis, Kappe und Steuerkreuz aus Flächen. Sie stehen, wo das gemalte Blatt einer Taste fehlt
//! (`plaque.rs`). Nur Xbox-Symbole und Tastenkappen (AC-02), kein Zweig für andere Gerätefamilien.
//!
//! `Hud::glyph_width` misst eine Glyphe der Höhe `gh` (Beschriftung im Element `slot` des Spielers `p`), `Hud::draw_glyph`
//! zeichnet sie links an `x`, mittig an `y_mid`, und liefert dieselbe Breite. Alles liegt auf der Inhalts-Ebene (`Z_CONTENT`).

use k3c_platform::Canvas;

use super::Hud;
use super::fonts::{BLACK, Rgba, WHITE};
use super::glyphs::{Glyph, glyph_colors};
use super::layout::Rect;
use super::paint::{Painter, TextSlot};
use crate::art::Font;

/// Schriftgröße der Beschriftung je Glyph-Höhe.
pub const PAINT_LABEL_K: f64 = 0.5;

/// is_key_glyph: g ist eine Tastatur-Taste (Kappe mit Beschriftung).
pub fn is_key_glyph(g: &Glyph) -> bool {
    g.key.starts_with("key:")
}

/// is_shoulder: name ist eine Schultertaste (gemalt als Kappe mit ihrem Namen).
pub fn is_shoulder(name: &str) -> bool {
    matches!(name, "LB" | "RB" | "LT" | "RT")
}

/// pad_name ist der Teil des Schlüssels nach dem Doppelpunkt (Go: `strings.Cut`, ohne Doppelpunkt leer).
fn pad_name(g: &Glyph) -> &str {
    g.key.split_once(':').map_or("", |(_, n)| n)
}

/// colors: Füllung und Schrift der Glyph-Art name (None: unbekannt).
fn colors(name: &str) -> Option<[Rgba; 2]> {
    glyph_colors().into_iter().find(|(n, _)| *n == name).map(|(_, c)| c)
}

impl Hud {
    /// glyph_width ist die Breite der Glyph g bei Höhe gh, wie `draw_glyph` sie zeichnet; die Beschriftung misst es im
    /// Element slot des Spielers p.
    pub fn glyph_width(&mut self, f: Option<&Font>, p: i64, slot: TextSlot, g: &Glyph, gh: f64) -> f64 {
        let name = pad_name(g);
        if is_key_glyph(g) {
            let (tw, _) = self.paint.measure_text(f, p, slot, &g.label, gh * PAINT_LABEL_K);
            return f64::max(gh, tw + gh * 0.5);
        }
        if is_shoulder(name) {
            let (tw, _) = self.paint.measure_text(f, p, slot, name, gh * PAINT_LABEL_K);
            return f64::max(gh, tw + gh * 0.5);
        }
        gh
    }

    /// draw_glyph zeichnet eine Glyph der Höhe gh, links an x, mittig an y_mid, und liefert ihre Breite: Kreis mit
    /// Buchstabe (A, X, Y) bzw. Menu-Strichen, Kappe mit Beschriftung (Schultertasten, Tastatur), Steuerkreuz (UP, DOWN).
    #[allow(clippy::too_many_arguments)] // Signatur wie Go
    pub fn draw_glyph(
        &mut self,
        dst: &mut dyn Canvas,
        f: Option<&mut Font>,
        p: i64,
        slot: TextSlot,
        g: &Glyph,
        x: f64,
        y_mid: f64,
        gh: f64,
    ) -> f64 {
        let name = pad_name(g);
        let pad = colors("pad").unwrap_or([WHITE; 2]);
        if is_key_glyph(g) || is_shoulder(name) {
            let (cols, label) = if is_key_glyph(g) {
                (colors("key").unwrap_or(pad), g.label.as_str())
            } else {
                (pad, name)
            };
            let (tw, th) = self
                .paint
                .measure_text(f.as_deref(), p, slot, label, gh * PAINT_LABEL_K);
            let w = f64::max(gh, tw + gh * 0.5);
            let pt = &mut self.paint;
            pt.fill_top(dst, Rect::new(x, y_mid - gh / 2.0, w, gh), cols[0]);
            pt.frame(dst, Rect::new(x, y_mid - gh / 2.0, w, gh), 2.0, BLACK);
            pt.text(
                dst,
                f,
                label,
                x + (w - tw) / 2.0,
                y_mid - th / 2.0,
                gh * PAINT_LABEL_K,
                cols[1],
            );
            return w;
        }
        if name == "UP" || name == "DOWN" {
            paint_d_pad(dst, &self.paint, name == "UP", x, y_mid, gh);
            return gh;
        }
        let cols = colors(name).unwrap_or(pad);
        self.paint.circle(dst, x + gh / 2.0, y_mid, gh / 2.0, BLACK);
        self.paint.circle(dst, x + gh / 2.0, y_mid, gh / 2.0 - 2.0, cols[0]);
        if name == "MENU" {
            for dy in [-0.18, 0.0, 0.18] {
                let r = Rect::new(x + gh * 0.28, y_mid + dy * gh - 1.5, gh * 0.44, 3.0);
                self.paint.fill_top(dst, r, cols[1]);
            }
            return gh;
        }
        let (tw, th) = self.paint.measure_text(f.as_deref(), p, slot, name, gh * 0.6);
        self.paint
            .text(dst, f, name, x + (gh - tw) / 2.0, y_mid - th / 2.0, gh * 0.6, cols[1]);
        gh
    }
}

/// paint_d_pad malt das Steuerkreuz der Höhe gh mit der Marke oben (up) oder unten.
pub fn paint_d_pad(dst: &mut dyn Canvas, pt: &Painter, up: bool, x: f64, y_mid: f64, gh: f64) {
    let s = gh / 3.0;
    let pad = colors("pad").unwrap_or([WHITE; 2]);
    pt.fill_top(dst, Rect::new(x + s - 2.0, y_mid - gh / 2.0, s + 4.0, gh), BLACK);
    pt.fill_top(dst, Rect::new(x - 2.0, y_mid - s / 2.0 - 2.0, gh + 4.0, s + 4.0), BLACK);
    pt.fill_top(dst, Rect::new(x + s, y_mid - gh / 2.0 + 2.0, s, gh - 4.0), pad[0]);
    pt.fill_top(dst, Rect::new(x, y_mid - s / 2.0, gh, s), pad[0]);
    let ty = if up {
        y_mid - gh / 2.0 + 5.0
    } else {
        y_mid + s / 2.0 + 1.0
    };
    pt.fill_top(dst, Rect::new(x + s + 3.0, ty, s - 6.0, s - 6.0), pad[1]);
}
