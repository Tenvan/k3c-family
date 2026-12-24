//! Ablauf einer Zelle: volles HUD, knapper Modus oder Skill-Seite, darüber Seekarte und Menü.

use k3c_platform::Canvas;

use super::Hud;
use super::fonts::scale_of;
use crate::view::cell::Cell;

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
        self.refresh_icon_cache();
        let k = scale_of(c, self.cells as i64);
        let lean = st.lean.on && self.can_paint;
        let icons = if lean { self.lean_icons(&st) } else { self.icons() };
        let skills = (lean && st.menu.open)
            .then(|| self.find_skill_art(&st.entries))
            .flatten();
        let sea_art = st.sea.open.then(|| self.sea_art_of(&st.sea)).flatten();
        let lib = self.lib.clone();
        let mut guard = lib.as_ref().map(|l| l.borrow_mut());
        let both = guard.as_deref_mut().map(|l| (&mut l.font, &mut l.title));
        let (mut font, mut title) = both.unzip();
        if lean {
            // Unter der Skill-Seite bleibt es still
            if skills.is_none() {
                self.draw_lean(dst, &st, c, k, (font.as_deref_mut(), title.as_deref_mut()), &icons);
            }
        } else {
            self.draw_world_texts(dst, &st, c, k, font.as_deref_mut());
            self.draw_items(dst, &st, c, k, font.as_deref_mut(), &icons);
        }
        self.draw_sea(dst, &mut st.sea, c, k, font.as_deref_mut(), sea_art);
        match &skills {
            Some(art) => self.draw_skills(dst, &mut st, c, k, (font, title), art),
            None if st.menu.open => self.draw_menu(dst, &mut st, c, k, font),
            None => {}
        }
        self.seats[i] = st;
        dst.layer(0);
    }
}
