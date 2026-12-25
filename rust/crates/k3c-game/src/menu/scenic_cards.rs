//! Weltauswahl mit gemalten Karten (B-1383, Vorbild Vorschau S471): die Welten nebeneinander, die gewählte größer, darauf
//! ihre Trophäe, darunter der Name. Ab der fünften Welt schiebt die Reihe waagerecht weiter. Die Karten lädt die
//! Bibliothek einzeln (`art/stills.rs`) und gibt sie nach dem Verlassen der Seite frei.

use k3c_platform::{Canvas, Rect};

use super::Menus;
use super::draw::{Page, Painter, tint};
use super::keys::window;
use super::layout::{COL_BAD, fade, rgb};
use super::scenic::{DUSK, GOLD, PALE};
use crate::art::gilt::{self, GILT};
use crate::art::{STAND, STANDARD_WORLD, stamp_on};
use crate::view::cell::Cell;
use crate::view::session::WorldInfo;

/// Das Dev-Symbol einer Repo-Welt (B-1210); Schrift statt Grafik, damit es ohne eigenes Bild auskommt.
const DEV_MARK: &str = "DEV";
/// Höchstens so viele Karten stehen nebeneinander.
pub const SHOWN: usize = 4;
/// Maße bei 1920×1080: übrige und gewählte Karte, Abstand und Höhe der gemeinsamen Mitte.
const SMALL: (f64, f64) = (382.0, 476.0);
const LARGE: (f64, f64) = (554.0, 688.0);
const GAP: f64 = 28.0;
const MIDDLE: f64 = 496.0;

/// Eine Karte der Weltauswahl.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Card {
    /// gemalte Karte und Trophäe als `gruppe/id` (leer: keine, die Karte bleibt dunkel und trägt nur den Namen)
    pub art: String,
    pub trophy: String,
    pub name: String,
    /// Welt aus dem Repo (B-1210)
    pub dev: bool,
}

/// Erste sichtbare Karte und je sichtbarer Karte `(x, y, w, h)` bei 1920×1080.
#[allow(clippy::cast_precision_loss, clippy::cast_possible_wrap)]
pub fn card_places(n: usize, sel: usize) -> (usize, Vec<(f64, f64, f64, f64)>) {
    let vis = n.min(SHOWN);
    let first = usize::try_from(window(sel as i64, n as i64, SHOWN as i64)).unwrap_or(0);
    let total = vis.saturating_sub(1) as f64 * (SMALL.0 + GAP) + LARGE.0;
    let mut x = (1920.0 - total) / 2.0;
    let places = (first..first + vis)
        .map(|i| {
            let (w, h) = if i == sel { LARGE } else { SMALL };
            let at = (x, MIDDLE - h / 2.0, w, h);
            x += w + GAP;
            at
        })
        .collect();
    (first, places)
}

impl Menus {
    /// Die Karten der Welten. Fehlt einer Welt die Karte, gilt die der Standard-Welt, fehlt auch die, bleibt sie dunkel.
    pub fn world_cards(&self, list: &[WorldInfo]) -> Vec<Card> {
        let has = |id: &str| self.painted.as_ref().is_some_and(|p| p(id));
        let view = |world: &str| self.views.of(world).filter(|v| has(&v.card));
        list.iter()
            .map(|w| {
                let view = view(&w.id).or_else(|| view(STANDARD_WORLD));
                Card {
                    art: view.map(|v| v.card.clone()).unwrap_or_default(),
                    trophy: view.map(|v| v.trophy.clone()).filter(|t| has(t)).unwrap_or_default(),
                    name: if w.name.is_empty() { &w.id } else { &w.name }.clone(),
                    dev: w.repo,
                }
            })
            .collect()
    }
}

/// Maßstab und Ursprung der 1920×1080-Fläche, mittig im Fenster.
struct Frame {
    k: f64,
    x: f64,
    y: f64,
}

impl Frame {
    #[allow(clippy::cast_precision_loss)]
    fn of(c: &Cell) -> Frame {
        let (w, h) = (c.rect.dx() as f64, c.rect.dy() as f64);
        let k = (w / 1920.0).min(h / 1080.0);
        Frame {
            k,
            x: c.rect.min.x as f64 + (w - 1920.0 * k) / 2.0,
            y: c.rect.min.y as f64 + (h - 1080.0 * k) / 2.0,
        }
    }

