//! Lage und Größen der Anzeige (`lean.rs`, `drawlean.rs`): Beutel oben links, darunter der Vorrat; oben mittig Boss
//! und Tageswechsel; unten über dem Radar Geschichte, Nacht-Events, Meldungen, Reise, Medaillons und „gesichert“. Die
//! Anker liegen so, dass sich im Normalfall nichts verschiebt, wenn etwas dazukommt; sonst weicht `layout_by` aus.

use super::Hud;
use super::boardplace::beside;
use super::draw::{fit_px, rect_of};
use super::draweyes::eyes_size;
use super::drawsign::look_of;
use super::drawtip::{KEY_H, TIP_UP};
use super::fade::Line;
use super::layout::*;
use super::paint::TextSlot;
use super::radar_draw::RADAR_TOP;
use super::state::SeatState;
use crate::art::Font;
use crate::art::gilt::{EMBER, GILT, Tones};
use crate::view::cell::Cell;

/// Größen in Pixeln bei 1080 Zeilen; nichts unter 24.
pub(super) const MARGIN: f64 = 28.0;
/// Der Beutel ist der Star der Anzeige: größer als alles, was sonst dauernd steht.
const PURSE: f64 = 92.0;
const PURSE_SPLIT: f64 = 78.0;
/// Schriftgröße der Zahl als Anteil des Beutels.
pub(super) const PURSE_PX: f64 = 0.52;
pub(super) const PURSE_GAP: f64 = 8.0;
/// Abstand nach oben: Platz für den Hüpfer der Münzen.
const PURSE_TOP: f64 = 40.0;
pub(super) const STOCK_ICON: f64 = 50.0;
pub(super) const STOCK_PX: f64 = 32.0;
pub(super) const STOCK_ROW: f64 = 54.0;
pub const DAY_PX: f64 = 70.0;
/// Bei zwei Ansichten ist die Zeile des Tages kleiner.
pub const DAY_SPLIT_PX: f64 = 42.0;
pub(super) const TONIGHT_PX: f64 = 32.0;
pub(super) const NOTE_PX: f64 = 30.0;
pub(super) const SAVED_PX: f64 = 28.0;
const BOSS_PX: f64 = 36.0;
const BOSS_SPLIT_PX: f64 = 24.0;
pub(super) const TRAVEL_PX: f64 = 40.0;
/// Zeichen über der Zeile des Tages; Länge der Zierlinien und ihr Abstand zur Schrift.
const SIGN: f64 = 84.0;
const SIGN_SPLIT: f64 = 56.0;
pub(super) const SIGN_GAP: f64 = 14.0;
const RULE: f64 = 170.0;
/// Was bei zwei Ansichten um die Schrift der Zeile des Tages steht: Zeichen und Abstand zu den Rauten.
const DAY_FRAME: f64 = SIGN_SPLIT + SIGN_GAP + 2.0 * RULE_GAP;
pub(super) const RULE_GAP: f64 = 26.0;
/// Durchmesser und Abstand der Medaillons.
pub(super) const MEDAL: f64 = 76.0;
pub(super) const MEDAL_GAP: f64 = 12.0;
/// Abstand der Rauten neben einer Zeile.
pub(super) const ROW_GEM: f64 = 22.0;
/// Höhe des Balkens samt Rauten.
pub(super) const BAR_H: f64 = 28.0;

/// Abstand des Balkens zum Namen; die Schrift behält ihre Unterlängen.
pub(super) fn bar_gap(cells: usize) -> f64 {
    if cells > 1 { 0.0 } else { 4.0 }
}
pub(super) const BAR_W: f64 = 520.0;
/// Rand links und rechts, den mittige Zeilen für Beutel und Vorrat frei lassen: Der Beutel mit drei Ziffern passt hinein
/// (B-1388); bei zwei Ansichten ist er kleiner.
const SIDE: f64 = 216.0;
const SIDE_SPLIT: f64 = 200.0;
/// Rand rechts für die Uhr.
const CLOCK_SIDE: f64 = 124.0;
/// Abstand der Zeilen über der Hinweiszeile zum unteren Rand (`drawtip.rs`: Radar und Höhe der Taste); Meldungen stehen
/// noch eine Geschichte höher. So rückt nichts, wenn ein Hinweis kommt.
const OVER_TIP: f64 = TIP_UP + KEY_H + 10.0;
const NOTE_UP: f64 = 92.0;
/// Medaillons und „gesichert“ stehen in den Ecken gleich über dem Radar; bei zwei Ansichten beide rechts.
const CORNER: f64 = RADAR_TOP + 8.0;

