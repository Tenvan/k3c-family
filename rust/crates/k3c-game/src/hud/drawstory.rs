//! Maße der Geschichtszeile (`story.rs`, B-974): ein bis zwei Zeilen, gezeichnet in `drawlean.rs`. Passt die längere Zeile
//! nicht in die Zelle, wird die Schrift kleiner (`fit_px`), nicht umbrochen und nicht gekürzt.

use super::Hud;
use super::draw::{BOX_PAD_X, BOX_PAD_Y, fit_px};
use super::fonts::STORY_PX;
use super::layout::{GAP, ITEM_STORY, Items};
use super::paint::TextSlot;
use super::state::SeatState;
use super::story::StoryEntry;
use crate::art::{Font, LINE_SPACING};

/// StoryFit sind Schriftgröße und Maße der beiden Zeilen eines Eintrags, so dass die längere in die Breite `cell_w`
/// passt.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct StoryFit {
    pub px: f64,
    pub wa: f64,
    pub ha: f64,
    pub wb: f64,
    pub hb: f64,
}

impl Hud {
    /// fit_story misst den Eintrag `e` in der Größe der Rolle (gemerkt je Spieler: einmal je Text, nicht je Bild) und
    /// rechnet Größe und Maße im Verhältnis herunter, wenn die längere Zeile nicht in `cell_w` passt.
    pub fn fit_story(&mut self, e: &StoryEntry, f: Option<&Font>, p: i64, k: f64, cell_w: f64) -> StoryFit {
        let base = STORY_PX * k;
        let (wa, ha) = self.paint.measure_text(f, p, TextSlot::STORY_A, &e.a, base);
        let (wb, hb) = self.paint.measure_text(f, p, TextSlot::STORY_B, &e.b, base);
        let px = fit_px(base, wa.max(wb) + 2.0 * BOX_PAD_X * k, cell_w - 2.0 * GAP * k);
        let s = px / base;
        StoryFit {
            px,
            wa: wa * s,
            ha: ha * s,
            wb: wb * s,
            hb: hb * s,
        }
    }

    /// story_size trägt die Fläche des laufenden Eintrags des Spielers in das Layout ein (ohne Eintrag: nichts).
    pub fn story_size(&mut self, st: &SeatState, f: Option<&Font>, p: i64, k: f64, cell_w: f64, inp: &mut Items) {
        if st.story.showing.a.is_empty() {
            return;
        }
        let m = self.fit_story(&st.story.showing, f, p, k, cell_w);
        if m.wa.max(m.wb) > 0.0 {
            (inp[ITEM_STORY].w, inp[ITEM_STORY].h) = story_box(m.wa, m.ha, m.wb, m.hb, m.px, k);
        }
    }
}

/// story_box ist die Fläche um zwei Zeilen der Breiten `wa` und `wb` (`hb` == 0: nur eine Zeile) in der Schriftgröße
/// `px`.
pub fn story_box(wa: f64, ha: f64, wb: f64, hb: f64, px: f64, k: f64) -> (f64, f64) {
    let h = if hb > 0.0 { LINE_SPACING * px + hb } else { ha };
    (wa.max(wb) + 2.0 * BOX_PAD_X * k, h + 2.0 * BOX_PAD_Y * k)
}
