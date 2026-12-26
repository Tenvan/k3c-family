//! Skill-Seite des Spielers: Einträge, Fußzeile und Texte, neu nur bei Änderung.

use super::skillmenu::menu_entries;
use super::skillpage::build_page;
use super::skilltext::{menu_line, new_menu_key};
use super::state::SeatState;
use k3c_sim::monarch::{available_points, can_learn, can_respec};
use k3c_sim::state::purse::purse_of_skill;
use k3c_sim::state::{Player, World};
use k3c_sim::world::vals;

impl SeatState {
    /// skills: Einträge des offenen Skill-Menüs und ihre Texte.
    pub fn skills(&mut self, lang: &str, w: &World, m: &Player) {
        if !self.menu.open {
            return;
        }
        let points = self.refresh_entries(w, m);
        let mut k = new_menu_key(
            lang,
            &self.profile,
            self.menu.cursor,
            points,
            &self.entries,
            &self.slots,
        );
        let at = usize::try_from(self.menu.cursor).ok().and_then(|i| self.entries.get(i));
        k.gold = at.map_or(0, |e| purse_of_skill(&vals(w), &e.id));
        if self.m_menu.as_ref() != Some(&k) {
            self.menu_line = menu_line(&k.lang, &k.profile);
            self.page = build_page(&k, &self.entries);
            self.m_menu = Some(k);
        }
    }

    /// refresh_entries liest die Einträge des Menüs aus der Simulation und liefert die freien Punkte.
    pub fn refresh_entries(&mut self, w: &World, m: &Player) -> i64 {
        // Go: `sim.AvailablePoints`, `sim.CanLearn`, `sim.CanRespec` (Spieler `m` der Stufe `w`; fehlt er dort: nichts lernbar).
        let Some(pi) = w.players.iter().position(|p| p.index == m.index) else {
            self.entries = menu_entries(std::mem::take(&mut self.entries), &m.skills, 0, &|_| false, false);
            return 0;
        };
        let v = vals(w);
        let points = available_points(w, pi);
        let can = |id: &str| can_learn(w, &v, pi, id).is_ok();
        let respec = m.crown.is_none() && can_respec(w, &v, pi).is_ok();
        let out = std::mem::take(&mut self.entries);
        self.entries = menu_entries(out, &m.skills, points, &can, respec);
        points
    }
}
