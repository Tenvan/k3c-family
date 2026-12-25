//! Menüseiten über der lebenden Welt (Vorbild: Vorschau S3): Schrift ohne Karten auf einem dunklen Verlauf links, die
//! Auswahl in Gold mit Krone und Strich. Gilt, sobald hinter dem Menü eine gemalte Welt steht (`Ground::World`), sonst
//! bleibt die Seite auf Papier (`draw.rs`).

use k3c_platform::{Canvas, Rect};

use super::draw::{Page, Painter, Row, tint};
use super::layout::{COL_BAD, Geom, Rgba, fade, rgb};
use crate::art::Font;
use crate::art::gilt::{self, GILT, crown, gem, rule};
use crate::view::cell::{Cell, Rectangle};
use crate::view::screen::Z_ASK;

/// Farben der Schrift und des Grunds.
pub const PALE: Rgba = rgb(0xece2cc);
pub(super) const DUSK: Rgba = rgb(0x070f14);
pub(super) const GOLD: Rgba = rgb(0xe9b965);
/// Schriftgröße der Werte gegenüber der Zeile und Mindestabstand zwischen Wort und Wert (px bei 1080p).
const VALUE: f64 = 0.80;
const GAP: f64 = 50.0;
/// Breite eines Streifens im Verlauf (px bei 1080p); schmal genug, dass keine Stufe zu sehen ist.
const STRIP: f64 = 5.0;

/// Maße der Seite; `Geom` teilen sich Weltbild und Vorschau mit den Papierseiten.
#[allow(clippy::cast_precision_loss)]
pub fn geom(win: Rectangle, pg: &Page) -> Geom {
    let k = win.dy() as f64 / 1080.0;
    let (x0, y0) = (win.min.x as f64, win.min.y as f64);
    let top = 306.0;
    let end = if pg.hero.on {
        930.0
    } else {
        top + 60.0 * pg.n as f64 + 26.0
    };
    Geom {
        win,
        k,
        title_y: y0 + 122.0 * k,
        sub_y: y0 + 232.0 * k,
        row_x: x0 + 170.0 * k,
        row_w: 700.0 * k,
        row_top: y0 + top * k,
        row_h: 60.0 * k,
        row_gap: 0.0,
        note_y: y0 + end * k,
        hint_y: y0 + 1018.0 * k,
        title_px: 84.0 * k,
        row_px: 46.0 * k,
        small_px: 27.0 * k,
    }
}

/// Dunkler Verlauf vom linken Rand bis `reach` (px bei 1080p), Deckkraft `a`.
#[allow(clippy::cast_precision_loss, clippy::cast_possible_truncation)]
pub fn shade(dst: &mut dyn Canvas, win: Rectangle, reach: f64, a: f64) {
    let k = win.dy() as f64 / 1080.0;
    let n = (reach / STRIP).ceil();
    let step = (STRIP * k).max(1.0);
    let [r, g, b, _] = DUSK.map(|v| f32::from(v) / 255.0);
    let mut i = 0.0;
    while i < n {
        let t = 1.0 - (i + 0.5) / n;
        // ungerundete Deckkraft: 8 Bit je Streifen gäben sichtbare Stufen
        let t = (1.4 * t).min(1.0);
        let alpha = (a * 0.82 * t * t * (3.0 - 2.0 * t)).min(1.0) as f32;
        let x = win.min.x as f64 + i * step;
        dst.rect(
            Rect::new(x as f32, win.min.y as f32, step as f32, win.dy() as f32),
            [r, g, b, alpha],
        );
        i += 1.0;
    }
}

/// Kleiner Pfeil nach oben bzw. unten: Die Liste geht weiter.
#[allow(clippy::cast_possible_truncation)]
fn arrow(dst: &mut dyn Canvas, x: f64, y: f64, r: f64, up: bool, a: f64) {
    let d = if up { -r } else { r };
    let p = |dx: f64, dy: f64| [(x + dx) as f32, (y + dy) as f32];
    dst.fill_path(
        &[p(-1.4 * r, 0.0), p(1.4 * r, 0.0), p(0.0, d)],
        tint(fade(GOLD, 0.9 * a)),
    );
}

/// Platz für das Siegel vor dem Wert der Zeile.
fn badge_w(g: &Geom, r: &Row) -> f64 {
    if r.badge.is_empty() { 0.0 } else { 0.9 * g.row_h }
}

/// Text mit gesperrten Buchstaben, mittig um `cx`; liefert seine halbe Breite.
fn spaced(dst: &mut dyn Canvas, font: &mut Font, s: &str, (cx, y): (f64, f64), (size, gap): (f64, f64), a: f64) -> f64 {
    let widths: Vec<f64> = s.chars().map(|c| font.measure(&c.to_string(), size).0).collect();
    let gaps = f64::from(u32::try_from(widths.len().saturating_sub(1)).unwrap_or(0));
    let half = (widths.iter().sum::<f64>() + gap * gaps) / 2.0;
    let mut x = cx - half;
    for (c, w) in s.chars().zip(&widths) {
        gilt::draw(dst, font, GILT, &c.to_string(), (x, y), size, a);
        x += w + gap;
    }
    half
}

