//! Texte der Effekte: aufsteigend, ausblendend, in fester Größe (Fensterhöhe / 1080). Orte in Welt-px (32 px je Unit)
//! rechnet `at` mit dem Maßstab der Kamera um; `rgba` liefert vormultiplizierte Bytes.

use std::collections::HashMap;

use k3c_platform::Canvas;

use super::effects::{Effect, UNIT_PX};
use crate::art::{Font, OUTLINE4, OutlineCache};
use crate::view::cell::Cell;

/// MAX_WIDTHS: so viele gemessene Texte bleiben gemerkt, danach beginnt die Liste neu.
pub const MAX_WIDTHS: usize = 256;

/// `Painter` hält gemessene Texte (begrenzt).
#[derive(Debug, Default)]
pub struct Painter {
    /// Größe (Bits) → Text → Maße; verschachtelt, damit der Abruf ohne Schlüssel-String auskommt
    widths: HashMap<u64, HashMap<String, (f64, f64)>>,
    /// Zahl der gemerkten Texte (alle Größen)
    n_widths: usize,
    /// aufsteigende Texte mit Kontur; Sweep je Takt in Listen
    pub outline: OutlineCache,
}

/// `rgba` ist 0xRRGGBB mit Deckkraft a (0..1), vormultipliziert (Bytes wie Go: abgeschnitten).
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
pub fn rgba(hex: u32, a: f64) -> [u8; 4] {
    let a = k3c_det::fmax(0.0, k3c_det::fmin(1.0, a));
    let ch = |shift: u32| (f64::from(hex >> shift & 0xff) * a) as u8;
    [ch(16), ch(8), ch(0), (255.0 * a) as u8]
}

/// `at` ist der Fenster-Punkt bei Welt-x x (Units) und Höhe y (Welt-px über dem Boden); s rechnet Welt-px in Fenster-px.
pub fn at(c: &Cell, x: f64, y: f64) -> (f64, f64, f64) {
    let s = c.camera.scale / UNIT_PX;
    (c.camera.screen_x(x), c.screen_y(y / UNIT_PX), s)
}

impl Painter {
    /// `rising` zeichnet den Text eines Effekts mittig, steigt auf und blendet aus (24 px).
    #[allow(clippy::too_many_arguments)] // Signatur wie Go
    pub(super) fn rising(
        &mut self,
        dst: &mut dyn Canvas,
        e: &Effect,
        font: Option<&mut Font>,
        c: &Cell,
        p: f64,
        k: f64,
    ) {
        let Some(f) = font else { return };
        let (size, rise) = (24.0 * k, 24.0);
        let (w, h) = self.measure(f, &e.text, size);
        let (x, y, s) = at(c, e.x, e.y);
        let p = p.clamp(0.0, 1.0);
        let (tx, ty) = (x - w / 2.0, y - h / 2.0 - rise * s * p);
        // ausblenden: ganzes Bild
        self.outline.draw(
            dst,
            Some(f),
            &e.text,
            tx,
            ty,
            size,
            rgba(0xffffff, 1.0),
            &OUTLINE4,
            1.0 - p,
        );
    }

    /// `measure` misst einen Text, gemerkt je Text und Größe.
    pub fn measure(&mut self, f: &Font, s: &str, size: f64) -> (f64, f64) {
        let bits = size.to_bits();
        if let Some(m) = self.widths.get(&bits).and_then(|t| t.get(s)) {
            return *m;
        }
        if self.n_widths >= MAX_WIDTHS {
            // Tabellen leeren statt verwerfen: die inneren Maps bleiben als Puffer
            self.widths.values_mut().for_each(HashMap::clear);
            self.n_widths = 0;
        }
        let m = f.measure(s, size);
        self.widths.entry(bits).or_default().insert(s.to_string(), m);
        self.n_widths += 1;
        m
    }

    /// Zahl der gemerkten Textbreiten (Tests).
    pub fn measured(&self) -> usize {
        self.n_widths
    }
}
