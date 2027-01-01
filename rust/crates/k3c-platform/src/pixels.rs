//! Bilder mit fertig gerechneten Verkleinerungsstufen: Das Rechnen geht in jedem Faden, das Hochladen in Streifen.
//! Gemalte Blätter erscheinen in der geteilten Ansicht kleiner und flimmern sonst.

use std::ops::Range;
use std::sync::Arc;

use crate::{Cut, TexId};

/// Höchstens so viele Stufen; der Rand zwischen den Bildern eines Rasters reicht für zwei Halbierungen.
const LEVELS: u32 = 3;

/// Ein Bild (RGBA8, vormultipliziert), größte Stufe zuerst.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Pixels {
    /// Größe, in der es gezeichnet wird
    size: (u32, u32),
    /// so viele große Stufen fehlen
    skip: u32,
    levels: Vec<Vec<u8>>,
    /// Wo die Bilder liegen, wenn das Blatt dicht gepackt ist
    cut: Option<Arc<Cut>>,
}

impl Pixels {
    /// Ein Bild ohne Verkleinerungsstufen; die Länge von `rgba` muss zur Größe passen.
    pub fn flat(rgba: Vec<u8>, w: u32, h: u32) -> Pixels {
        assert_eq!(rgba.len(), w as usize * h as usize * 4, "RGBA8 erwartet");
        Pixels {
            size: (w, h),
            skip: 0,
            levels: vec![rgba],
            cut: None,
        }
    }

    /// Ein Bild mit Verkleinerungsstufen (für gemalte Stücke).
    pub fn shrunk(rgba: Vec<u8>, w: u32, h: u32) -> Pixels {
        let mut p = Pixels::flat(rgba, w, h);
        let n = w.min(h).checked_ilog2().map_or(1, |l| LEVELS.min(l + 1));
        for level in 1..n {
            let (w, h) = p.level_size(level - 1);
            let next = halve(&p.levels[level as usize - 1], w as usize, h as usize);
            p.levels.push(next);
        }
        p
    }

    /// Wie [`Pixels::shrunk`] ohne die größte Stufe: ein Viertel des Speichers, gezeichnet so groß wie das Original (Normalen
    /// und Glut, deren halbe Auflösung man nicht sieht).
    pub fn halved(rgba: Vec<u8>, w: u32, h: u32) -> Pixels {
        let mut p = Pixels::shrunk(rgba, w, h);
        if p.levels.len() > 1 {
            p.levels.remove(0);
            p.skip = 1;
        }
        p
    }

    /// Ein dicht gepacktes Blatt; gezeichnet wird es weiter mit den Ausschnitten des ganzen.
    pub fn with_cut(mut self, cut: Arc<Cut>) -> Pixels {
        self.cut = Some(cut);
        self
    }

    pub(crate) fn cut(&self) -> Option<&Arc<Cut>> {
        self.cut.as_ref()
    }

    /// Größe, in der das Bild gezeichnet wird; die größte Stufe kann kleiner sein.
    pub fn size(&self) -> (u32, u32) {
        self.size
    }

    /// Größe der Stufe `level`.
    pub fn level_size(&self, level: u32) -> (u32, u32) {
        let n = level + self.skip;
        ((self.size.0 >> n).max(1), (self.size.1 >> n).max(1))
    }

    pub fn levels(&self) -> &[Vec<u8>] {
        &self.levels
    }

    /// Byte aller Stufen.
    pub fn bytes(&self) -> u64 {
        self.levels.iter().map(|l| l.len() as u64).sum()
    }
}

/// Ein Streifen eines Bilds für [`crate::Canvas::texture_rows`]; er teilt das Bild, statt es zu kopieren.
#[derive(Clone, Debug)]
pub struct Strip {
    pub pixels: Arc<Pixels>,
    pub level: u32,
    pub rows: Range<u32>,
}

impl Strip {
    /// Breite des Streifens und seine Punkte; leer, wenn Stufe oder Zeilen nicht im Bild liegen.
    pub fn data(&self) -> (u32, &[u8]) {
        let (w, _) = self.pixels.level_size(self.level);
        let row = w as usize * 4;
        let range = self.rows.start as usize * row..self.rows.end as usize * row;
        let level = self.pixels.levels.get(self.level as usize);
        (w, level.and_then(|l| l.get(range)).unwrap_or(&[]))
    }

    pub fn bytes(&self) -> u64 {
        self.data().1.len() as u64
    }
}

/// Halbiert ein vormultipliziertes RGBA8-Bild (Mittel aus vier Punkten).
fn halve(px: &[u8], w: usize, h: usize) -> Vec<u8> {
    let (nw, nh) = ((w / 2).max(1), (h / 2).max(1));
    let mut out = Vec::with_capacity(nw * nh * 4);
    for y in 0..nh {
        let line = |y: usize| &px[y.min(h - 1) * w * 4..][..w * 4];
        let (a, b) = (line(2 * y), line(2 * y + 1));
        for x in 0..nw {
            let (l, r) = ((2 * x).min(w - 1) * 4, (2 * x + 1).min(w - 1) * 4);
            for c in 0..4 {
                let sum = [a[l + c], a[r + c], b[l + c], b[r + c]]
                    .map(u32::from)
                    .iter()
                    .sum::<u32>();
                out.push(((sum + 2) / 4) as u8);
            }
        }
    }
    out
}

/// Platz für ein Bild, das in Streifen kommt ([`crate::Canvas::texture_space`]).
pub struct Space {
    pub id: TexId,
    /// Größe der größten Stufe
    pub w: u32,
    pub h: u32,
    pub levels: u32,
    /// Bild mit den Normalen (gemalte Stücke); mehrere Farben können es sich teilen
    pub normal: Option<TexId>,
}

#[cfg(test)]
#[path = "pixels_tests.rs"]
mod tests;