/// Das Zeichen des Spiels: drei Kronen, Name und Zierlinien oben links. Film und Hauptmenü zeigen es an derselben Stelle.
#[allow(clippy::cast_precision_loss)]
pub fn crest(dst: &mut dyn Canvas, font: &mut Font, win: Rectangle, a: f64) {
    let k = win.dy() as f64 / 1080.0;
    let (x0, y0) = (win.min.x as f64, win.min.y as f64);
    let at = |x: f64, y: f64| (x0 + x * k, y0 + y * k);
    let cx = 373.0;
    for (dx, y, w) in [(-58.0, 95.0, 32.0), (0.0, 93.0, 52.0), (58.0, 95.0, 32.0)] {
        let (x, y) = at(cx + dx, y);
        crown(dst, x, y, w * k, a);
    }
    let (fx, fy) = at(cx, 112.0);
    // Rauten und Linien halten Abstand zur gemessenen Schrift
    let from = spaced(dst, font, "FAMILY", (fx, fy), (52.0 * k, 17.0 * k), a) + 22.0 * k;
    let (_, y) = at(0.0, 141.0);
    for s in [-1.0, 1.0] {
        let (inner, outer) = (fx + s * from, fx + s * (from + 124.0 * k));
        let ends = (s < 0.0, s > 0.0);
        rule(
            dst,
            (inner.min(outer), inner.max(outer)),
            y,
            (1.6 * k).max(1.0),
            ends,
            a,
        );
        gem(dst, inner, y + 0.8 * k, 5.0 * k, a);
    }
    // Der Name füllt immer dieselbe Breite, gleich in welcher Schrift
    let want = 526.0 * k;
    let (w, _) = font.measure("THREE CROWNS", 80.0 * k);
    let size = (80.0 * k * want / w.max(1.0)).min(96.0 * k);
    let (w, h) = font.measure("THREE CROWNS", size);
    let (_, base) = at(0.0, 211.0);
    gilt::draw(dst, font, GILT, "THREE CROWNS", (fx - w / 2.0, base - h / 2.0), size, a);
    let ((x1, y), (x2, _)) = (at(130.0, 264.0), at(616.0, 264.0));
    rule(dst, (x1, x2), y, (1.6 * k).max(1.0), (true, true), a);
    let (gx, gy) = at(cx, 264.8);
    gem(dst, gx, gy, 5.5 * k, a);
}

impl Painter {
    /// Führt `f` mit der Titelschrift der Bibliothek aus, sonst mit der eigenen Schrift.
    pub(super) fn with_title(&mut self, f: impl FnOnce(&mut Font)) {
        match (&self.lib, &mut self.font) {
            (Some(l), _) => f(&mut l.borrow_mut().title),
            (None, Some(font)) => f(font),
            (None, None) => {}
        }
    }

    /// Zeichnet die Seite `pg` über die Welt; `rise` (0 … 1) blendet sie ein.
    #[allow(clippy::cast_precision_loss)]
    pub fn world_page(&mut self, dst: &mut dyn Canvas, c: &Cell, pg: &Page, rise: f64) {
        if !pg.cards.is_empty() {
            return self.cards_page(dst, c, pg, rise.clamp(0.0, 1.0));
        }
        let mut g = geom(c.rect, pg);
        let k = g.k;
        if !pg.home {
            g.row_w = self.world_width(&g, pg);
        }
        let a = rise.clamp(0.0, 1.0);
        // Das Zeichen steht schon im letzten Bild des Films: Verlauf und Zeichen blenden nicht mit ein
        shade(
            dst,
            c.rect,
            if pg.home { 900.0 } else { 1500.0 },
            if pg.home { 1.0 } else { 1.15 },
        );
        if pg.home {
            self.with_title(|f| crest(dst, f, c.rect, 1.0));
        } else {
            self.with_title(|f| gilt::draw(dst, f, GILT, &pg.title, (g.row_x, g.title_y), g.title_px, a));
            rule(
                dst,
                (g.row_x, g.row_x + 560.0 * k),
                g.title_y + 104.0 * k,
                (1.6 * k).max(1.0),
                (false, true),
                a,
            );
            self.text(dst, &pg.sub, g.row_x, g.sub_y, g.small_px, fade(PALE, 0.75 * a));
        }
        for i in 0..pg.n {
            let sel = i as i64 == pg.sel && pg.ask.is_empty();
            self.world_row(dst, &g, i, &pg.rows[i], (sel, pg.home), a);
        }
        for (on, y, up) in [
            (pg.more.0, g.row_top - 10.0 * k, true),
            (pg.more.1, g.note_y - 12.0 * k, false),
        ] {
            if on {
                arrow(dst, g.row_x + g.row_w / 2.0, y, 9.0 * k, up, a);
            }
        }
        if pg.hero.on {
            self.world_hero(dst, &g, pg, a);
        }
        if pg.preview.on {
            self.world_preview(dst, &g, &pg.preview, a);
        }
        self.world_notes(dst, &g, pg, a);
        if !pg.ask.is_empty() {
            self.world_ask(dst, &g, pg);
        }
    }

