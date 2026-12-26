//! Zeichnen des Anzeige (`lean.rs`, Lage `leanplace.rs`): Schrift mit weicher dunkler Kontur statt Kästen, das
//! Feierliche in Gold, Glut und Silber. Beutel in `drawpurse.rs`, Tag, Medaillons und Balken in `drawsign.rs`, die
//! goldene Taste in `plaque.rs`.

use k3c_platform::{Affine, Canvas, TexId};

use super::Hud;
use super::draw::screen_at;
use super::drawsign::BarLook;
use super::fonts::{PAPER_C, Rgba};
use super::icons::ICON_ANIM;
use super::layout::*;
use super::leanplace::*;
use super::paint::{Painter, TextSlot, Z_CONTENT};
use super::radar_draw::radar_rect;
use super::softpaint::halo;
use super::state::SeatState;
use super::texts::tr;
use super::values::RESOURCE_ORDER;
use crate::art::gilt::{self, EMBER, GILT, Tones};
use crate::art::{Font, LINE_SPACING};
use crate::view::cell::Cell;

/// Farbe längerer Texte: warmes Papierweiß; Zahlen und Titel tragen Metall.
pub const INK: Rgba = PAPER_C;
/// Der ganze Beutel als Bild, wenn das Blatt der Anzeige fehlt.
const PURSE_ASSET: &str = "icons/geldsack";
/// Gemalte Rohstoffe in der Reihenfolge von `RESOURCE_ORDER`.
const GOODS: [&str; RESOURCE_ORDER.len()] = ["holz", "stein", "kupfer", "eisen", "kristall"];
/// Höhe über dem Boden in Units, aus der die Münzen zum Beutel fliegen: der Sattel des Königs.
const KING_UNITS: f64 = 2.2;
/// Höhe der Krone über dem Boden in Units.
const KING_TOP: f64 = 4.0;

/// Ein Bild der Anzeige: der Teil `src` (Textur-Pixel) der Textur `tex`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Icon {
    pub tex: TexId,
    pub src: k3c_platform::Rect,
}

/// Bilder, die ein Durchlauf der Anzeige braucht (None: Blatt fehlt).
#[derive(Clone, Copy, Debug, Default)]
pub struct Icons {
    pub purse: Option<Icon>,
    /// je Rohstoff in der Reihenfolge von `RESOURCE_ORDER`
    pub res: [Option<Icon>; RESOURCE_ORDER.len()],
}

impl Icons {
    /// Das Bild des Rohstoffs `res` (None für unbekannte).
    pub fn of(&self, res: &str) -> Option<Icon> {
        RESOURCE_ORDER.iter().position(|r| *r == res).and_then(|i| self.res[i])
    }
}

/// Womit und für wen gezeichnet wird.
pub(super) struct Pen<'a, 'b> {
    pub dst: &'a mut dyn Canvas,
    pub f: Option<&'a mut Font>,
    pub title: Option<&'a mut Font>,
    pub lean: &'b super::lean::Lean,
    pub p: i64,
    pub k: f64,
    /// Zeit des Bildes und ihr Abstand zum letzten Takt (höchstens 0)
    pub now: f64,
    pub lag: f64,
    pub king: Option<(f64, f64)>,
}

impl Pen<'_, '_> {
    /// Titelschrift mit metallischem Verlauf und weicher dunkler Kontur.
    pub fn metal(&mut self, tones: Tones, s: &str, at: (f64, f64), px: f64, a: f64) {
        if let Some(f) = self.title.as_deref_mut() {
            metal(self.dst, f, tones, s, at, px, a);
        }
    }

    /// Wie `metal`, in der Textschrift (kleine Beschriftungen).
    pub fn metal_text(&mut self, tones: Tones, s: &str, at: (f64, f64), px: f64, a: f64) {
        if let Some(f) = self.f.as_deref_mut() {
            metal(self.dst, f, tones, s, at, px, a);
        }
    }

    /// Text in Papierweiß.
    pub fn ink(&mut self, p: &Painter, s: &str, at: (f64, f64), px: f64, a: f64) {
        p.soft_text(self.dst, self.f.as_deref_mut(), s, at.0, at.1, px, INK, a);
    }
}

/// Schrift `f` mit metallischem Verlauf `tones` und weicher dunkler Kontur, linke obere Ecke bei `at`.
pub(super) fn metal(dst: &mut dyn Canvas, f: &mut Font, tones: Tones, s: &str, at: (f64, f64), px: f64, a: f64) {
    if a <= 0.0 || s.is_empty() {
        return;
    }
    let at = (at.0.round(), at.1.round());
    dst.layer(Z_CONTENT);
    halo(dst, f, s, at, px, a);
    gilt::draw(dst, f, tones, s, at, px, a);
}

