//! Was der Film zeigt: Tageszeit, Welt im Frame, Kamera, Zeile, Titel und Blenden.

use std::rc::Rc;

use k3c_sim::state::World;
use k3c_sim::state::festival_view::FestivalState;

use super::set::cycle_of;
use super::shots::Anchor;
use super::{Film, IDLE_SWING, IDLE_TICKS, Phase, RISE, flight, smooth};
use crate::view::cell::{Camera, Cell};
use crate::view::frame::{Event, Frame, Scenery, Seat, Stage, Tone};
use crate::view::settings::LANGUAGE_ENGLISH;
use crate::world::camera::{clamp_x, half_units};

/// Takte vor dem ersten Schimmer der Zeile; mit ihm beginnt die Stimme.
const LEAD: f64 = 24.0;
pub(super) const TALE_LEAD: f64 = 4.0;

impl Film {
    /// Anteil der Einstellung, der vorbei ist (0 … 1), `alpha` zwischen zwei Takten.
    fn part(&self, alpha: f64) -> f64 {
        ((self.tick as f64 - 1.0 + alpha) / self.shot().ticks as f64).clamp(0.0, 1.0)
    }

    /// Gezeigte Tageszeit (0 … 4, `world::painted::heaven`).
    pub fn hour(&self) -> f64 {
        if let Some(h) = self.flight_hour() {
            return h;
        }
        let [a, b] = self.shot().hours;
        let h = a + (b - a) * self.part(1.0);
        if self.phase == Phase::Backdrop {
            let over = (self.tick - self.shot().ticks).max(0) as f64 / IDLE_TICKS;
            return h + IDLE_SWING * (1.0 - (over * std::f64::consts::TAU).cos()) / 2.0;
        }
        h
    }

    /// Das Fest der Welt über einer Einstellung mit `Tone::Feast`: ihr eigenes Stück samt Laternen oder Fackeln.
    fn feast(&self, w: &World) -> Option<FestivalState> {
        let rule = w.festival_rule.as_ref().filter(|_| self.shot().tone == Tone::Feast)?;
        Some(FestivalState {
            effect: rule.effect.clone(),
        })
    }

    /// Trägt Welt, König und Ereignisse in den leeren Frame des Menüs ein.
    pub fn fill(&self, f: &mut Frame) {
        let Some(w) = self.isl.stages.first() else {
            return;
        };
        let mut shown = w.clone();
        shown.cycle = cycle_of(self.hour()).unwrap_or(shown.cycle);
        shown.festival = self.feast(w);
        shown.seed.clone_from(&self.seed); // ein Wald für die ganze Fahrt
        f.tick = self.total;
        let lang = usize::from(f.settings.language == LANGUAGE_ENGLISH);
        f.voice = self.said(lang);
        if self.phase == Phase::Rolling {
            f.script.extend(self.script[self.shot..].iter().map(|s| s.line[lang]));
        }
        f.scenery = if self.phase == Phase::Backdrop {
            Scenery::Menu
        } else {
            Scenery::Film
        };
        f.tone = if f.scenery == Scenery::Film {
            self.shot().tone
        } else {
            Tone::World
        };
        if self.phase == Phase::Rolling && (self.flight.is_none() && self.tick >= 0) {
            f.events.extend(w.events.iter().map(|e| Event {
                stage: 0,
                tick: self.total,
                data: e.clone(),
            }));
        }
        f.stages = vec![Stage {
            index: 0,
            depth: 0,
            level: w.biome.id.clone(),
            world: Some(Rc::new(shown)),
        }];
        f.seats = vec![Seat {
            player: 0,
            monarch: self.king,
            ..Seat::default()
        }];
    }

    /// Kamera der Einstellung für die Zelle `c`: weiche Fahrt zwischen zwei Bezugspunkten, in den Grenzen der Stufe.
    pub fn camera(&self, f: &Frame, c: &Cell, alpha: f64) -> Camera {
        let mut k = c.camera;
        let Some(w) = f.world(c) else {
            return k;
        };
        let king = f.monarch(c.player).map_or(w.hub_x, |m| m.x);
        let at = |a: Anchor| flight::anchor_x(w, king, a);
        let (x, zoom) = self.flight_view(at, alpha).unwrap_or_else(|| {
            let t = smooth(self.part(alpha));
            let [near, far] = self.shot().zoom;
            let [a, b] = self.shot().cam;
            (at(a) + (at(b) - at(a)) * t, near + (far - near) * t)
        });
        k.scale *= zoom;
        k.x = clamp_x(x, half_units(&k), w.width_units);
        k
    }

    /// Wie weit das Menü noch fehlt (1 = ganz im Film, 0 = ganz da).
    pub fn hidden(&self) -> f64 {
        match self.phase {
            Phase::Backdrop => 1.0 - smooth(self.risen as f64 / RISE as f64),
            _ => 1.0,
        }
    }

    /// Schwarz auch über dem Menü: Nach einem Spiel blendet die Kulisse samt Titel und Zeilen gemeinsam auf.
    pub fn cover(&self) -> f64 {
        if matches!(self.phase, Phase::Backdrop | Phase::Over) {
            self.veil
        } else {
            0.0
        }
    }

    pub fn veil(&self) -> f64 {
        self.veil
    }

    /// Ob das Menü zu sehen ist und Eingaben annimmt.
    pub fn ready(&self) -> bool {
        self.phase == Phase::Backdrop && self.veil <= 0.0 && self.risen >= RISE * 2 / 3
    }

    /// Zeile der Einstellung in der Sprache `lang` mit ihrer Deckkraft; in der Kulisse keine.
    pub fn line(&self, lang: &str) -> Option<(&'static str, f64)> {
        let s = self.shot();
        let line = s.line[usize::from(lang == LANGUAGE_ENGLISH)];
        if self.phase != Phase::Rolling || line.is_empty() {
            return None;
        }
        let (t, n) = (self.tick as f64, s.ticks as f64);
        let k = smooth((t - self.lead()) / 24.0) * smooth((n - 18.0 - t) / 18.0);
        (k > 0.0).then_some((line, k))
    }

    fn lead(&self) -> f64 {
        if self.tale { TALE_LEAD } else { LEAD }
    }

    /// Der Satz, den der Erzähler gerade spricht: ab dem ersten Schimmer der Zeile, bis die nächste Einstellung steht. Ein
    /// abgebrochener Film spricht nicht.
    fn said(&self, lang: usize) -> Option<&'static str> {
        let line = self.shot().line[lang];
        let on = self.phase == Phase::Rolling && self.tick as f64 > self.lead();
        (on && !line.is_empty()).then_some(line)
    }

    /// Deckkraft des Titels im letzten Bild.
    pub fn title(&self) -> f64 {
        if self.tale || self.shot + 1 != self.script.len() || self.phase == Phase::Leaving {
            return 0.0;
        }
        if self.phase == Phase::Backdrop {
            0.0
        } else {
            smooth((self.tick as f64 - 40.0) / 45.0)
        }
    }
}
