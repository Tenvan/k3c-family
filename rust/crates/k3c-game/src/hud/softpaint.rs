//! Weiche Zeichenmittel des knappen Modus: Schatten und Schein ohne Kante, Schrift mit auslaufender dunkler Kontur,
//! schmaler Balken.

use std::f64::consts::FRAC_PI_8;

use k3c_platform::{Canvas, Rect as PRect, TexId};

use super::fonts::{Rgba, rgb};
use super::layout::Rect;
use super::paint::{DISC_PX, Painter, Z_BOX, Z_CONTENT, stencil_pixels, straight};
use crate::art::{Font, OUTLINE8, scale_alpha};

/// Ringe der weichen Kontur von außen nach innen: Abstand in Pixeln bei Schriftgröße 30 und Deckkraft je Ring.
const RINGS: [(f64, f64); 3] = [(3.6, 0.09), (2.3, 0.18), (1.1, 0.42)];
/// Kleine Schrift kommt mit zwei Ringen aus: Bei langen Zeilen zählt jeder Durchgang, Stufen sieht man dort nicht.
const SMALL_RINGS: [(f64, f64); 2] = [(2.8, 0.16), (1.1, 0.42)];
const SMALL_PX: f64 = 34.0;
/// In großer Schrift sähe man die einzelnen Abzüge der Kontur: ein Ring mehr, dafür jeder schwächer.
const LARGE_RINGS: [(f64, f64); 4] = [(3.0, 0.07), (2.2, 0.12), (1.4, 0.2), (0.7, 0.4)];
const LARGE_PX: f64 = 60.0;

/// Weicher Fleck: in der Mitte dicht, zum Rand ohne Kante.
fn soft_cov(x: f64, y: f64) -> f64 {
    let r = f64::from(DISC_PX) / 2.0;
    let d = ((x - r).hypot(y - r) / r).min(1.0);
    let t = 1.0 - d;
    t * t * (3.0 - 2.0 * t)
}

/// Auslaufende dunkle Kontur um die Schrift bei `at`, ohne die Schrift selbst.
pub(super) fn halo(dst: &mut dyn Canvas, f: &mut Font, text: &str, at: (f64, f64), px: f64, a: f64) {
    if f.fallback {
        return;
    }
    let d = (px / 30.0).clamp(0.6, 1.5);
    // Viele Durchgänge summieren sich: Beim Einblenden käme sonst zuerst ein grauer Schatten, dann erst das Metall
    let a = a * a;
    let rings: &[(f64, f64)] = match px {
        p if p < SMALL_PX => &SMALL_RINGS,
        p if p < LARGE_PX => &RINGS,
        _ => &LARGE_RINGS,
    };
    for (i, (reach, dark)) in rings.iter().enumerate() {
        // Jeder zweite Ring um einen halben Schritt gedreht: Die Abzüge liegen in den Lücken der Nachbarn
        let (s, c) = if i % 2 == 0 { (0.0, 1.0) } else { FRAC_PI_8.sin_cos() };
        let black = rgb(0, dark * a);
        for o in OUTLINE8 {
            let (x, y) = (o[0] * c - o[1] * s, o[0] * s + o[1] * c);
            f.draw(dst, text, at.0 + x * d * reach, at.1 + y * d * reach, px, black);
        }
    }
}

impl Painter {
    fn soft_tex(&mut self, dst: &mut dyn Canvas) -> TexId {
        let n = DISC_PX;
        *self
            .soft
            .get_or_insert_with(|| dst.texture(&stencil_pixels(soft_cov), n, n))
    }

    /// Weicher Schein in Farbe `clr` um `at`, unter allem Inhalt.
    pub(super) fn glow(&mut self, dst: &mut dyn Canvas, at: (f64, f64), r: f64, clr: u32, alpha: f64) {
        if alpha <= 0.0 || r <= 0.0 {
            return;
        }
        let (tex, n) = (self.soft_tex(dst), DISC_PX as f32);
        dst.layer(Z_BOX);
        dst.sprite(
            tex,
            PRect::new(0.0, 0.0, n, n),
            PRect::new((at.0 - r) as f32, (at.1 - r) as f32, (2.0 * r) as f32, (2.0 * r) as f32),
            straight(rgb(clr, alpha)),
        );
    }

    /// Weicher dunkler Schatten hinter dem Text in `r`.
    pub(super) fn shade(&mut self, dst: &mut dyn Canvas, r: Rect, alpha: f64) {
        self.shade_by(dst, r, (r.h * 2.6, r.h * 0.9), alpha);
    }

    /// Wie `shade`, eng um große Schrift: Der Himmel daneben behält sein Licht.
    pub(super) fn shade_near(&mut self, dst: &mut dyn Canvas, r: Rect, alpha: f64) {
        self.shade_by(dst, r, (r.h * 0.5, r.h * 0.25), alpha);
    }

    fn shade_by(&mut self, dst: &mut dyn Canvas, r: Rect, (mx, my): (f64, f64), alpha: f64) {
        let (tex, n) = (self.soft_tex(dst), DISC_PX);
        dst.layer(Z_BOX);
        dst.sprite(
            tex,
            PRect::new(0.0, 0.0, n as f32, n as f32),
            PRect::new(
                (r.x - mx) as f32,
                (r.y - my) as f32,
                (r.w + 2.0 * mx) as f32,
                (r.h + 2.0 * my) as f32,
            ),
            straight(rgb(0, 0.5 * alpha)),
        );
    }

    /// Schrift mit weicher dunkler Kontur: innen dicht, außen auslaufend.
    #[allow(clippy::too_many_arguments)] // Lage, Größe, Farbe wie `text`
    pub(super) fn soft_text(
        &self,
        dst: &mut dyn Canvas,
        f: Option<&mut Font>,
        s: &str,
        x: f64,
        y: f64,
        px: f64,
        clr: Rgba,
        a: f64,
    ) {
        let Some(f) = f.filter(|_| a > 0.0 && !s.is_empty()) else {
            return;
        };
        dst.layer(Z_CONTENT);
        let (x, y) = (x.round(), y.round());
        halo(dst, f, s, (x, y), px, a);
        f.draw(dst, s, x, y, px, scale_alpha(clr, a));
    }

    /// Schmaler Balken mit weichem Grund.
    pub(super) fn slim_bar(&self, dst: &mut dyn Canvas, r: Rect, share: f64, clr: u32, a: f64) {
        self.fill_top(dst, r, rgb(0, 0.55 * a));
        let e = r.h * 0.2;
        let w = (r.w - 2.0 * e) * share.clamp(0.0, 1.0);
        self.fill_top(dst, Rect::new(r.x + e, r.y + e, w, r.h - 2.0 * e), rgb(clr, a));
    }
}