/// Zeichnet ein Icon seitentreu in das Quadrat der Kante `s`, unten bündig.
pub(super) fn stamp(dst: &mut dyn Canvas, ic: &Icon, x: f64, y: f64, s: f64, a: f64) {
    let (w, h) = (f64::from(ic.src.w), f64::from(ic.src.h));
    if w <= 0.0 || h <= 0.0 || a <= 0.0 {
        return;
    }
    let q = s / w.max(h);
    dst.layer(Z_CONTENT);
    let mut g = Affine::IDENTITY;
    g.scale(q as f32, q as f32)
        .translate((x + (s - w * q) / 2.0) as f32, (y + s - h * q) as f32);
    dst.sprite_tf(ic.tex, ic.src, g, [1.0, 1.0, 1.0, a as f32]);
}

/// Platz des Königs bei `x`: Keine Zeile liegt auf seiner Krone.
fn king_rect(c: &Cell, x: f64, k: f64) -> Rect {
    screen_at(c, x, KING_TOP, k).map_or(Rect::default(), |(x, y)| {
        let (half, foot) = (1.7 * c.camera.scale, c.screen_y(0.0));
        Rect::new(x - half, y, 2.0 * half, (foot - y).max(0.0))
    })
}

impl Hud {
    /// Legt die Blätter der Anzeige bereit und liefert ihre Icons.
    pub fn lean_icons(&mut self, st: &SeatState) -> Icons {
        self.lean_art = self.find_lean_art(st);
        Icons {
            purse: self.painted_icon(PURSE_ASSET, ICON_ANIM),
            res: GOODS.map(|goods| self.painted_icon("anzeige/vorrat", goods)),
        }
    }

    fn painted_icon(&self, asset: &str, anim: &str) -> Option<Icon> {
        let lib = self.lib.as_ref()?.try_borrow().ok()?;
        let c = lib.painted.as_ref()?.clip(asset, anim)?;
        Some(Icon {
            tex: c.tex,
            src: c.src(0),
        })
    }

    /// Zeichnet die Zelle im Anzeige mit Textschrift und Titelschrift.
    pub fn draw_lean(
        &mut self,
        dst: &mut dyn Canvas,
        st: &SeatState,
        c: &Cell,
        k: f64,
        (f, title): (Option<&mut Font>, Option<&mut Font>),
        icons: &Icons,
    ) {
        if st.lean.quiet {
            return;
        }
        #[cfg(test)]
        crate::art::asked::show("Anzeige");
        let lang = std::mem::take(&mut self.lang);
        let mut rows = self.lean_rows(st, c.index == self.cells as i64 - 1, tr(&lang, "lean.saved"));
        // Skill-Menü und Seekarte liegen in der Mitte: Darunter bleibt es still, bei zwei Ansichten reichen sie bis zum Tag
        let free = !st.menu.open && !st.sea.open;
        if !free && self.cells > 1 {
            rows[0].alpha = 0.0;
        }
        let king = self.king_at.unwrap_or(st.x);
        let tip = self.tip_spot(st, c, k, f.as_deref()).filter(|_| free);
        let taken = [
            tip.map_or(Rect::default(), |s| s.at),
            king_rect(c, king, k),
            radar_rect(c, k),
        ];
        let (pl, px) = self.lean_place(st, c, k, (f.as_deref(), title.as_deref()), &rows, &taken);
        let lag = st.lean.lag(self.now);
        if free {
            self.lean_radar(dst, st, c, k, st.lean.clock() + lag);
        }
        let mut pen = Pen {
            dst: &mut *dst,
            f,
            title,
            lean: &st.lean,
            p: c.player,
            k,
            now: st.lean.clock() + lag,
            lag,
            king: screen_at(c, king, KING_UNITS, k),
        };
        for (r, px) in rows.iter().zip(px).filter(|(r, _)| pl.ok[r.id]) {
            self.lean_row(&mut pen, r, pl.at[r.id], px);
        }
        self.lang = lang;
        if pl.ok[ITEM_SHARED] {
            self.lean_stock(&mut pen, st, icons, pl.at[ITEM_SHARED]);
        }
        self.lean_purse(&mut pen, icons, pl.at[ITEM_PLAYER]);
        if pl.ok[ITEM_SKILLS] {
            self.lean_medals(&mut pen, pl.at[ITEM_SKILLS]);
        }
        if pl.ok[ITEM_EYES] {
            self.lean_eyes(&mut pen, pl.at[ITEM_EYES]);
        }
        self.lean_bars(&mut pen, &pl);
        if pl.ok[ITEM_STORY] && free {
            self.lean_story(&mut pen, st, pl.at[ITEM_STORY], c.rect.dx() as f64);
        }
        if let Some(at) = tip {
            self.lean_tip(&mut pen, at);
        }
    }

