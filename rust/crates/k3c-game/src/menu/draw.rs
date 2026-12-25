//! Port von `native/k3c-game/menu/draw.go`: Seiten, Zeilen und der Zeichner. Alle Seiten zeichnet `scenic.rs`
//! (Tafeln: `scenic_table.rs`), über der lebenden Welt oder auf dunklem Grund.
//!
//! Abweichungen: Go zeichnet Rechtecke über ein 1×1-Bild und die Debug-Schrift über ein Zwischenbild; hier zeichnet
//! `Canvas::rect` und `Font::draw` selbst (auch die Pixel-Schrift im Rückfall). `text_scale` bleibt nur für `measure`.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::{Canvas, Rect};

use super::layout::{MAX_ROWS, Rgba, text_scale};
use super::saves_preview::Preview;
use super::scenic::DUSK;
use super::scenic_cards::Card;
use crate::art::{Font, Library};
use crate::view::cell::Cell;
use crate::view::screen::Ground;

/// Page ist, was eine Menü-Seite zeigt. Die Screens füllen sie in `draw` nur bei neuer Version oder Sprache neu
/// (Zwischenspeicher der Texte); der Painter zeichnet sie ohne weitere Rechnung.
#[derive(Clone, Debug, Default)]
pub struct Page {
    pub title: String,
    pub sub: String,
    pub rows: [Row; MAX_ROWS],
    pub n: usize,
    /// sichtbare Zeile mit Auswahl, -1 = keine
    pub sel: i64,
    pub note: String,
    pub bad: bool,
    pub hint: String,
    pub ask: String,
    pub ask_rows: [String; 2],
    pub ask_sel: i64,
    /// Karten der Weltauswahl; leer = keine
    pub cards: Vec<Card>,
    pub card_sel: usize,
    /// Vorschau des markierten Spielstands (Spielstand-Auswahl, GS3.8); `on` false = keine
    pub preview: Preview,
    /// Hauptmenü: Zeichen des Spiels statt Titel, Werte nur zur gewählten Zeile (`scenic.rs`)
    pub home: bool,
    /// darüber bzw. darunter gibt es weitere Zeilen (rollende Liste)
    pub more: (bool, bool),

    /// Version des Screens, für die die Texte gelten
    pub ver: i64,
    /// Sprache der Texte
    pub lang: String,
    pub ok: bool,
}

/// Row ist eine Zeile: Beschriftung links, Wert rechts; `off` = ausgegraut bzw. als Problem markiert.
#[derive(Clone, Debug, Default)]
pub struct Row {
    pub label: String,
    pub value: String,
    pub off: bool,
    /// Siegel `gruppe/id` rechts neben dem Wert (ECO1.2), leer = keins
    pub badge: &'static str,
}

impl Page {
    /// Meldet, ob die Texte für Version `ver` und Sprache `lang` neu gebaut werden müssen, und merkt sich beides.
    pub fn stale(&mut self, ver: i64, lang: &str) -> bool {
        if self.ok && self.ver == ver && self.lang == lang {
            return false;
        }
        self.ver = ver;
        self.lang = lang.to_string();
        self.ok = true;
        true
    }

    /// Leert die Seite vor dem Neubau.
    pub fn reset(&mut self, title: &str) {
        *self = Page {
            title: title.to_string(),
            ver: self.ver,
            lang: std::mem::take(&mut self.lang),
            ok: self.ok,
            ..Page::default()
        };
    }

    /// Hängt eine Zeile an (mehr als `MAX_ROWS` werden verworfen).
    pub fn add(&mut self, r: Row) {
        if self.n < MAX_ROWS {
            self.rows[self.n] = r;
            self.n += 1;
        }
    }
}

/// Painter zeichnet Seiten: Rechtecke über `Canvas::rect`, Text über die Schrift (die der Library, sonst eine eigene).
pub struct Painter {
    /// eigene Schrift, wenn es keine Library gibt
    pub font: Option<Font>,
    /// Schriften und gemalte Bilder; `None` = nur Text
    pub lib: Option<Rc<RefCell<Library>>>,
    /// worauf die Seiten liegen (lebende Welt oder dunkler Grund)
    pub ground: Ground,
}

