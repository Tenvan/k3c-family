//! Tafelseiten über der lebenden Welt oder auf dunklem Grund: Tasten, Lizenzen und Lage der Insel (`table.rs`).

use k3c_platform::Canvas;

use super::draw::Painter;
use super::layout::fade;
use super::scenic::{DUSK, GOLD, PALE};
use super::scenic_map::MAP_H;
use super::table::{Table, TableGeom, cells};
use crate::art::gilt::{self, GILT, rule};
use crate::view::cell::{Cell, Rectangle};

/// Höhe einer Trennlinie.
const LINE_H: f64 = 1.45;

/// Lage der Tafel mit `n` Zeilen und Kopfzeile unter einer Karte der Höhe `map` (px bei 1080p): zwischen Titelstrich und
/// Hinweis, alle Zeilen gleich hoch.
#[allow(clippy::cast_precision_loss)]
pub(super) fn table_place(win: Rectangle, n: usize, map: f64) -> TableGeom {
    let k = win.dy() as f64 / 1080.0;
    let lines = (n + 1) as f64;
    let row_h = (58.0 * k).min((780.0 - map) * k / lines);
    TableGeom {
        x: win.min.x as f64 + 170.0 * k,
        y: win.min.y as f64 + (204.0 + map) * k,
        w: win.dx() as f64 - 340.0 * k,
        row_h,
        px: (28.0 * k).min(0.6 * row_h),
    }
}

impl Painter {
    /// Eine Tafel über der abgedunkelten Welt: Kopf in Gold, feine Linien statt Kästen.
    #[allow(clippy::cast_precision_loss)]
    pub fn world_table(&mut self, dst: &mut dyn Canvas, c: &Cell, tb: &mut Table, rise: f64) {
        let (win, k) = (c.rect, c.rect.dy() as f64 / 1080.0);
        let a = rise.clamp(0.0, 1.0);
        let (x0, y0) = (win.min.x as f64, win.min.y as f64);
        self.rect(dst, x0, y0, win.dx() as f64, win.dy() as f64, fade(DUSK, 0.72 * a));
        let map = if tb.map.is_empty() { 0.0 } else { MAP_H };
        let mut t = table_place(win, tb.rows.len(), map);
        let (x, w) = (t.x, t.w);
        self.with_title(|f| gilt::draw(dst, f, GILT, &tb.title, (x, y0 + 84.0 * k), 72.0 * k, a));
        rule(
            dst,
            (x, x + 560.0 * k),
            y0 + 174.0 * k,
            (1.6 * k).max(1.0),
            (false, true),
            a,
        );
        if map > 0.0 {
            self.isle_map(dst, &tb.map, (x, y0 + 190.0 * k, w), k, a);
        }
        if tb.fit != win || tb.px == 0.0 {
            tb.fit = win;
            tb.px = self.fit_table(tb, &t, 8.0 * k);
        }
        t.px = tb.px;
        for i in 0..=tb.rows.len() {
            let (x, y, w, h) = t.row(i);
            if i > 0 {
                // In 1280x720 ist ein echter Bildpunkt 1,5 logische hoch: Eine Linie der Höhe 1 verfehlte dort jede dritte
                // Zeile. Ganze y und diese Höhe treffen von 720 Zeilen an immer.
                self.rect(
                    dst,
                    x,
                    y.round(),
                    w,
                    LINE_H * k.max(1.0),
                    fade(GOLD, if i == 1 { 0.6 } else { 0.14 } * a),
                );
            }
            let clr = if i == 0 { fade(GOLD, a) } else { fade(PALE, 0.92 * a) };
            let mut tx = x;
            for (j, s) in cells(tb, i).iter().enumerate() {
                self.text(dst, s, tx, y + (h - 1.2 * t.px) / 2.0, t.px, clr);
                tx += tb.share[j] * w;
            }
        }
        self.text(dst, &tb.hint, x, y0 + 1018.0 * k, 23.0 * k, fade(PALE, 0.5 * a));
    }
}
