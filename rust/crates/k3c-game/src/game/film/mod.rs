//! Der Startfilm und die lebende Kulisse hinter dem Menü: eine eigene Insel im Speicher, unabhängig von der Sitzung der
//! Spieler (keine Datei, kein Spielstand). `shots` ist das Drehbuch, `set` stellt eine Einstellung auf, `curtain`
//! zeichnet Blenden und Schrift, `host` hängt den Film in die Schleife.
//!
//! Nach der letzten Einstellung läuft dieselbe Welt ohne Schnitt als Kulisse weiter; auch nach einem beendeten Spiel.

pub mod curtain;
mod duels;
mod flight;
mod gags;
mod host;
pub mod set;
pub mod shots;
pub mod wish;

use std::rc::Rc;
use std::sync::Arc;

use k3c_data::Data;
use k3c_platform::log;
use k3c_sim::island::{CreateOptions, Island, add_island_player, create_island_in, step_island};
use k3c_sim::state::PlayerCommand;

use self::set::{Set, cycle_of};
use self::shots::{Anchor, SHOTS, Shot};
use crate::local::route::load_world_def;
use crate::local::worlds::game_data;
use crate::view::cell::{Camera, Cell};
use crate::view::frame::{Event, Frame, Scenery, Seat, Stage, Tone};
use crate::view::settings::LANGUAGE_ENGLISH;
use crate::world::camera::{clamp_x, half_units};

/// Der Film zeigt immer dieselbe Insel.
const SEED: &str = "drei-kronen";
/// Sekunden je Takt.
const DT: f64 = 1.0 / 30.0;
/// Takte einer Blende am Schnitt.
pub const CUT: i64 = 12;
/// Takte, in denen am Ende das Menü erscheint.
pub const RISE: i64 = 45;
/// Tageszeit der Kulisse: Mitte und Ausschlag (langsam hin und zurück, ein Umlauf in `IDLE_TICKS`).
const IDLE_SWING: f64 = 0.10;
const IDLE_TICKS: f64 = 30.0 * 600.0;

/// Was gerade läuft.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Phase {
    /// der Film, Einstellung für Einstellung
    Rolling,
    /// eine Taste kam: Blende nach Schwarz, danach die Kulisse
    Leaving,
    /// Landschaft hinter dem Menü
    Backdrop,
}

pub struct Film {
    data: Arc<Data>,
    /// die unberührte Insel; jede Einstellung beginnt mit ihrer Kopie
    bare: Island,
    isl: Island,
    king: i64,
    phase: Phase,
    shot: usize,
    /// Takt in der Einstellung bzw. in der Phase
    tick: i64,
    /// Takte seit dem Beginn, läuft über Schnitte weiter
    total: u64,
    /// Blende: 0 = offen, 1 = schwarz
    veil: f64,
    /// Kulisse seit so vielen Takten (Menü erscheint)
    risen: i64,
    /// B-1462: die laufende Einlage der Kulisse, die nächste und die Ruhe davor
    gag: Option<gags::Gag>,
    next_gag: usize,
    calm: i64,
    /// Flug zur nächsten Einstellung, und das Ziel des Königs, der selbst dorthin reitet
    flight: Option<flight::Flight>,
    walk: Option<f64>,
}

impl Film {
    /// Baut die Insel des Films; `trailer`: mit dem Film beginnen, sonst gleich mit der Kulisse.
    pub fn open(trailer: bool) -> Result<Film, String> {
        let data = game_data().map_err(|e| e.to_string())?;
        let world = load_world_def(None, "")?;
        let mut bare = create_island_in(&data, &world, SEED, &[0], 1.0, CreateOptions::default())?;
        let pi = add_island_player(&mut bare, 0);
        set::arrange(&mut bare.stages[0]);
        let king = bare.stages[0].players[pi].index;
        let mut f = Film {
            data,
            isl: bare.clone(),
            bare,
            king,
            phase: if trailer { Phase::Rolling } else { Phase::Backdrop },
            shot: if trailer { 0 } else { SHOTS.len() - 1 },
            tick: 0,
            total: 0,
            veil: 1.0,
            risen: 0,
            gag: None,
            next_gag: 0,
            calm: 0,
            flight: None,
            walk: None,
        };
        f.stage_shot();
        log::info("🚀 Film", &[("einstellungen", &SHOTS.len()), ("trailer", &trailer)]);
        Ok(f)
    }

    pub fn phase(&self) -> Phase {
        self.phase
    }