    /// Text mit weichem Schatten, damit er auch über hellem Himmel lesbar bleibt.
    pub(super) fn shadowed(
        &mut self,
        dst: &mut dyn Canvas,
        s: &str,
        (x, y): (f64, f64),
        size: f64,
        (clr, a): (Rgba, f64),
    ) {
        self.text(dst, s, x + 0.035 * size, y + 0.055 * size, size, fade(rgb(0), 0.6 * a));
        self.text(dst, s, x, y, size, fade(clr, a));
    }

    /// Wort und Wert einer Zeile, gekürzt, wenn sie sich sonst berührten: der Wert auf höchstens zwei Drittel, das Wort auf
    /// den Rest.
    pub(super) fn fit_row(&self, g: &Geom, r: &Row, size: f64) -> (String, String) {
        let vs = VALUE * g.row_px;
        let value = self.ellipsis(&r.value, 0.66 * g.row_w, vs);
        let left = g.row_w - badge_w(g, r) - self.measure(&value, vs).0 - 0.6 * GAP * g.k;
        (self.ellipsis(&r.label, left, size), value)
    }

    /// Breite der Zeilen: so viel, wie die längste braucht, mindestens 700 und höchstens 1000 Punkte.
    fn world_width(&self, g: &Geom, pg: &Page) -> f64 {
        let need = pg.rows[..pg.n].iter().map(|r| {
            let words = self.measure(&r.label, 1.08 * g.row_px).0 + self.measure(&r.value, VALUE * g.row_px).0;
            words + badge_w(g, r) + GAP * g.k
        });
        need.fold(700.0 * g.k, f64::max).min(1000.0 * g.k)
    }

    /// Meldung, Hinweis und beim Hauptmenü die Version unten.
    #[allow(clippy::cast_precision_loss)]
    fn world_notes(&mut self, dst: &mut dyn Canvas, g: &Geom, pg: &Page, a: f64) {
        let (clr, note) = if pg.bad { (COL_BAD, 1.0) } else { (PALE, 0.9) };
        let mut note_y = g.note_y;
        if pg.home && pg.note.is_empty() {
            if let Some(r) = usize::try_from(pg.sel).ok().and_then(|i| pg.rows[..pg.n].get(i)) {
                self.text(dst, &r.value, g.row_x, note_y, 0.94 * g.small_px, fade(PALE, 0.62 * a));
            }
        } else {
            for l in self.wrap(&pg.note, g.row_w, g.small_px, 3) {
                self.text(dst, &l, g.row_x, note_y, g.small_px, fade(clr, note * a));
                note_y += 1.3 * g.small_px;
            }
        }
        let px = 0.92 * g.small_px;
        self.shadowed(dst, &pg.hint, (g.row_x, g.hint_y), px, (PALE, 0.78 * a));
        if pg.home {
            let (w, _) = self.measure(&pg.sub, px);
            let x = g.win.max.x as f64 - 40.0 * g.k - w;
            self.text(dst, &pg.sub, x, g.hint_y, px, fade(PALE, 0.40 * a));
        }
    }