/// Anker der Elemente.
pub const LEAN_ANCHORS: [Anchor; ITEM_COUNT] = {
    use Align::{Center, End, Start};
    let mut a = [anchor(Start, Start, 0.0, 0.0, RANK_MUST); ITEM_COUNT];
    a[ITEM_PLAYER] = anchor(Start, Start, MARGIN, PURSE_TOP, RANK_MUST);
    a[ITEM_SHARED] = anchor(Start, Start, MARGIN, PURSE_TOP + PURSE + 10.0, RANK_SHARED);
    a[ITEM_BOSS] = anchor(Center, Start, 0.0, 18.0, RANK_MUST);
    a[ITEM_CLOCK] = anchor(Center, Start, 0.0, 30.0, RANK_SHARED);
    a[ITEM_STORY] = anchor(Center, End, 0.0, OVER_TIP, RANK_SHARED);
    a[ITEM_EVENTS] = anchor(Center, End, 0.0, OVER_TIP, RANK_SHARED);
    a[ITEM_BANNER] = anchor(Center, End, 0.0, OVER_TIP + NOTE_UP, RANK_MUST);
    a[ITEM_TRAVEL] = anchor(Center, End, 0.0, OVER_TIP, RANK_TRAVEL);
    a[ITEM_SKILLS] = anchor(Start, End, MARGIN, CORNER, RANK_MUST);
    a[ITEM_SAVED] = anchor(End, End, MARGIN, CORNER, RANK_SAVED);
    // unter der Tageszeit-Uhr (`dayclock.rs`), die fest in der Ecke steht
    a[ITEM_EYES] = anchor(End, Start, MARGIN, 124.0, RANK_SHARED);
    a
};

/// Bei zwei Ansichten steht die Zeile des Tages höher: Dicht über dem König liegen dort die Preise.
pub const SPLIT_ANCHORS: [Anchor; ITEM_COUNT] = {
    let mut a = LEAN_ANCHORS;
    a[ITEM_PLAYER].dy = PURSE_TOP - 6.0;
    a[ITEM_SHARED].dy = PURSE_TOP + PURSE_SPLIT + 4.0;
    // Darunter beginnen die Preisschilder; am Rand bleibt Luft, manche Fernseher schneiden ihn ab
    a[ITEM_BOSS].dy = 8.0;
    a[ITEM_CLOCK].dy = 6.0;
    // Links reicht der Vorrat bis hierher
    a[ITEM_SKILLS].h = Align::End;
    a
};

/// Eine Zeile Text eines Elements.
#[derive(Clone, Copy)]
pub(super) struct Row<'a> {
    pub id: ItemId,
    pub slot: TextSlot,
    pub text: &'a str,
    pub px: f64,
    pub alpha: f64,
    /// Metall der Schrift, sonst Papierweiß in der Textschrift
    pub tones: Option<Tones>,
    /// mittige Zeile mit Schatten und einer Raute links und rechts
    pub gems: bool,
}

/// Schriftgröße des Boss-Namens bei `cells` Ansichten.
pub(super) fn boss_px(cells: usize) -> f64 {
    if cells > 1 { BOSS_SPLIT_PX } else { BOSS_PX }
}

/// Kante des Zeichens der Zeile des Tages bei `cells` Ansichten: allein steht es über der Schrift, bei zwei davor.
pub(super) fn sign_px(cells: usize) -> f64 {
    if cells > 1 { SIGN_SPLIT } else { SIGN }
}

/// Kleiner wird die Zeile des Tages neben dem Bossbalken nicht, dann entfällt sie.
const DAY_LEAST: f64 = 24.0;

