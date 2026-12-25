//! Lage der gemalten Seekarte in einer Zelle (B-1382, NW8.3) und das Stempeln ihrer Blätter. Karte: Bildpunkte bei
//! 1080p; `cam` ist der linke Bildrand. Im vollen Bild gilt 1:1; eine Bildhälfte (Streifen über die ganze Breite)
//! zeigt den Ausschnitt nach `split` aus sea-chart.json. Was fest im Bild steht, hat eigene Maßstäbe.

use k3c_data::scenes_sea::SeaChart;
use k3c_platform::{Canvas, Rect as PRect};

use super::layout::Rect;
use crate::art::Clip;
use crate::art::chartpack::ChartPack;
use crate::art::crop;

/// Entwurfsmaß der festen Teile.
pub const DESIGN: (f64, f64) = (1920.0, 1080.0);

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ChartView {
    pub cell: Rect,
    /// Bildpunkte je Punkt der Karte
    pub k: f64,
    /// Höhe der Karte am oberen Rand der Zelle
    pub top: f64,
    /// sichtbare Breite der Karte
    pub width: f64,
    /// Maßstab der waagerechten Abstände fester Teile
    pub u: f64,
    /// Maßstab von Titel, Rahmen und Kompass
    pub title: f64,
    /// Maßstab von Namen und Fußzeile
    pub text: f64,
    /// Höhen der Inseln über dem Horizont mal diesem Anteil (Bildhälfte)
    pub squash: f64,
}

impl ChartView {
    pub fn of(rule: &SeaChart, cell: Rect) -> ChartView {
        let (w, h) = (cell.w.max(1.0), cell.h.max(1.0));
        let s = rule.split;
        if w / h >= s.aspect {
            let (k, u) = (h / s.height, w / DESIGN.0);
            return ChartView {
                cell,
                k,
                top: s.top,
                width: w / k,
                u,
                title: u * s.title,
                text: u * s.text,
                squash: s.squash,
            };
        }
        let k = h / DESIGN.1;
        let u = (w / DESIGN.0).min(k);
        ChartView {
            cell,
            k,
            top: 0.0,
            width: w / k,
            u,
            title: u,
            text: u,
            squash: 1.0,
        }
    }

    /// Fensterlage des Punkts (x, y) der Karte.
    pub fn at(&self, cam: f64, x: f64, y: f64) -> (f64, f64) {
        (self.cell.x + (x - cam) * self.k, self.y(y))
    }

    pub fn y(&self, y: f64) -> f64 {
        self.cell.y + (y - self.top) * self.k
    }

    /// Ob [x − half, x + half] im Bild liegt.
    pub fn sees(&self, cam: f64, x: f64, half: f64) -> bool {
        x + half >= cam && x - half <= cam + self.width
    }
}

/// Die Blätter der Karte; ohne Paket oder solange es lädt `None` je Stück.
#[derive(Clone, Copy)]
pub struct Sheets<'a>(pub Option<&'a ChartPack>);

impl Sheets<'_> {
    pub fn clip(&self, id: &str, anim: &str) -> Option<Clip> {
        let clip = self.0.and_then(|p| p.clip(id, anim));
        #[cfg(test)]
        if clip.is_none() {
            crate::art::asked::lack(id, anim);
        }
        clip
    }

    pub fn ready(&self) -> bool {
        self.0.is_some_and(ChartPack::ready)
    }
}

/// Bild einer Schleife zur Zeit `t`, um `phase` Bilder versetzt.
pub fn frame_of(c: &Clip, t: f64, phase: i64) -> i64 {
    c.at(t) + phase
}

/// Wie ein Blatt gestempelt wird: Fußpunkt im Fenster, Fensterpixel je Punkt der Karte, Tönung.
#[derive(Clone, Copy, Debug)]
pub struct Stamp {
    pub at: (f64, f64),
    pub sx: f64,
    pub sy: f64,
    pub tint: [f32; 4],
    pub frame: i64,
}

impl Stamp {
    pub fn new(at: (f64, f64), s: f64) -> Stamp {
        Stamp {
            at,
            sx: s,
            sy: s,
            tint: [1.0; 4],
            frame: 0,
        }
    }

    pub fn alpha(mut self, a: f64) -> Stamp {
        #[allow(clippy::cast_possible_truncation)]
        {
            self.tint[3] *= a as f32;
        }
        self
    }

    pub fn stretched(mut self, sx: f64, sy: f64) -> Stamp {
        (self.sx, self.sy) = (sx, sy);
        self
    }

    /// Zielrechteck des Blatts.
    #[allow(clippy::cast_possible_truncation)]
    pub fn rect(&self, c: &Clip) -> PRect {
        let d = f64::from(c.density).max(1e-6);
        PRect::new(
            (self.at.0 - f64::from(c.foot.0) / d * self.sx) as f32,
            (self.at.1 - f64::from(c.foot.1) / d * self.sy) as f32,
            (f64::from(c.w) / d * self.sx) as f32,
            (f64::from(c.h) / d * self.sy) as f32,
        )
    }

    pub fn draw(&self, dst: &mut dyn Canvas, c: &Clip) {
        dst.sprite(c.tex, c.src(self.frame), self.rect(c), self.tint);
    }

    /// Wie `draw`, beschnitten auf `area` (ohne `Canvas::clip`, das die Reihenfolge änderte).
    pub fn draw_in(&self, dst: &mut dyn Canvas, c: &Clip, area: PRect) {
        if let Some((src, to)) = crop(c.src(self.frame), self.rect(c), area) {
            dst.sprite(c.tex, src, to, self.tint);
        }
    }
}
