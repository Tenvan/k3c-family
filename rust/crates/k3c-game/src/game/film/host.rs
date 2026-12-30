//! Der Film in der Schleife: Er liefert nur ohne laufendes Spiel eine Welt in den Frame, und zwar erst, nachdem Geräte,
//! Menü und Laden den leeren Frame gesehen haben. HUD, Entwickler-Anzeigen und Chronik hören ihn nie.

use k3c_platform::{Canvas, InputState, Key, PadButton, Rect, log};

use super::{Film, Phase, curtain};
use crate::game::{Game, layout};
use crate::view::cell::Camera;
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
    /// Hängt den Film ein, wenn die Schalter ihn wollen; ohne ihn liegt das Menü auf dunklem Grund.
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
        if self.tale.is_some() {
            let pressed = any_pressed(&self.raw_input);
            return self.hear_tale(pressed);
        }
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

    /// Der Film im Bild: das Intro der Welt, sonst Startfilm und Kulisse.
    fn shown_film(&self) -> Option<&Film> {
        self.tale.as_ref().map(|p| &p.film).or(self.film.as_ref())
    }

    /// Räumt die Welt des Films aus dem Frame (Anfang des Takts).
    pub(in crate::game) fn strike_set(&mut self) {
        if self.frame.scenery != Scenery::None {
            (self.frame.scenery, self.frame.tone) = (Scenery::None, Tone::World);
            self.frame.stages.clear();
            self.frame.seats.clear();
            self.frame.events.clear();
            self.frame.voice = None;
            self.strike_tale();
        }
    }

    /// Rechnet den Takt des Films und trägt seine Welt in den Frame ein; mit laufendem Spiel ruht er.
    pub(in crate::game) fn raise_set(&mut self) {
        self.raise_tale();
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
        let Some(film) = self.shown_film() else {
            return;
        };
        let n = self.frame.cells.len();
        let views: Vec<Camera> = (self.frame.cells.iter())
            .map(|c| {
                let mut c = *c;
                c.camera.scale = layout::scale_n(&c, n);
                film.camera(&self.frame, &c, alpha)
            })
            .collect();
        for (c, view) in self.frame.cells.iter_mut().zip(views) {
            c.camera = view;
        }
    }

    /// Meldet das Bild vor dem ersten Takt des Films: schwarz, sonst blitzte das Menü auf dunklem Grund auf.
    pub(in crate::game) fn film_waits(&self) -> bool {
        self.film.is_some() && !self.sim.active() && self.frame.stages.is_empty()
    }

    /// Sagt dem Menü, worauf es liegt: auf der Kulisse, über dem stehenden gemalten Spiel oder auf dunklem
    /// Grund.
    pub(in crate::game) fn lay_ground(&mut self, c: &dyn Canvas) {
        let rise = match (self.frame.scenery, self.film.as_ref()) {
            (Scenery::Menu, Some(film)) => Some(1.0 - film.hidden()),
            (Scenery::None, _) => self.painted_stage(c).then_some(1.0),
            _ => None,
        };
        let ground = rise.map_or(Ground::Dark, |rise| Ground::World { rise });
        self.parts.menus.set_ground(ground);
    }

    /// Ob das Spiel gemalt erscheint (alle sichtbaren Stufen); eine Ebene, die noch lädt, wird es gleich.
    pub(in crate::game) fn painted_stage(&self, c: &dyn Canvas) -> bool {
        let Some(lib) = &self.parts.art else {
            return false;
        };
        let shown = |s: &Stage| lib.borrow().painted_for(&s.level, c).is_some() || self.on_the_way(&s.level);
        !self.frame.stages.is_empty() && self.frame.stages.iter().all(shown)
    }

    /// Ob die Blende über Menü bzw. Spiel liegt (`draw_cover`) statt nur über dem Filmbild.
    fn covers(&self) -> bool {
        let opens = self.frame.scenery == Scenery::None && self.tale.is_some(); // das Spiel nach dem Intro der Welt
        opens || self.frame.scenery == Scenery::Menu
    }

    /// Zeichnet die Blende der Kulisse über das Menü.
    pub(in crate::game) fn draw_cover(&self, c: &mut dyn Canvas) {
        let veil = self.shown_film().map_or(0.0, Film::cover);
        if self.covers() && veil > 0.0 {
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

    /// Zeichnet Schrift und Blende des Films über das Bild.
    pub(in crate::game) fn draw_curtain(&self, c: &mut dyn Canvas) {
        if self.frame.scenery == Scenery::None {
            return;
        }
        if let Some(film) = self.shown_film() {
            // im letzten Takt eines Intros steht noch der Film im Bild: Dann ist die ganze Blende seine
            let veil = film.veil() - if self.covers() { film.cover() } else { 0.0 };
            let mut lib = self.parts.art.as_ref().map(|l| l.borrow_mut());
            curtain::draw(film, veil, c, lib.as_deref_mut(), &self.frame.settings.language);
        }
    }
}
