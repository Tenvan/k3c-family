//! Blätter ohne die leeren Ränder ihrer Bilder: Ein Wesen, das weit ausholt, hat in jedem anderen Bild viel Luft um sich. Jedes
//! Bild behält nur seine Punkte, die Zeichenfläche rechnet die Stelle beim Zeichnen um; der Aufrufer merkt davon nichts (B-1417).

use crate::{Affine, Rect};

/// Lage und Größe der Stücke sind Vielfache hiervon: Die Verkleinerungsstufen kommen dann Punkt für Punkt gleich heraus.
const STEP: usize = 4;
/// So viele leere Punkte bleiben um jedes Bild: Lichtkante und Filter greifen daneben.
const PAD: usize = 2;
/// Größte Kante des dichten Blatts.
const EDGE: usize = 4096;

/// Ein Stück des Blatts: Lage im ursprünglichen und im dichten Blatt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct Part {
    from: (usize, usize),
    to: (usize, usize),
    size: (usize, usize),
}

/// Raster eines Blatts: Bilder, Größe eines Bildes, Bilder je Zeile.
#[derive(Clone, Copy, Debug)]
pub struct Grid {
    pub frames: usize,
    pub frame: (usize, usize),
    pub columns: usize,
}

/// Wo die Bilder eines Blatts im dichten Blatt liegen.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Cut {
    frame: (usize, usize),
    columns: usize,
    parts: Vec<Part>,
    size: (usize, usize),
}

impl Cut {
    /// Sucht in jedem Bild des Blatts `rgba` (RGBA8, `size` groß) das kleinste Rechteck mit Farbe und legt sie dicht.
    pub fn new(rgba: &[u8], size: (usize, usize), grid: Grid) -> Cut {
        let (columns, n) = (grid.columns.max(1), grid.frames);
        // Glut kann deckend schwarz sein: Dann zählt nur ihre Farbe
        let solid = rgba.as_chunks::<4>().0.iter().all(|p| p[3] == 255);
        let filled = |p: &[u8; 4]| p[..3] != [0; 3] || (p[3] != 0 && !solid);
        let mut parts: Vec<Part> = (0..n)
            .map(|i| {
                let at = (i % columns * grid.frame.0, i / columns * grid.frame.1);
                let end = ((at.0 + grid.frame.0).min(size.0), (at.1 + grid.frame.1).min(size.1));
                bounds(rgba, size, (at, end), filled)
            })
            .collect();
        let size = shelve(&mut parts);
        Cut {
            frame: (grid.frame.0.max(1), grid.frame.1.max(1)),
            columns,
            parts,
            size,
        }
    }

    /// Größe des dichten Blatts.
    pub fn size(&self) -> (usize, usize) {
        self.size
    }

    /// Das dichte Blatt zu `rgba`, das so groß ist wie das Blatt aus [`Cut::new`] und `wide` Punkte breit.
    pub fn apply(&self, rgba: &[u8], wide: usize) -> Vec<u8> {
        let mut out = vec![0; self.size.0 * self.size.1 * 4];
        for p in &self.parts {
            for y in 0..p.size.1 {
                let s = ((p.from.1 + y) * wide + p.from.0) * 4;
                let d = ((p.to.1 + y) * self.size.0 + p.to.0) * 4;
                let row = p.size.0.min(wide.saturating_sub(p.from.0)) * 4;
                if let Some(line) = rgba.get(s..s + row) {
                    out[d..d + row].copy_from_slice(line);
                }
            }
        }
        out
    }

    /// Ausschnitt `src` des ursprünglichen Blatts im dichten Blatt und die passende Abbildung; `None`, wenn dort nichts ist. Der
    /// Ausschnitt liegt in einem Bild.
    #[allow(
        clippy::cast_precision_loss,
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss
    )]
    pub(crate) fn place(&self, src: Rect, tf: Affine) -> Option<(Rect, Affine)> {
        let cell = |v: f32, len: usize| (v.max(0.0) / len as f32) as usize;
        let (cx, cy) = (
            cell(src.x + src.w / 2.0, self.frame.0),
            cell(src.y + src.h / 2.0, self.frame.1),
        );
        let p = self.parts.get(cy * self.columns + cx)?;
        let (px, py) = (p.from.0 as f32, p.from.1 as f32);
        let (x0, y0) = (src.x.max(px), src.y.max(py));
        let w = (src.x + src.w).min(px + p.size.0 as f32) - x0;
        let h = (src.y + src.h).min(py + p.size.1 as f32) - y0;
        if w <= 0.0 || h <= 0.0 {
            return None;
        }
        let (dx, dy) = (x0 - src.x, y0 - src.y);
        let to = Rect::new(p.to.0 as f32 + x0 - px, p.to.1 as f32 + y0 - py, w, h);
        let tf = Affine {
            tx: tf.tx + tf.a * dx + tf.b * dy,
            ty: tf.ty + tf.c * dx + tf.d * dy,
            ..tf
        };
        Some((to, tf))
    }
}

