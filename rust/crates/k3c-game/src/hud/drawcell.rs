//! Ablauf einer Zelle: volles HUD, knapper Modus oder Skill-Seite, darüber Seekarte und Menü.

use k3c_platform::Canvas;

use super::Hud;
use super::draw::rect_of;
use super::fonts::scale_of;
use super::seachart_view::Sheets;
use super::state::SeatState;
use crate::view::cell::Cell;

/// Die laufende Meldung der Hälfte (Ablehnung, Fehler): knapp aus der Notizzeile, sonst das Banner. Die gemalte Karte
/// deckt die ganze Zelle und zeigt sie darum selbst.
pub(super) fn report_of(st: &SeatState, lean: bool) -> &str {
    match lean {
        true if st.lean.notes.fade.gone() => "",
        true => &st.lean.notes.text,
        false => &st.banner.showing,
    }
}

impl Hud {
    /// draw_cell zeichnet die Anzeigen des Spielers der Zelle c (Go: `Draw` des Drawers): Vorlagen, Maßstab, Welt-Texte,
    /// die Elemente der Zelle, Seekarte und Menü; in gemalten Welten die knappe Anzeige oder die Skill-Seite.
    /// Invariante: Ab dem Ausleihen der Bibliothek (Schrift) ruft nichts im Zeichenweg `Hud::icon`/`Hud::font`
    /// (Doppelausleihe); Icons und Sheets der Karte stehen vorher bereit.
    pub fn draw_cell(&mut self, dst: &mut dyn Canvas, c: &Cell) {
        let Some(i) = usize::try_from(c.player)
            .ok()
            .filter(|i| self.seat(*i as i64).is_some())
        else {
            return;
        };
        // der Zustand wird für den Durchlauf herausgenommen (Draw ändert nur Messungen und Layout-Cache)
        let mut st = std::mem::take(&mut self.seats[i]);
        self.paint.stencils(dst);
        let k = scale_of(c, self.cells as i64);
        let lean = st.lean.on && self.can_paint;
        if !(lean && self.painted_maps()) {
            self.refresh_icon_cache(); // Tasten aus Papier: In der gemalten Welt gibt es goldene
        }
        let icons = if lean { self.lean_icons(&st) } else { self.icons() };
        let skills = (lean && st.menu.open)
            .then(|| self.find_skill_art(&st.entries))
            .flatten();
        // In gemalten Welten steht die gemalte Karte; die Papierkarte wird dort nicht angefragt
        let charted = st.sea.open && self.painted_maps();
        let trophy = charted.then(|| {
            let memo = st.sea.rows.iter().flat_map(|r| &r.nodes).any(|n| n.pointed);
            self.chart_request(dst, memo)
        });
        let sea_art = (st.sea.open && !charted).then(|| self.sea_art_of(&st.sea)).flatten();
        let lib = self.lib.clone();
        let mut guard = lib.as_ref().map(|l| l.borrow_mut());
        let parts = guard
            .as_deref_mut()
            .map(|l| (&mut l.font, &mut l.title, &l.stills.chart));
        let (mut font, mut title, chart) = match parts {
            Some((f, t, c)) => (Some(f), Some(t), Some(c)),
            None => (None, None, None),
        };
        // Unter Skill-Seite und gemalter Karte bleibt es still: Goldschrift läge sonst über der Karte (eigene Ausschnitte)
        let quiet = charted || skills.is_some();
        if lean && !quiet {
            self.draw_lean(dst, &st, c, k, (font.as_deref_mut(), title.as_deref_mut()), &icons);
        } else if !quiet {
            self.draw_world_texts(dst, &st, c, k, font.as_deref_mut());
            self.draw_items(dst, &st, c, k, font.as_deref_mut(), &icons);
        }
        if let Some(trophy) = trophy {
            let mut seat = std::mem::take(&mut self.chart.seats[i]);
            let fonts = (font.as_deref_mut(), title.as_deref_mut());
            let art = (Sheets(chart), trophy, report_of(&st, lean));
            self.draw_chart(dst, &mut seat, &st.sea, rect_of(c.rect), fonts, art);
            self.chart.seats[i] = seat;
        } else {
            self.draw_sea(dst, &mut st.sea, c, k, font.as_deref_mut(), sea_art);
        }
        match &skills {
            Some(art) => self.draw_skills(dst, &mut st, c, k, (font, title), art),
            None if st.menu.open => self.draw_menu(dst, &mut st, c, k, font),
            None => {}
        }
        self.seats[i] = st;
        dst.layer(0);
    }
}
