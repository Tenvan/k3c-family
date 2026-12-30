//! Welche Zauber ein Film zeigt: Ihre Blätter laden nur auf Zuruf (`loading_riders.rs`), und in der Einstellung käme der Ruf zu
//! spät. Darum probt der Film sein Drehbuch einmal: Was der Aufbau einer Einstellung (`Shot::set`) den König mit
//! [`Set::school`] lehrt, lädt vom ersten Bild an. Das gilt für jedes Drehbuch, auch für die Intros der Welten.

use super::set::Set;
use super::{Film, Phase};
use crate::fx::spells::Recipe;
use crate::game::Game;

impl Film {
    /// Die Blätter aller Zauber des Drehbuchs, jedes einmal.
    pub(in crate::game) fn spells(&self) -> &[&'static str] {
        self.cast.get_or_init(|| self.rehearse())
    }

    /// Baut jede Einstellung auf einer Kopie der Insel auf und liest, was der König kann.
    fn rehearse(&self) -> Vec<&'static str> {
        let mut isl = self.bare.clone();
        let mut out = Vec::new();
        for shot in self.script {
            isl.clone_from(&self.bare);
            (shot.set)(&mut Set::new(&mut isl, &self.data, self.king));
            let skills = isl.stages[0].players.iter().flat_map(|p| &p.skills);
            for sheet in skills.filter_map(|s| Recipe::of(s)).map(|r| r.sheet) {
                if !out.contains(&sheet) {
                    out.push(sheet);
                }
            }
        }
        out
    }
}

impl Game {
    /// Die Zauber des laufenden Startfilms oder Intros; hinter dem Menü zaubert niemand.
    pub(in crate::game) fn film_spells(&self) -> &[&'static str] {
        let tale = self.tale.as_ref().filter(|p| p.rolls()).map(|p| &p.film);
        let intro = self.film.as_ref().filter(|_| !self.sim.active());
        let film = tale.or(intro).filter(|f| f.phase() != Phase::Backdrop);
        film.map_or(&[], Film::spells)
    }
}

#[cfg(test)]
#[path = "cast_tests.rs"]
mod cast_tests;
