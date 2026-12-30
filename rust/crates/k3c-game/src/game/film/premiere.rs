//! Das Intro einer Welt in der Schleife (B-1572): Beginnt ein neues Spiel, hält die Sitzung an, und der Film dieser Welt hat
//! Bild und Eingabe. Danach blendet das Spiel auf. Ein geladener Spielstand meldet keine neue Kampagne und zeigt darum nie
//! eins. Das Spiel steht dabei fertig dahinter: Seine Ebene lädt wie immer, und mit ihr alles, was der Film zeigt.

use std::mem::take;

use k3c_platform::log;
use k3c_sim::island::STANDARD_WORLD_ID;
use k3c_sim::state::World;

use super::{Film, Phase};
use crate::game::{Game, Mode};
use crate::view::frame::{Seat, Stage};

/// Das laufende Intro und die Welt des Spiels, die es im Frame vertritt.
pub(in crate::game) struct Premiere {
    pub(super) film: Film,
    stages: Vec<Stage>,
    seats: Vec<Seat>,
}

impl Premiere {
    /// Das Bild gehört noch dem Film, nicht schon dem aufblendenden Spiel.
    pub(super) fn rolls(&self) -> bool {
        self.film.phase() != Phase::Over
    }
}

impl Game {
    /// Beginnt das Intro, wenn der Frame dieses Takts eine neue Kampagne meldet. Wer den Startfilm gerade ganz gesehen hat,
    /// kennt den Königswald: Er bekommt dort nicht gleich den zweiten Film.
    pub(in crate::game) fn begin_tale(&mut self) {
        if !self.frame.campaign.fresh && self.sim.active() && !self.frame.stages.is_empty() {
            // ein laufendes Spiel: Der gesehene Startfilm zählt nur für ein neues gleich nach ihm
            self.film.iter_mut().for_each(|f| f.told = false);
        }
        if !self.frame.campaign.fresh || self.mode != Mode::Play || self.stress.is_some() {
            return;
        }
        let seen = self.film.as_mut().is_some_and(|f| take(&mut f.told));
        let wish = self.args.film;
        let off = self.frame.settings.film_off && wish.world().is_none();
        let Some(world) = self
            .frame
            .campaign
            .world
            .clone()
            .filter(|_| wish.tells(&self.args) && !off)
        else {
            return;
        };
        if seen && world.id == STANDARD_WORLD_ID {
            return;
        }
        match Film::tale(&world) {
            Some(Ok(film)) => {
                self.sim.still(true);
                self.tale = Some(Premiere {
                    film,
                    stages: Vec::new(),
                    seats: Vec::new(),
                });
            }
            Some(Err(e)) => log::warn("🤒 Intro der Welt fehlt, das Spiel beginnt gleich", &[("err", &e)]),
            None => {}
        }
    }

    /// Ob das Intro der Welt das Bild hat.
    pub(in crate::game) fn tale_rolls(&self) -> bool {
        self.tale.as_ref().is_some_and(Premiere::rolls)
    }

    /// Die Welt des laufenden Intros.
    pub(in crate::game) fn tale_world(&self) -> Option<&World> {
        let p = self.tale.as_ref().filter(|p| p.rolls())?;
        Some(p.film.world())
    }

    /// Eingabe des Takts: Solange das Intro läuft, gehört sie ihm (`true`); `pressed` überspringt es.
    pub(super) fn hear_tale(&mut self, pressed: bool) -> bool {
        let loading = self.loading;
        let Some(p) = self.tale.as_mut() else {
            return false;
        };
        if p.rolls() {
            if pressed && !loading {
                p.film.skip();
            }
            return true;
        }
        if p.film.veil() <= 0.0 {
            self.tale = None;
        }
        false
    }

    /// Stellt die Welt des Spiels wieder in den Frame (Anfang des Takts): Geräte und Plätze gehören zu ihr.
    pub(super) fn strike_tale(&mut self) {
        if let Some(p) = self.tale.as_mut() {
            (self.frame.stages, self.frame.seats) = (take(&mut p.stages), take(&mut p.seats));
        }
    }

    /// Rechnet den Takt des Intros und tauscht seine Welt in den Frame; ist es vorbei, läuft das Spiel weiter.
    pub(super) fn raise_tale(&mut self) {
        let loading = self.loading;
        let Some(p) = self.tale.as_mut() else {
            return;
        };
        let rolled = p.rolls();
        if !loading {
            p.film.step(); // hinter der Ladeanzeige wartet es
        }
        if !rolled {
            return;
        }
        self.frame.events.clear();
        self.frame.paused = false; // nur das Spiel steht
        (p.stages, p.seats) = (take(&mut self.frame.stages), take(&mut self.frame.seats));
        p.film.fill(&mut self.frame);
        if !p.rolls() {
            self.sim.still(false);
        }
    }
}

#[cfg(test)]
#[path = "premiere_tests.rs"]
mod premiere_tests;