    /// Eine Zeile: Wort links, Wert rechts; gewählt in Gold mit Krone und Strich.
    #[allow(clippy::cast_precision_loss)]
    fn world_row(&mut self, dst: &mut dyn Canvas, g: &Geom, i: usize, r: &Row, (sel, home): (bool, bool), a: f64) {
        let k = g.k;
        let a = (a * 1.6 - 0.09 * i as f64).clamp(0.0, 1.0); // die Zeilen kommen kurz nacheinander
        let x = g.row_x - 26.0 * k * (1.0 - a);
        let y = g.row_top + i as f64 * g.row_h;
        let size = if sel { 1.08 * g.row_px } else { g.row_px };
        let (_, h) = self.measure(&r.label, size);
        let ty = y + (g.row_h - h) / 2.0;
        let value = !home && !r.value.is_empty();
        let vs = VALUE * g.row_px;
        let (label, shown) = if value {
            self.fit_row(g, r, size)
        } else {
            (r.label.clone(), String::new())
        };
        let (vw, vh) = self.measure(&shown, vs);
        let vx = g.row_x + g.row_w - vw;
        if sel {
            crown(dst, x - 34.0 * k, y + 0.68 * g.row_h, 30.0 * k, a);
            self.with_title(|f| gilt::draw(dst, f, GILT, &label, (x, ty), size, a));
            let to = if value { g.row_x + g.row_w } else { x + 370.0 * k };
            let ends = (false, !value);
            rule(dst, (x, to), y + g.row_h - 3.0 * k, (1.8 * k).max(1.0), ends, a);
        } else {
            let on = if r.off { 0.46 } else { 0.94 };
            self.shadowed(dst, &label, (x, ty), size, (PALE, a * on));
        }
        if value {
            let clr = if sel { rgb(0xffe19c) } else { PALE };
            let on = if r.off { 0.46 } else { 0.92 };
            let vy = y + (g.row_h - vh) / 2.0 + 2.0 * k;
            self.shadowed(dst, &shown, (vx, vy), vs, (clr, a * on));
        }
        if !r.badge.is_empty() {
            // Das Siegel steht vor dem Wert, der Wert bleibt in der Flucht der übrigen Zeilen
            let at = (vx - 0.45 * g.row_h, y + 0.52 * g.row_h);
            self.wax_seal(dst, r.badge, at, 0.74 * g.row_h, a);
        }
    }

    /// Das große Bild der Weltauswahl mit feinem goldenem Rand, Name und Pfeilen.
    fn world_hero(&mut self, dst: &mut dyn Canvas, g: &Geom, pg: &Page, a: f64) {
        let h = &pg.hero;
        let (x, y, w, _) = g.hero_rect();
        let ht = 0.5625 * w;
        let b = (2.0 * g.k).max(1.0);
        self.rect(dst, x - b, y - b, w + 2.0 * b, ht + 2.0 * b, fade(GOLD, 0.8 * a));
        self.rect(dst, x, y, w, ht, fade(DUSK, a));
        self.art_box(dst, &h.art, x, y, w, ht);
        let ny = y + ht + 18.0 * g.k;
        let name = h.name.clone();
        let size = 1.2 * g.row_px;
        let (nw, _) = self.measure(&name, size);
        self.with_title(|f| gilt::draw(dst, f, GILT, &name, (x + (w - nw) / 2.0, ny), size, a));
        if h.left {
            self.text(dst, "<", x + 0.06 * w, ny, size, fade(PALE, a));
        }
        if h.right {
            self.text(dst, ">", x + 0.92 * w, ny, size, fade(PALE, a));
        }
    }

    /// Die Rückfrage: dunkles Feld mit feinem Rand in der Mitte, zwei Worte zur Wahl.
    #[allow(clippy::cast_precision_loss)]
    fn world_ask(&mut self, dst: &mut dyn Canvas, g: &Geom, pg: &Page) {
        let (k, win) = (g.k, g.win);
        let (ww, wh) = (win.dx() as f64, win.dy() as f64);
        let (x0, y0) = (win.min.x as f64, win.min.y as f64);
        dst.layer(Z_ASK);
        self.rect(dst, x0, y0, ww, wh, fade(DUSK, 0.55));
        let lines = self.wrap(&pg.ask, 900.0 * k, g.small_px * 1.2, 3);
        let (w, h) = (1000.0 * k, 190.0 * k + 44.0 * k * lines.len() as f64);
        let (x, y) = (x0 + (ww - w) / 2.0, y0 + (wh - h) / 2.0);
        self.rect(dst, x - 1.5 * k, y - 1.5 * k, w + 3.0 * k, h + 3.0 * k, fade(GOLD, 0.7));
        self.rect(dst, x, y, w, h, rgb(0x0c171d));
        for (i, l) in lines.iter().enumerate() {
            self.centered(
                dst,
                l,
                x + w / 2.0,
                y + (38.0 + 44.0 * i as f64) * k,
                g.small_px * 1.2,
                PALE,
            );
        }
        for (i, label) in pg.ask_rows.iter().enumerate() {
            let sel = i as i64 == pg.ask_sel;
            let cx = x + w * (0.3 + 0.4 * i as f64);
            let ty = y + h - 100.0 * k;
            let clr = if sel { rgb(0xffe19c) } else { fade(PALE, 0.7) };
            self.centered(dst, label, cx, ty, g.row_px, clr);
            if sel {
                let (lw, _) = self.measure(label, g.row_px);
                crown(dst, cx - lw / 2.0 - 30.0 * k, ty + 42.0 * k, 28.0 * k, 1.0);
                rule(
                    dst,
                    (cx - lw / 2.0, cx + lw / 2.0),
                    ty + 58.0 * k,
                    1.8 * k,
                    (false, false),
                    1.0,
                );
            }
        }
    }
}

#[cfg(test)]
#[path = "scenic_tests.rs"]
mod scenic_tests;