    fn at(&self, x: f64, y: f64) -> (f64, f64) {
        (self.x + x * self.k, self.y + y * self.k)
    }
}

impl Painter {
    /// Die Seite der Karten; `a` blendet sie ein.
    #[allow(clippy::cast_precision_loss)]
    pub(super) fn cards_page(&mut self, dst: &mut dyn Canvas, c: &Cell, pg: &Page, a: f64) {
        let f = Frame::of(c);
        let win = c.rect;
        // über der lebenden Welt abgedunkelt; ohne sie liegt der dunkle Grund schon
        self.rect(
            dst,
            win.min.x as f64,
            win.min.y as f64,
            win.dx() as f64,
            win.dy() as f64,
            fade(DUSK, 0.72 * a),
        );
        let px = 84.0 * f.k;
        let (w, _) = self.measure(&pg.title, px);
        let (cx, ty) = f.at(960.0, 34.0);
        self.with_title(|font| gilt::draw(dst, font, GILT, &pg.title, (cx - w / 2.0, ty), px, a));
        let (first, places) = card_places(pg.cards.len(), pg.card_sel);
        for (i, place) in places.iter().enumerate() {
            let n = first + i;
            if let Some(card) = pg.cards.get(n) {
                self.card_of(dst, &f, card, *place, (n == pg.card_sel, a));
            }
        }
        for (on, x, mark) in [
            (first > 0, 34.0, "<"),
            (first + places.len() < pg.cards.len(), 1886.0, ">"),
        ] {
            if on {
                let (cx, y) = f.at(x, MIDDLE - 30.0);
                self.centered(dst, mark, cx, y, 60.0 * f.k, fade(GOLD, a));
            }
        }
        let clr = if pg.bad { COL_BAD } else { PALE };
        let (cx, y) = f.at(960.0, 962.0);
        self.centered(dst, &pg.note, cx, y, 27.0 * f.k, fade(clr, a));
        let (cx, y) = f.at(960.0, 1018.0);
        self.centered(dst, &pg.hint, cx, y, 27.0 * f.k, fade(PALE, 0.8 * a));
    }

    /// Eine Karte mit Goldrand, Trophäe und Namen.
    #[allow(clippy::cast_possible_truncation)]
    fn card_of(
        &mut self,
        dst: &mut dyn Canvas,
        f: &Frame,
        card: &Card,
        (x, y, w, h): (f64, f64, f64, f64),
        (sel, a): (bool, f64),
    ) {
        let (x, y) = f.at(x, y);
        let (w, h) = (w * f.k, h * f.k);
        let b = if sel { 6.0 } else { 3.0 } * f.k;
        let rim = fade(GOLD, if sel { a } else { 0.7 * a });
        self.rect(dst, x - b, y - b, w + 2.0 * b, h + 2.0 * b, rim);
        self.rect(dst, x, y, w, h, rgb(0x0c171d));
        if let Some(lib) = &self.lib {
            let mut lib = lib.borrow_mut();
            #[cfg(test)]
            if card.art.is_empty() {
                crate::art::asked::lack("weltbilder/standard-karte", STAND);
            }
            if !card.art.is_empty()
                && lib.still(&card.art, dst)
                && let Some(clip) = lib.still_clip(&card.art, STAND)
            {
                let to = Rect::new(x as f32, y as f32, w as f32, h as f32);
                dst.sprite(clip.tex, clip.src(0), to, tint(fade([255; 4], a)));
            }
            if !card.trophy.is_empty()
                && lib.still(&card.trophy, dst)
                && let Some(clip) = lib.still_clip(&card.trophy, STAND)
            {
                let at = ((x + w / 2.0) as f32, (y + 0.99 * h) as f32);
                stamp_on(dst, &clip, at, (0.26 * h) as f32, a as f32);
            }
        }
        if card.dev {
            let px = 30.0 * f.k;
            self.shadowed(dst, DEV_MARK, (x + 14.0 * f.k, y + 12.0 * f.k), px, (GOLD, a));
        }
        let px = if sel { 52.0 } else { 38.0 } * f.k;
        let (tw, _) = self.measure(&card.name, px);
        let at = (x + (w - tw) / 2.0, y + h + 30.0 * f.k);
        if sel {
            self.with_title(|font| gilt::draw(dst, font, GILT, &card.name, at, px, a));
        } else {
            self.shadowed(dst, &card.name, at, px, (PALE, 0.9 * a));
        }
    }
}
