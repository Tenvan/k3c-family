//! Der Film in der Schleife: Er liefert nur ohne laufendes Spiel eine Welt in den Frame, und zwar erst, nachdem Geräte,
//! Menü und Laden den leeren Frame gesehen haben. HUD, Entwickler-Anzeigen und Chronik hören ihn nie.

use k3c_platform::{Canvas, InputState, Key, PadButton, Rect, log};

use super::{Film, Phase, curtain};
use crate::game::{Game, layout};
use crate::view::frame::{Scenery, Stage, Tone};
use crate::view::screen::{Ground, Z_VEIL};

/// Eine frisch gedrückte Taste oder ein Knopf.
fn any_pressed(raw: &InputState) -> bool {
    Key::ALL.iter().any(|k| raw.just_pressed(*k))
        || raw
            .pads()
            .iter()
            .any(|p| PadButton::ALL.iter().any(|b| p.just_pressed(*b)))
}

impl Game {
    /// Hängt den Film ein, wenn die Schalter ihn wollen; ohne ihn bleibt das Menü auf seinem Papier.
    pub(in crate::game) fn hire_film(&mut self) {
        if !self.args.film.plays(&self.args) {
            return;
        }
        let off = self.sim.settings().film_off && !self.args.film.asked();
        match Film::open(self.args.film.trailer() && !off) {
            Ok(f) => self.film = Some(f),
            Err(e) => log::warn("🤒 Film fehlt, Menü ohne Landschaft", &[("err", &e)]),
        }
    }

    /// Meldet, ob der Film das Bild und die Eingabe hat (das Menü wartet); eine Taste beendet ihn.
    pub(in crate::game) fn film_rolls(&mut self) -> bool {
        if self.sim.active() {
            return false;
        }
        let pressed = any_pressed(&self.raw_input);
        let Some(film) = self.film.as_mut() else {
            return false;
        };
        if film.phase() == Phase::Backdrop {
            return !film.ready(); // erst mit sichtbarem Menü zählt die Taste wieder
        }
        if pressed && !self.loading {
            film.skip();
        }
        true
    }

    /// Räumt die Welt des Films aus dem Frame (Anfang des Takts).
    pub(in crate::game) fn strike_set(&mut self) {
        if self.frame.scenery != Scenery::None {
            (self.frame.scenery, self.frame.tone) = (Scenery::None, Tone::World);
            self.frame.stages.clear();
            self.frame.seats.clear();
            self.frame.events.clear();
        }
    }

    /// Rechnet den Takt des Films und trägt seine Welt in den Frame ein; mit laufendem Spiel ruht er.
    pub(in crate::game) fn raise_set(&mut self) {
        let missing = self.film_set_missing();
        let Some(film) = self.film.as_mut() else {
            return;
        };
        if self.sim.active() || !self.frame.stages.is_empty() {
            if film.veil() < 1.0 || film.phase() != Phase::Backdrop {
                film.rest();
            }
            return;
        }
        if missing {
            return; // die Landschaft lädt nach einem Spiel noch: so lange bleibt das Bild schwarz
        }
        if !self.loading {
            film.step(); // hinter der Ladeanzeige wartet der Film
        }
        film.fill(&mut self.frame);
    }

    /// Setzt die Kamera des Films auf die Zellen des Frames. Sie geht jedes Mal vom Grundmaßstab der Zelle aus: Je Takt
    /// entstehen mehrere Bilder, und der Zoom darf sich nicht aufschaukeln.
    pub(in crate::game) fn film_camera(&mut self, alpha: f64) {
        if self.frame.scenery == Scenery::None {
            return;
        }
        let Some(film) = self.film.as_ref() else {
            return;
        };
        let n = self.frame.cells.len();
        for i in 0..n {
            let mut c = self.frame.cells[i];
            c.camera.scale = layout::scale_n(&c, n);
            self.frame.cells[i].camera = film.camera(&self.frame, &c, alpha);
        }
    }

    /// Meldet das Bild vor dem ersten Takt des Films: schwarz, sonst blitzte das Menü auf Papier auf.
    pub(in crate::game) fn film_waits(&self) -> bool {
        self.film.is_some() && !self.sim.active() && self.frame.stages.is_empty()
    }

    /// Sagt dem Menü, worauf es liegt: auf der Kulisse, über dem stehenden gemalten Spiel oder auf Papier.
    pub(in crate::game) fn lay_ground(&mut self, c: &dyn Canvas) {
        let rise = match (self.frame.scenery, self.film.as_ref()) {
            (Scenery::Menu, Some(film)) => Some(1.0 - film.bars()),
            (Scenery::None, _) => self.painted_stage(c).then_some(1.0),
            _ => None,
        };
        let ground = rise.map_or(Ground::Paper, |rise| Ground::World { rise });
        self.parts.menus.set_ground(ground);
    }

    /// Ob das Spiel gemalt erscheint (alle sichtbaren Stufen); eine Ebene, die noch lädt, wird es gleich.
    pub(in crate::game) fn painted_stage(&self, c: &dyn Canvas) -> bool {
        let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) else {
            return false;
        };
        let shown = |s: &Stage| lib.borrow().painted_for(&s.level, c).is_some() || self.on_the_way(&s.level);
        !self.frame.stages.is_empty() && self.frame.stages.iter().all(shown)
    }

    /// Zeichnet die Blende der Kulisse über das Menü.
    pub(in crate::game) fn draw_cover(&self, c: &mut dyn Canvas) {
        let veil = self.film.as_ref().map_or(0.0, Film::cover);
        if self.frame.scenery == Scenery::Menu && veil > 0.0 {
            let (w, h) = c.size();
            c.layer(Z_VEIL);
            #[allow(clippy::cast_possible_truncation)]
            c.rect(Rect::new(0.0, 0.0, w, h), [0.0, 0.0, 0.0, veil as f32]);
        }
    }

    /// Meldet, ob der Film die Eingabe noch hat. Gehaltene Tasten zählen im Menü erst nach dem Loslassen.
    pub(in crate::game) fn film_busy(&self) -> bool {
        !self.sim.active() && self.film.as_ref().is_some_and(|f| !f.ready())
    }

    /// Zeichnet Balken, Schrift und Blende des Films über das Bild.
    pub(in crate::game) fn draw_curtain(&self, c: &mut dyn Canvas) {
        if self.frame.scenery == Scenery::None {
            return;
        }
        if let Some(film) = self.film.as_ref() {
            let lib = self.parts.art.as_ref().and_then(|a| a.library());
            let mut lib = lib.as_ref().map(|l| l.borrow_mut());
            curtain::draw(film, c, lib.as_deref_mut(), &self.frame.settings.language);
        }
    }
}
