//! Ablauf einer Zelle: die Anzeige oder die Skill-Seite, darüber die Seekarte.

use k3c_platform::Canvas;

use super::Hud;
use super::boardplace::Spot;
use super::draw::rect_of;
use super::fonts::scale_of;
use super::lean::Lean;
use super::seachart_view::Sheets;
use crate::view::cell::Cell;

/// Die laufende Meldung der Hälfte (Ablehnung, Fehler). Die Karte deckt die ganze Zelle und zeigt sie darum selbst.
pub(super) fn report_of(l: &Lean) -> &str {
    if l.notes.fade.gone() { "" } else { &l.notes.text }
}

impl Hud {
    /// draw_cell zeichnet die Anzeigen des Spielers der Zelle c.
    /// Invariante: Ab dem Ausleihen der Bibliothek (Schrift) ruft nichts im Zeichenweg `Hud::font` (Doppelausleihe); die
    /// Blätter der Anzeige und der Karte stehen vorher bereit.
    pub fn draw_cell(&mut self, dst: &mut dyn Canvas, c: &Cell) {
        let Some(i) = usize::try_from(c.player)
            .ok()
            .filter(|i| self.seat(*i as i64).is_some())
        else {
            return;
        };
        // der Zustand wird für den Durchlauf herausgenommen (Draw ändert nur Messungen)
        let mut st = std::mem::take(&mut self.seats[i]);
        self.paint.stencils(dst);
        let k = scale_of(c, self.cells as i64);
        let icons = self.lean_icons(&st);
        let clock = self.find_clock_art();
        st.board.span = Some(c.camera.span());
        let board = st
            .board
            .sign
            .filter(|_| st.board.shows())
            .map(|s| Spot::of(c, (&s, st.board.king), k, self.cells > 1));
        if let Some(at) = &board {
            st.board.spot = Some(at.rect());
        }
        let hung = board.map(|at| (at, self.find_board_art(&st.board.board)));
        let skills = st.menu.open.then(|| self.find_skill_art(&st.entries));
        let trophy = st.sea.open.then(|| {
            let memo = st.sea.rows.iter().flat_map(|r| &r.nodes).any(|n| n.pointed);
            self.chart_request(dst, memo)
        });
        let lib = self.lib.clone();
        let mut guard = lib.as_ref().map(|l| l.borrow_mut());
        let parts = guard
            .as_deref_mut()
            .map(|l| (&mut l.font, &mut l.title, &l.stills.chart));
        let (mut font, mut title, chart) = match parts {
            Some((f, t, c)) => (Some(f), Some(t), Some(c)),
            None => (None, None, None),
        };
        // Unter Skill-Seite und Karte bleibt es still: Goldschrift läge sonst über der Karte (eigene Ausschnitte)
        if trophy.is_none() && skills.is_none() && st.gate.map.is_none() {
            if let Some((at, art)) = &hung {
                self.draw_board(dst, &mut st, *at, art, (font.as_deref_mut(), title.as_deref_mut()));
            }
            self.draw_lean(dst, &st, c, k, (font.as_deref_mut(), title.as_deref_mut()), &icons);
            if !st.lean.dark {
                super::dayclock::draw(dst, c, k, st.lean.dial, &clock);
            }
        }
        if let Some(trophy) = trophy {
            let mut seat = std::mem::take(&mut self.chart.seats[i]);
            let fonts = (font.as_deref_mut(), title.as_deref_mut());
            let art = (Sheets(chart), trophy, report_of(&st.lean));
            self.draw_chart(dst, &mut seat, &st.sea, rect_of(c.rect), fonts, art);
            self.chart.seats[i] = seat;
        }
        if let Some(art) = &skills {
            self.draw_skills(dst, &mut st, c, k, (font, title), art);
        } else {
            self.draw_gate_map(dst, &st.gate, c, font);
        }
        self.seats[i] = st;
        dst.layer(0);
    }
}