/// Größe der Zeile des Tages um ihre Schrift: Zeichen darüber (allein) oder davor (zwei Ansichten), Zierlinien daneben,
/// zusammen höchstens `room` breit.
fn day_size(text: Size, cells: usize, room: f64, k: f64) -> Size {
    let (mut bare, mut h) = (text.w + 2.0 * RULE_GAP * k, text.h);
    if cells > 1 {
        bare += (SIGN_SPLIT + SIGN_GAP) * k;
    } else {
        // Die Schrift hat oben Luft, das Zeichen rückt hinein
        h += SIGN * k - 0.16 * text.h;
    }
    // In schmalen Hälften sind die Zierlinien kürzer: Der Vorrat links behält seinen Platz
    let room = room.max(bare);
    Size {
        w: (bare + 2.0 * RULE * k).min(room),
        h,
    }
}

/// Freier Rand neben den mittigen Zeilen bei `cells` Ansichten.
pub(super) fn side(cells: usize) -> f64 {
    if cells > 1 { SIDE_SPLIT } else { SIDE }
}

/// Breite der Balken in einer Zelle bei `cells` Ansichten.
fn bar_width(cells: usize, cell_w: f64, k: f64) -> f64 {
    (BAR_W * k).min(cell_w - 2.0 * side(cells) * k)
}

/// Größe der Medaillons; ohne benutzten Skill leer.
fn medals_size(l: &super::lean::Lean, k: f64) -> Size {
    let n = l.medals.count() as f64;
    if n <= 0.0 || l.medals.fade.gone() {
        return Size::default();
    }
    Size {
        w: (n * (MEDAL + MEDAL_GAP) - MEDAL_GAP) * k,
        h: MEDAL * k,
    }
}