/// Der Farbton für die Zeichenfläche: aus vormultiplizierten Bytes (Go `color.RGBA`) die gerade Farbe, denn die
/// `Canvas` multipliziert selbst vor (wie `fx::paint::tint`).
pub fn tint(c: Rgba) -> [f32; 4] {
    if c[3] == 0 {
        return [0.0; 4];
    }
    let d = f32::from(c[3]);
    [f32::from(c[0]) / d, f32::from(c[1]) / d, f32::from(c[2]) / d, d / 255.0]
}

impl Painter {
    /// Legt den Zeichner an; ohne Library hält er `font` selbst.
    pub fn new(font: Option<Font>, lib: Option<Rc<RefCell<Library>>>) -> Painter {
        Painter {
            font,
            lib,
            ground: Ground::Dark,
        }
    }

    /// Füllt ein Rechteck mit `clr` (vormultipliziert).
    #[allow(clippy::cast_possible_truncation)]
    pub fn rect(&self, dst: &mut dyn Canvas, x: f64, y: f64, w: f64, h: f64, clr: Rgba) {
        dst.rect(Rect::new(x as f32, y as f32, w as f32, h as f32), tint(clr));
    }

    fn fallback(&self) -> bool {
        match &self.lib {
            Some(l) => l.borrow().font.fallback,
            None => self.font.as_ref().is_none_or(|f| f.fallback),
        }
    }

    fn raw_measure(&self, s: &str, size: f64) -> (f64, f64) {
        match (&self.lib, &self.font) {
            (Some(l), _) => l.borrow().font.measure(s, size),
            (None, Some(f)) => f.measure(s, size),
            (None, None) => (0.0, 0.0),
        }
    }

    /// Liefert Breite und Höhe von `s` bei Größe `size`; die Pixel-Schrift zählt `text_scale`-fach.
    pub fn measure(&self, s: &str, size: f64) -> (f64, f64) {
        let (w, h) = self.raw_measure(s, size);
        if self.fallback() {
            let k = text_scale(size);
            return (w * k, h * k);
        }
        (w, h)
    }

    /// Zeichnet `s` mit der linken oberen Ecke bei `(x, y)`.
    pub fn text(&mut self, dst: &mut dyn Canvas, s: &str, x: f64, y: f64, size: f64, clr: Rgba) {
        if s.is_empty() {
            return;
        }
        if self.fallback() {
            // wie Go: Pixel-Schrift `text_scale`-fach vergrößert und mit `clr` eingefärbt (Messen und Zeichnen stimmen)
            let k = text_scale(size);
            #[allow(clippy::cast_possible_truncation)]
            for (i, line) in s.split('\n').enumerate() {
                let ly = y + i as f64 * 16.0 * k;
                dst.text(line, x.trunc() as f32, ly.trunc() as f32, (12.0 * k) as f32, tint(clr));
            }
            return;
        }
        match (&self.lib, &mut self.font) {
            (Some(l), _) => l.borrow_mut().font.draw(dst, s, x, y, size, clr),
            (None, Some(f)) => f.draw(dst, s, x, y, size, clr),
            (None, None) => {}
        }
    }

    /// Zeichnet `s` waagerecht mittig um `cx`, oben bei `y`.
    pub fn centered(&mut self, dst: &mut dyn Canvas, s: &str, cx: f64, y: f64, size: f64, clr: Rgba) {
        let (w, _) = self.measure(s, size);
        self.text(dst, s, cx - w / 2.0, y, size, clr);
    }

    /// Legt den Grund unter eine Seite: ohne Welt deckt er das ganze Fenster. Liefert, wie weit die Seite eingeblendet ist.
    #[allow(clippy::cast_precision_loss)]
    pub(super) fn lay(&self, dst: &mut dyn Canvas, c: &Cell) -> f64 {
        match self.ground {
            Ground::World { rise } => rise,
            Ground::Dark => {
                let r = c.rect;
                let (x, y) = (r.min.x as f64, r.min.y as f64);
                self.rect(dst, x, y, r.dx() as f64, r.dy() as f64, DUSK);
                1.0
            }
        }
    }

    /// Zeichnet die Seite `pg` ins Fenster der Zelle `c`.
    pub fn page(&mut self, dst: &mut dyn Canvas, c: &Cell, pg: &Page) {
        let rise = self.lay(dst, c);
        self.world_page(dst, c, pg, rise);
    }
}
