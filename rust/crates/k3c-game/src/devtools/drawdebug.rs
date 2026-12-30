//! Port von `native/k3c-game/devtools/drawdebug.go`.
//!
//! Zeichnen des Debug-Overlays (F10): Formen aus `debuggeo` je Zelle, beschnitten auf deren Rechteck, und eine Zeile
//! mit der Kamera unten links. Auf der Seite Werte bleiben die Formen stehen, dazu kommt die Werte-Tafel.

use k3c_platform::{Canvas, Rect};

use super::DevOverlay;
use super::debuggeo::{
    GEO_CAMERA, GEO_CHUNK, GEO_COIN, GEO_EDGE, GEO_ENEMY, GEO_KINDS, GEO_MONARCH, GEO_SITE, GEO_STAND, GEO_STAND_TREE,
    GEO_TROOP, geometry,
};
use super::debugstands::{HATCH_GAP, hatch};
use super::look::{Area, Fonts, Measure, Sheet, Tone, measure_with};
use super::values::value_lines;
use crate::art::gilt::{BALM, EMBER, GILT, SILVER, STEEL};
use crate::art::ink::{rgb, straight};
use crate::art::{LINE_SPACING, Painted};
use crate::view::cell::{Cell, stats_rect};
use crate::view::devkeys::DEBUG_VALUES;
use crate::view::frame::Frame;

/// GEO_TONES sind die Farben je Art, aus den Verläufen der gemalten Anzeige: (Farbton, Deckkraft).
const GEO_TONES: [(u32, f64); GEO_KINDS] = {
    let mut c = [(0, 0.0); GEO_KINDS];
    c[GEO_MONARCH] = (GILT[3], 1.0);
    c[GEO_TROOP] = (STEEL[2], 1.0);
    c[GEO_ENEMY] = (EMBER[3], 1.0);
    c[GEO_COIN] = (GILT[1], 1.0);
    c[GEO_SITE] = (BALM[4], 1.0);
    c[GEO_CHUNK] = (STEEL[4], 0.8);
    c[GEO_EDGE] = (SILVER[0], 1.0);
    c[GEO_CAMERA] = (STEEL[3], 0.65);
    c[GEO_STAND] = (BALM[5], 0.6);
    c[GEO_STAND_TREE] = (BALM[3], 1.0);
    c
};

/// debug_px ist die Schriftgröße der Debug-Tafeln in einer Zelle der Höhe `dy`.
pub fn debug_px(dy: f64) -> f64 {
    (dy / 40.0).max(12.0)
}

/// camera_sheet ist die Zeile der Kamera unten links.
pub fn camera_sheet(c: &Cell, text: String, m: Measure) -> Sheet {
    let px = debug_px(c.rect.dy() as f64);
    let (tw, th) = m(&text, px, false);
    let plate = Area {
        x: c.rect.min.x as f64 + px / 2.0,
        y: c.rect.max.y as f64 - th - 1.5 * px,
        w: tw + px,
        h: th + px / 2.0,
    };
    let mut s = Sheet {
        plate,
        ..Sheet::default()
    };
    s.text(text, (plate.x + px / 2.0, plate.y + px / 4.0), px, Tone::Ink);
    s
}

/// values_sheet ist die Werte-Tafel oben rechts (unter der Anzeige oben rechts); passt sie nicht in die Zelle, wird die
/// Schrift kleiner.
pub fn values_sheet(c: &Cell, lines: &[String], m: Measure) -> Sheet {
    let r = c.rect;
    // unter der Uhr oben rechts
    let top = (stats_rect(r).dy() as f64).max(0.21 * r.dy() as f64);
    let mut px = debug_px(r.dy() as f64);
    let wide = |px: f64| lines.iter().map(|l| m(l, px, false).0).fold(0.0, f64::max);
    let n = lines.len() as f64;
    px = px.min((r.dy() as f64 - top) / (n * LINE_SPACING + 3.0));
    let fit = (r.dx() as f64 - 3.0 * px) / wide(px).max(1.0);
    px *= fit.min(1.0);
    let (w, line) = (wide(px) + px, px * LINE_SPACING);
    let plate = Area {
        x: r.max.x as f64 - w - px,
        y: r.min.y as f64 + top + px / 2.0,
        w,
        h: n * line + px,
    };
    let mut s = Sheet {
        plate,
        ..Sheet::default()
    };
    for (i, l) in lines.iter().enumerate() {
        let at = (plate.x + px / 2.0, plate.y + px / 2.0 + i as f64 * line);
        s.text(l.as_str(), at, px, Tone::Ink);
    }
    s
}

impl DevOverlay {
    /// draw_debug zeichnet die Geometrie der Zelle `c`.
    #[allow(clippy::cast_precision_loss, clippy::cast_possible_truncation)]
    pub(super) fn draw_debug(
        &mut self,
        dst: &mut dyn Canvas,
        fonts: &mut Fonts,
        art: Option<&Painted>,
        f: &Frame,
        c: &Cell,
    ) {
        let Some(w) = f.world(c) else { return };
        self.shapes.clear();
        geometry(&mut self.shapes, w, c);
        dst.clip(Some(c.rect.to_rect()));
        for s in &self.shapes {
            let (tone, a) = GEO_TONES[s.kind.min(GEO_KINDS - 1)];
            let clr = straight(rgb(tone, a));
            if s.x0 == s.x1 {
                dst.stroke_line(s.x0 as f32, s.y0 as f32, s.x1 as f32, s.y1 as f32, 1.0, clr);
                continue;
            }
            if s.kind == GEO_STAND {
                for l in hatch(s.x0, s.y0, s.x1, s.y1, HATCH_GAP) {
                    dst.stroke_line(l[0] as f32, l[1] as f32, l[2] as f32, l[3] as f32, 1.0, clr);
                }
            }
            let r = Rect::new(s.x0 as f32, s.y0 as f32, (s.x1 - s.x0) as f32, (s.y1 - s.y0) as f32);
            dst.stroke_rect(r, 1.5, clr);
        }
        if fonts.text.is_some() {
            let (l, r) = c.camera.span();
            let text = format!(
                "Kamera x {:.1} · {:.0} px/Unit · sichtbar {:.1}–{:.1} · Welt {:.0} Units",
                c.camera.x, c.camera.scale, l, r, w.width_units
            );
            let (camera, values) = {
                let measure = measure_with(fonts.text.as_deref(), None);
                let camera = camera_sheet(c, text, &measure);
                let values = (f.dev.debug == DEBUG_VALUES).then(|| {
                    self.lines.clear();
                    value_lines(&mut self.lines, f, c);
                    values_sheet(c, &self.lines, &measure)
                });
                (camera, values)
            };
            camera.draw(dst, fonts, art);
            if let Some(v) = values {
                v.draw(dst, fonts, art);
            }
        }
        dst.clip(None);
    }
}