    /// Einzeilige Elemente: der Tag feierlich, die übrigen als Zeile zwischen zwei Rauten.
    fn lean_row(&mut self, pen: &mut Pen, r: &Row, at: Rect, px: f64) {
        if r.id == ITEM_CLOCK {
            self.lean_day(pen, at, px);
            return;
        }
        if r.gems {
            self.paint.shade(pen.dst, at, r.alpha);
            pen.dst.layer(Z_CONTENT);
            let (y, far) = (at.y + 0.54 * at.h, ROW_GEM * pen.k * (0.6 + 0.4 * r.alpha));
            for x in [at.x - far, at.x + at.w + far] {
                gilt::gem(pen.dst, x, y, 5.0 * pen.k * r.alpha, r.alpha);
            }
        }
        match r.tones {
            Some(t) => pen.metal(t, r.text, (at.x, at.y), px, r.alpha),
            None => pen.ink(&self.paint, r.text, (at.x, at.y), px, r.alpha),
        }
    }

    fn lean_bars(&mut self, pen: &mut Pen, pl: &Placed) {
        let l = pen.lean;
        if pl.ok[ITEM_BOSS] {
            let look = BarLook {
                slot: TextSlot::BOSS,
                px: boss_px(self.cells),
                tones: EMBER,
                boss: true,
            };
            let shares = (l.boss_share, l.boss_trail.share());
            self.lean_bar(pen, &l.boss, shares, &look, pl.at[ITEM_BOSS]);
        }
        if pl.ok[ITEM_TRAVEL] {
            let look = BarLook {
                slot: TextSlot::TRAVEL,
                px: TRAVEL_PX,
                tones: GILT,
                boss: false,
            };
            let shares = (l.travel_share, l.travel_share);
            self.lean_bar(pen, &l.travel, shares, &look, pl.at[ITEM_TRAVEL]);
        }
    }

    /// Vorrat untereinander: Icon und Zahl in Gold, Volles in Glut; Zuwachs hüpft.
    fn lean_stock(&mut self, pen: &mut Pen, st: &SeatState, art: &Icons, r: Rect) {
        let (k, a, mut y) = (pen.k, pen.lean.stock.alpha(), r.y);
        for (i, part) in st.parts.iter().enumerate() {
            let res = RESOURCE_ORDER.iter().position(|r| *r == part.res);
            let up = res.map_or(0.0, |i| pen.lean.hop(i, pen.lag));
            let (icon, s) = (STOCK_ICON * k, STOCK_ICON * k * (1.0 + 0.1 * up));
            // Beim Einblenden gleiten die Zeilen von links herein
            let x = r.x - 18.0 * k * (1.0 - a);
            let mid = (x + icon / 2.0, y + icon / 2.0);
            self.paint.glow(pen.dst, mid, icon, 0xffd070, 0.45 * up * a);
            if let Some(ic) = art.of(part.res) {
                let at = (x - (s - icon) / 2.0, y + icon - s - 15.0 * k * up);
                stamp(pen.dst, &ic, at.0, at.1, s, a);
            }
            let (s, px) = (part.text.as_str(), STOCK_PX * k);
            let slot = TextSlot::stock(i);
            let (_, h) = self.paint.measure_text(pen.title.as_deref(), pen.p, slot, s, px);
            let tones = if part.full { EMBER } else { GILT };
            let at = (x + icon + 12.0 * k, y + (icon - h) / 2.0);
            pen.metal(tones, s, at, px, a);
            y += STOCK_ROW * k;
        }
    }

    /// Geschichtszeile wie ein Untertitel, jede Zeile mittig, darüber eine Zierlinie.
    fn lean_story(&mut self, pen: &mut Pen, st: &SeatState, r: Rect, cell_w: f64) {
        let (a, e, k) = (st.story.alpha(), &st.story.showing, pen.k);
        if a <= 0.0 {
            return;
        }
        let m = self.fit_story(e, pen.f.as_deref(), pen.p, k, cell_w);
        self.paint.shade(pen.dst, r, a);
        let (x, y, half) = (r.x + r.w / 2.0, r.y - 8.0 * k, 130.0 * k * (0.4 + 0.6 * a));
        pen.dst.layer(Z_CONTENT);
        gilt::rule(pen.dst, (x - half, x + half), y, 2.0 * k, (true, true), a);
        gilt::gem(pen.dst, x, y + k, 6.0 * k, a);
        let step = LINE_SPACING * m.px;
        for (s, w, y) in [(&e.a, m.wa, r.y), (&e.b, m.wb, r.y + step)] {
            pen.ink(&self.paint, s, (r.x + (r.w - w) / 2.0, y), m.px, a);
        }
    }
}