/// Kleinstes Rechteck mit Farbe zwischen `at` und `end`, samt Rand und auf ganze Schritte geweitet; leer ohne Farbe.
fn bounds(
    rgba: &[u8],
    (wide, high): (usize, usize),
    (at, end): ((usize, usize), (usize, usize)),
    filled: impl Fn(&[u8; 4]) -> bool,
) -> Part {
    let (mut lo, mut hi) = (end, at);
    for y in at.1..end.1 {
        let (row, _) = rgba[(y * wide + at.0) * 4..(y * wide + end.0.max(at.0)) * 4].as_chunks::<4>();
        let Some(first) = row.iter().position(&filled) else {
            continue;
        };
        let last = row.iter().rposition(&filled).unwrap_or(first);
        lo = (lo.0.min(at.0 + first), lo.1.min(y));
        hi = (hi.0.max(at.0 + last + 1), y + 1);
    }
    let from = (down(lo.0), down(lo.1));
    let size = if hi.0 > lo.0 && hi.1 > lo.1 {
        // Ein ganz gefülltes Blatt wächst nicht: Neben ihm liegt nichts, was hineinragen könnte
        let edge = |v: usize| v.div_ceil(STEP) * STEP;
        let to = (up(hi.0).min(edge(wide)), up(hi.1).min(edge(high)));
        (to.0 - from.0, to.1 - from.1)
    } else {
        (0, 0)
    };
    Part { from, to: (0, 0), size }
}

fn down(v: usize) -> usize {
    v.saturating_sub(PAD) / STEP * STEP
}

fn up(v: usize) -> usize {
    (v + PAD).div_ceil(STEP) * STEP
}

/// Plätze der Stücke und Größe des Blatts.
type Shelves = (Vec<(usize, usize)>, (usize, usize));

/// Legt die Stücke in Reihen, die höchsten zuerst, mit der Breite, die am wenigsten leer lässt; liefert die Größe des Blatts.
fn shelve(parts: &mut [Part]) -> (usize, usize) {
    let mut order: Vec<usize> = (0..parts.len()).collect();
    order.sort_by_key(|&i| (usize::MAX - parts[i].size.1, i));
    let widest = parts.iter().map(|p| p.size.0).max().unwrap_or(0).max(STEP);
    let mut best: Option<Shelves> = None;
    for wide in (0..=16).map(|k| widest.max(k * 256)) {
        let (at, size) = rows(parts, &order, wide);
        let area = size.0 * size.1;
        let better = best.as_ref().is_none_or(|(_, b)| area < b.0 * b.1 || b.1 > EDGE);
        if better && (size.1 <= EDGE || best.is_none()) {
            best = Some((at, size));
        }
    }
    let (at, size) = best.unwrap_or((Vec::new(), (STEP, STEP)));
    for (p, to) in parts.iter_mut().zip(at) {
        p.to = to;
    }
    size
}

/// Plätze der Stücke bei Reihen von `wide` Punkten und die Größe, die sie brauchen.
fn rows(parts: &[Part], order: &[usize], wide: usize) -> Shelves {
    let mut at = vec![(0, 0); parts.len()];
    let (mut x, mut y, mut high, mut used) = (0, 0, 0, STEP);
    for &i in order {
        let (w, h) = parts[i].size;
        if x + w > wide {
            (x, y, high) = (0, y + high, 0);
        }
        at[i] = (x, y);
        x += w;
        used = used.max(x);
        high = high.max(h);
    }
    (at, (used, (y + high).max(STEP)))
}

#[cfg(test)]
#[path = "cut_tests.rs"]
mod tests;