    fn shot(&self) -> &'static Shot {
        &SHOTS[self.shot.min(SHOTS.len() - 1)]
    }

    /// Stellt die Einstellung auf: frische Insel, Aufbau, Vorlauf (unter Schwarz).
    fn stage_shot(&mut self) {
        let shot = self.shot();
        self.isl.clone_from(&self.bare);
        self.tick = 0;
        (self.gag, self.calm) = (None, 0);
        (self.flight, self.walk) = (None, None);
        let mut set = Set::new(&mut self.isl, &self.data, self.king);
        set.hour(shot.hours[0]);
        (shot.set)(&mut set);
        for t in -shot.prerun..0 {
            self.play(t);
        }
        for w in &mut self.isl.stages {
            w.events.clear();
        }
    }

    /// Ein Takt der Welt mit dem Auftritt der Einstellung zum Takt `t`.
    fn play(&mut self, t: i64) {
        let act = self.shot().act;
        for w in &mut self.isl.stages {
            w.events.clear();
        }
        let mut set = Set::new(&mut self.isl, &self.data, self.king);
        let mut cmd = match self.gag.as_mut() {
            Some(gag) => gag.play(&mut set),
            // vor dem Aufbau unterwegs: die alte Einstellung tritt nicht mehr auf
            None if self.flight.is_some() && t >= 0 => PlayerCommand::default(),
            None => act(&mut set, t),
        };
        if let Some(ride) = self.walking() {
            cmd = ride;
        }
        let own = std::mem::take(&mut self.isl.stages[0].events); // Meldungen der Bühne, der Takt räumt sie sonst weg
        let mut cmds = vec![PlayerCommand::default(); usize::try_from(self.king).unwrap_or(0) + 1];
        if let Some(c) = cmds.last_mut() {
            *c = cmd;
        }
        step_island(&mut self.isl, &cmds, &self.data.difficulty, DT);
        self.isl.stages[0].events.extend(own);
    }

    /// Jede Taste bricht den Film ab.
    pub fn skip(&mut self) {
        if self.phase == Phase::Rolling {
            self.phase = Phase::Leaving;
            log::info("⏩ Film übersprungen", &[("einstellung", &self.shot)]);
        }
    }

    /// Ein Takt: Welt, Blende, Schnitt.
    pub fn step(&mut self) {
        self.play(self.tick);
        self.tick += 1;
        self.total += 1;
        match self.phase {
            Phase::Rolling => self.roll(),
            Phase::Leaving => {
                self.fly(); // die Kamera fliegt unter der Blende weiter, sonst zittert sie
                self.veil += 1.0 / CUT as f64;
                if self.veil >= 1.0 {
                    self.shot = SHOTS.len() - 1;
                    self.stage_shot();
                    self.phase = Phase::Backdrop;
                    self.veil = 1.0;
                }
            }
            Phase::Backdrop => {
                self.keep_morning();
                self.risen += 1;
                self.entertain();
                self.veil = (self.veil - 1.0 / CUT as f64).max(0.0);
            }
        }
    }

    /// Hinter dem Menü ist immer Morgen: Käme die Nacht der Insel, stünde die Kulisse voller Wachen und Gefahr.
    /// B-1462: Nach einer Ruhe tritt die nächste Einlage auf, danach räumt sie wieder ab.
    fn entertain(&mut self) {
        let mut set = Set::new(&mut self.isl, &self.data, self.king);
        match &self.gag {
            Some(gag) if gag.done() => {
                gag.end(&mut set);
                (self.gag, self.calm) = (None, 0);
            }
            Some(_) => {}
            None => {
                self.calm += 1;
                if self.calm >= gags::PAUSE {
                    self.gag = Some(gags::Gag::new(self.next_gag, &mut set));
                    self.next_gag += 1;
                }
            }
        }
    }

    /// Spielt den Film von vorn (Menüpunkt „Intro“).
    pub fn replay(&mut self) {
        (self.phase, self.shot, self.total, self.risen) = (Phase::Rolling, 0, 0, 0);
        self.stage_shot();
        self.veil = 1.0;
        log::info("🚀 Film", &[("neu", &true)]);
    }

    fn keep_morning(&mut self) {
        if !matches!(self.isl.stages[0].cycle.phase.as_str(), "dawn" | "day") {
            let hour = self.hour();
            Set::new(&mut self.isl, &self.data, self.king).hour(hour);
        }
    }

    fn roll(&mut self) {
        if self.flight.is_some() {
            self.fly();
            return;
        }
        let left = self.shot().ticks - self.tick;
        let last = self.shot + 1 == SHOTS.len();
        if last && left <= 0 {
            self.phase = Phase::Backdrop;
            return;
        }
        self.veil = (1.0 - self.total as f64 / CUT as f64).clamp(0.0, 1.0); // nur der Anfang blendet auf
        if left <= 0 {
            self.take_off();
        }
    }

    /// Die Kulisse geht mit einem laufenden Spiel in Ruhe; danach blendet sie neu auf.
    pub fn rest(&mut self) {
        if self.phase != Phase::Backdrop {
            self.shot = SHOTS.len() - 1;
            self.stage_shot();
            self.phase = Phase::Backdrop;
        }
        self.veil = 1.0;
        self.risen = RISE;
    }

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

    /// Trägt Welt, König und Ereignisse in den leeren Frame des Menüs ein.
    pub fn fill(&self, f: &mut Frame) {
        let Some(w) = self.isl.stages.first() else {
            return;
        };
        let mut shown = w.clone();
        shown.cycle = cycle_of(self.hour()).unwrap_or(shown.cycle);
        shown.seed = SEED.to_string(); // ein Wald für die ganze Fahrt
        f.tick = self.total;
        f.voice = self.line(&f.settings.language).map(|l| l.0);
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
        if self.phase == Phase::Backdrop { self.veil } else { 0.0 }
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
        let k = smooth((t - 24.0) / 24.0) * smooth((n - 18.0 - t) / 18.0);
        (k > 0.0).then_some((line, k))
    }

    /// Deckkraft des Titels im letzten Bild.
    pub fn title(&self) -> f64 {
        if self.shot + 1 != SHOTS.len() || self.phase == Phase::Leaving {
            return 0.0;
        }
        if self.phase == Phase::Backdrop {
            0.0
        } else {
            smooth((self.tick as f64 - 40.0) / 45.0)
        }
    }
}

/// Weicher Übergang 0 … 1.
pub fn smooth(x: f64) -> f64 {
    let t = x.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

#[cfg(test)]
#[path = "film_tests.rs"]
mod film_tests;
#[cfg(test)]
mod soundtrack_tests;
