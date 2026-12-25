//! Reise des markierten Spielstands über der lebenden Welt: eine Goldlinie von Insel zu Insel statt des Kastens auf
//! Papier (`saves_preview.rs`). Besuchte Inseln sind gefüllte Rauten, offene nur gerandet, eine Krone zeigt den Ort.

use k3c_platform::Canvas;

use super::draw::{Painter, tint};
use super::layout::{Geom, Rgba, fade, rgb};
use super::saves_preview::{Preview, SAFE};
use super::scenic::{DUSK, GOLD, PALE};
use crate::art::gilt::{crown, facet, gem};

/// Halbmesser einer Insel, Abstand zweier Inseln einer Etappe und Höhe der Mitte im Fenster: am Himmel über der Burg
/// (px bei 1080p).
const ISLE: f64 = 17.0;
const STACK: f64 = 92.0;
const MIDDLE: f64 = 150.0;
/// Höhe der gemalten Trophäe auf einer besuchten Insel.
const TROPHY: f64 = 62.0;

/// Lage aller Inseln (Etappe, Platz darin, x, y) in der Breite `w` ab `x` um die Höhe `y`.
#[allow(clippy::cast_precision_loss)]
fn places(p: &Preview, (x, w): (f64, f64), y: f64, k: f64) -> Vec<(usize, usize, f64, f64)> {
    let n = p.cols.len().max(1) as f64;
    let mut out = Vec::new();
    for (i, col) in p.cols.iter().enumerate() {
        for j in 0..col.len() {
            let dy = (j as f64 - (col.len() as f64 - 1.0) / 2.0) * STACK * k;
            out.push((i, j, x + (i as f64 + 0.5) * w / n, y + dy));
        }
    }
    out
}

/// Raute mit der Farbe `clr`.
fn diamond(dst: &mut dyn Canvas, (x, y): (f64, f64), r: f64, clr: Rgba) {
    let p = |dx: f64, dy: f64| [x + dx, y + dy];
    facet(dst, &[p(0.0, -r), p(r, 0.0), p(0.0, r), p(-r, 0.0)], tint(clr));
}

impl Painter {
    /// Zeichnet die Reise rechts neben die Liste; ist dort zu wenig Platz, entfällt sie.
    #[allow(clippy::cast_precision_loss, clippy::cast_possible_truncation)]
    pub(super) fn world_preview(&mut self, dst: &mut dyn Canvas, g: &Geom, p: &Preview, a: f64) {
        let (k, ww) = (g.k, g.win.dx() as f64);
        let x = g.row_x + g.row_w + 0.02 * ww;
        let w = g.win.max.x as f64 - SAFE * ww - x;
        let most = p.cols.iter().map(Vec::len).max().unwrap_or(1).max(1) as f64;
        if !p.on || w < 3.4 * ISLE * k * p.cols.len() as f64 || w < 200.0 * k {
            return;
        }
        let y = g.win.min.y as f64 + MIDDLE.max(80.0 + (most - 1.0) * STACK / 2.0) * k;
        let at = places(p, (x, w), y, k);
        for (i, _, x0, y0) in &at {
            for (_, _, x1, y1) in at.iter().filter(|(j, ..)| *j == i + 1) {
                let mut line = |wide: f64, clr: Rgba| {
                    let c = [x0, y0, x1, y1].map(|v| *v as f32);
                    dst.stroke_line(c[0], c[1], c[2], c[3], (wide * k) as f32, tint(clr));
                };
                line(5.0, fade(DUSK, 0.45 * a));
                line(2.0, fade(GOLD, 0.85 * a));
            }
        }
        for (i, j, x, y) in at {
            let nd = &p.cols[i][j];
            diamond(dst, (x, y + 2.0 * k), (ISLE + 4.0) * k, fade(DUSK, 0.5 * a));
            diamond(dst, (x, y), ISLE * k, fade(GOLD, a));
            let stand = (x, y + 0.4 * ISLE * k);
            let trophy = nd.done && self.painted_trophy(dst, nd.painted, stand, TROPHY * k, a);
            if nd.done && !trophy {
                gem(dst, x, y, 0.72 * ISLE * k, a);
            } else if !nd.done {
                diamond(dst, (x, y), 0.76 * ISLE * k, fade(DUSK, a));
            }
            if nd.ship {
                let over = if trophy { TROPHY - 0.4 * ISLE + 2.0 } else { ISLE + 5.0 };
                crown(dst, x, y - over * k, 40.0 * k, a);
            }
        }
        let size = g.small_px;
        let (cx, mut y) = (x + w / 2.0, y + ((most - 1.0) * STACK / 2.0 + ISLE + 26.0) * k);
        let lines = self.wrap(&p.line, w, size, 2).into_iter().map(|l| (l, PALE));
        let numbers = self
            .wrap(&p.numbers, w, size, 1)
            .into_iter()
            .map(|l| (l, rgb(0xffe19c)));
        for (l, clr) in lines.chain(numbers).collect::<Vec<_>>() {
            let (lw, _) = self.measure(&l, size);
            self.shadowed(dst, &l, (cx - lw / 2.0, y), size, (clr, 0.94 * a));
            y += 1.3 * size;
        }
    }
}

#[cfg(test)]
#[path = "scenic_saves_tests.rs"]
mod scenic_saves_tests;