impl Hud {
    /// Die einzeiligen Elemente der Zelle.
    pub(super) fn lean_rows<'a>(&self, st: &'a SeatState, last: bool, saved: &'a str) -> [Row<'a>; 4] {
        let l = &st.lean;
        let day = if self.cells > 1 { DAY_SPLIT_PX } else { DAY_PX };
        let line = |id, slot, l: &'a Line, px, tones| Row {
            id,
            slot,
            text: l.text.as_str(),
            px,
            alpha: l.fade.alpha(),
            tones,
            gems: true,
        };
        [
            line(ITEM_CLOCK, TextSlot::CLOCK, &l.day, day, Some(look_of(l.day.sign).0)),
            line(ITEM_EVENTS, TextSlot::EVENTS, &l.tonight, TONIGHT_PX, Some(EMBER)),
            line(ITEM_BANNER, TextSlot::BANNER, &l.notes, NOTE_PX, None),
            Row {
                id: ITEM_SAVED,
                slot: TextSlot::SAVED,
                text: saved,
                px: SAVED_PX,
                alpha: if last { l.saved.alpha() } else { 0.0 },
                tones: Some(GILT),
                gems: false,
            },
        ]
    }

    /// Größe und Lage aller Elemente, dazu die Schriftgrößen der Zeilen.
    pub(super) fn lean_place(
        &mut self,
        st: &SeatState,
        c: &Cell,
        k: f64,
        (f, title_font): (Option<&Font>, Option<&Font>),
        rows: &[Row; 4],
        taken: &[Rect],
    ) -> (Placed, [f64; 4]) {
        let (p, cell_w, l) = (c.player, c.rect.dx() as f64, &st.lean);
        let mut inp = Items::default();
        let mut px = [0.0; 4];
        let aside = self.day_aside(st, title_font, (p, k), rect_of(c.rect));
        for (r, px) in rows.iter().zip(&mut px).filter(|(r, _)| r.alpha > 0.0) {
            let f = if r.tones.is_some() { title_font } else { f };
            (inp[r.id], *px) = self.row_size(r, f, p, k, cell_w, aside);
        }
        let bag = if self.cells > 1 { PURSE_SPLIT } else { PURSE } * k;
        let (w, _) = self
            .paint
            .measure_text(title_font, p, TextSlot::GOLD, &l.coins.text, PURSE_PX * bag);
        inp[ITEM_PLAYER] = Size {
            w: bag + PURSE_GAP * k + w,
            h: bag,
        };
        if !l.stock.gone() {
            inp[ITEM_SHARED] = self.lean_stock_size(st, title_font, p, k);
        }
        if !l.eyes.fade.gone() {
            inp[ITEM_EYES] = eyes_size(self.cells, k);
        }
        inp[ITEM_SKILLS] = medals_size(l, k);
        let bar_w = bar_width(self.cells, cell_w, k);
        for (id, slot, held, size) in [
            (ITEM_BOSS, TextSlot::BOSS, &l.boss, boss_px(self.cells)),
            (ITEM_TRAVEL, TextSlot::TRAVEL, &l.travel, TRAVEL_PX),
        ] {
            if !held.fade.gone() {
                let (w, h) = self
                    .paint
                    .measure_text(title_font, p, slot, title(&held.text), size * k);
                inp[id] = Size {
                    w: w.max(bar_w),
                    h: h + (bar_gap(self.cells) + BAR_H) * k,
                };
            }
        }
        self.story_size(st, f, p, k, cell_w, &mut inp);
        let mut anchors = if self.cells > 1 { SPLIT_ANCHORS } else { LEAN_ANCHORS };
        if let Some((left, gap)) = aside {
            // mittig im freien Streifen
            anchors[ITEM_CLOCK].h = Align::Start;
            anchors[ITEM_CLOCK].dx = (left + (gap - inp[ITEM_CLOCK].w) / 2.0) / k;
        }
        (layout_by(&anchors, &inp, rect_of(c.rect), taken, k), px)
    }

    /// Größe und Schriftgröße einer Zeile; `aside` = Platz neben Bossbalken oder Tafel für die Zeile des Tages, reicht er nicht,
    /// entfällt sie.
    fn row_size(
        &mut self,
        r: &Row,
        f: Option<&Font>,
        p: i64,
        k: f64,
        cell_w: f64,
        aside: Option<(f64, f64)>,
    ) -> (Size, f64) {
        let base = r.px * k;
        let (w, h) = self.paint.measure_text(f, p, r.slot, r.text, base);
        let room = cell_w - 2.0 * if r.gems { side(self.cells) } else { MARGIN } * k;
        let gap = aside.filter(|_| r.id == ITEM_CLOCK).map(|(_, gap)| gap);
        let most = gap.map_or(room, |g| g - DAY_FRAME * k);
        let px = fit_px(base, w, most);
        if gap.is_some() && (most <= 0.0 || px < DAY_LEAST * k) {
            return (Size::default(), px);
        }
        let q = px / base;
        let text = Size { w: w * q, h: h * q };
        if r.id == ITEM_CLOCK {
            return (day_size(text, self.cells, gap.unwrap_or(room), k), px);
        }
        (text, px)
    }

    /// Beginn und Breite des freien Streifens, wenn die Zeile des Tages neben Bossbalken oder Tafel steht (`Lean::aside`):
    /// beim Balken zwischen ihm und dem Beutel, bei der Tafel auf ihrer breiteren Seite.
    fn day_aside(&mut self, st: &SeatState, f: Option<&Font>, (p, k): (i64, f64), cell: Rect) -> Option<(f64, f64)> {
        if self.cells < 2 || !st.lean.aside {
            return None;
        }
        let left = SIDE_SPLIT * k;
        if let Some(board) = st.board.spot.filter(|_| st.lean.boss.fade.gone()) {
            return Some(beside(cell, board, (left, CLOCK_SIDE * k, GAP * k)));
        }
        let cell_w = cell.w;
        let (s, px) = (title(&st.lean.boss.text), boss_px(self.cells) * k);
        let (w, _) = self.paint.measure_text(f, p, TextSlot::BOSS, s, px);
        let gap = (cell_w - w.max(bar_width(self.cells, cell_w, k))) / 2.0 - (SIDE_SPLIT + GAP) * k;
        Some((left, gap))
    }

    fn lean_stock_size(&mut self, st: &SeatState, f: Option<&Font>, p: i64, k: f64) -> Size {
        let (mut w, mut n) = (0.0_f64, 0.0);
        for (i, part) in st.parts.iter().enumerate() {
            let (tw, _) = self
                .paint
                .measure_text(f, p, TextSlot::stock(i), &part.text, STOCK_PX * k);
            w = w.max(tw);
            n += 1.0;
        }
        Size {
            w: if n > 0.0 { (STOCK_ICON + 12.0) * k + w } else { 0.0 },
            h: n * STOCK_ROW * k,
        }
    }
}

/// Die Zeile ohne die Kästchen der Reise.
pub(super) fn title(s: &str) -> &str {
    s.split("  ■").next().and_then(|t| t.split("  □").next()).unwrap_or(s)
}

#[cfg(test)]
#[path = "leanplace_tests.rs"]
mod leanplace_tests;
