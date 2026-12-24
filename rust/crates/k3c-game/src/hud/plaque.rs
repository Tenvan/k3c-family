//! Goldene Tasten-Plakette vor dem Aktions-Hinweis: Taste A und Steuerkreuz als Email im Goldkranz, Schultertasten und
//! Tasten der Tastatur als Goldplatte mit Beschriftung in Gold. Andere Tasten und fehlende Blätter zeigt `drawglyph.rs` wie überall.

use super::Hud;
use super::drawglyph::{is_key_glyph, is_shoulder};
use super::drawlean::Pen;
use super::drawtip::KEY_H;
use super::glyphs::Glyph;
use super::leanart::{CAP_CUT, Lay, lay, strip};
use super::paint::TextSlot;
use crate::art::gilt::GILT;
use crate::art::{Clip, Font};

/// Höhe der Blätter in Einheiten: runde Plakette und Goldplatte.
const ROUND_UNITS: f64 = 46.0;
const CAP_UNITS: f64 = 42.0;
/// Beschriftung und ihr Rand je Seite als Anteil der Höhe.
const LABEL: f64 = 0.56;
const SIDE: f64 = 0.36;

/// Wie eine Taste gezeichnet wird.
#[derive(Clone, Copy, Debug)]
enum Kind {
    Round(Clip),
    Cap,
    Glyph,
}

impl Hud {
    fn key_kind(&self, g: &Glyph) -> Kind {
        let art = &self.lean_art;
        let round = match g.key.as_str() {
            "pad:A" => art.key_a,
            "pad:UP" => art.key_up,
            _ => None,
        };
        let plate = is_key_glyph(g) || g.key.strip_prefix("pad:").is_some_and(is_shoulder);
        match (round, art.key_cap) {
            (Some(c), _) => Kind::Round(c),
            (None, Some(_)) if plate => Kind::Cap,
            _ => Kind::Glyph,
        }
    }

    /// Breite der Taste `g` vor dem Hinweis beim Maßstab `k`.
    pub(super) fn plaque_width(&mut self, f: Option<&Font>, p: i64, g: &Glyph, k: f64) -> f64 {
        self.key_width(f, p, TextSlot::menu_cap(0), g, KEY_H * k)
    }

    /// Breite der Taste `g` in der Höhe `h`, ihre Beschriftung im Element `slot`.
    pub(super) fn key_width(&mut self, f: Option<&Font>, p: i64, slot: TextSlot, g: &Glyph, h: f64) -> f64 {
        match self.key_kind(g) {
            Kind::Round(_) => h,
            Kind::Cap => {
                let (w, _) = self.paint.measure_text(f, p, slot, &g.label, LABEL * h);
                (w + 2.0 * SIDE * h).max(1.1 * h)
            }
            Kind::Glyph => self.glyph_width(f, p, slot, g, h),
        }
    }

    /// Zeichnet die Taste des Hinweises mittig bei `mid`; sie atmet leicht und lädt zum Drücken ein.
    pub(super) fn lean_key(&mut self, pen: &mut Pen, mid: (f64, f64), w: f64, a: f64) {
        let (g, h) = (&pen.lean.tip.key, KEY_H * pen.k);
        let beat = 0.5 + 0.5 * (pen.now * 4.0).sin();
        let size = (0.7 + 0.3 * a) * (1.0 + 0.035 * beat);
        self.paint
            .glow(pen.dst, mid, h * 1.05, 0xffcf70, (0.22 + 0.2 * beat) * a);
        self.gold_key(pen, TextSlot::menu_cap(0), g, mid, (w, h), size, a);
    }

    /// Taste `g` mittig bei `mid`, `size`-fach so groß wie ihre Breite und Höhe `(w, h)`.
    #[allow(clippy::too_many_arguments)] // Lage und Größe wie `lay`
    pub(super) fn gold_key(
        &mut self,
        pen: &mut Pen,
        slot: TextSlot,
        g: &Glyph,
        mid: (f64, f64),
        (w, h): (f64, f64),
        size: f64,
        a: f64,
    ) {
        match (self.key_kind(g), &self.lean_art.key_cap) {
            (Kind::Round(c), _) => lay(pen.dst, &c, 0, Lay::at(mid.0, mid.1, h * size / ROUND_UNITS, a)),
            (Kind::Cap, Some(c)) => {
                let half = w * size / 2.0;
                let ends = (mid.0 - half, mid.0 + half);
                strip(pen.dst, c, ends, mid.1, h * size / CAP_UNITS, CAP_CUT, a);
                let px = LABEL * h;
                let (tw, th) = self.paint.measure_text(pen.f.as_deref(), pen.p, slot, &g.label, px);
                let at = (mid.0 - tw / 2.0, mid.1 - 0.54 * th);
                pen.metal_text(GILT, &g.label, at, px, a);
            }
            // Glyphen kennen keine Deckkraft: Die Taste wächst mit der Blende
            _ => {
                let x = mid.0 - w * a / 2.0;
                self.draw_glyph(pen.dst, pen.f.as_deref_mut(), pen.p, slot, g, x, mid.1, h * a);
            }
        }
    }
}
