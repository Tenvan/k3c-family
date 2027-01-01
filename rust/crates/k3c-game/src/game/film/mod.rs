//! Der Startfilm und die lebende Kulisse hinter dem Menü: eine eigene Insel im Speicher, unabhängig von der Sitzung der
//! Spieler (keine Datei, kein Spielstand). `shots` ist das Drehbuch, `set` stellt eine Einstellung auf, `curtain`
//! zeichnet Blenden und Schrift, `host` hängt den Film in die Schleife.
//!
//! `tales` hält die Intros der Welten (B-1572): Sie laufen mit demselben Werkzeug vor einem neuen Spiel.
//!
//! Nach der letzten Einstellung läuft dieselbe Welt ohne Schnitt als Kulisse weiter; auch nach einem beendeten Spiel.

mod cast;
pub mod curtain;
mod duels;
mod flight;
mod gags;
mod host;
pub(in crate::game) mod premiere;
pub mod set;
pub mod shots;
mod show;
pub mod tale;
mod tales;
pub mod wish;

use std::cell::OnceCell;
use std::sync::Arc;

use k3c_data::Data;
use k3c_level::level::HARBOR_KIND;
use k3c_platform::log;
use k3c_sim::island::{CreateOptions, Island, WorldDef, add_island_player, create_island_in, step_island};
use k3c_sim::state::PlayerCommand;

use self::set::Set;
use self::shots::{SHOTS, Shot};
use crate::local::route::load_world_def;
use crate::local::worlds::game_data;

/// Der Film zeigt immer dieselbe Insel.
const SEED: &str = "drei-kronen";
/// Der Platz des Hafens im Film (B-1584): Auf dieser Karte sind Bühne und Kamera eingerichtet; im Spiel steht er, wo es die
/// Insel sagt.
const HARBOR_SLOT: i64 = -2;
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
    /// das Intro einer Welt ist vorbei, das Spiel blendet auf
    Over,
}

pub struct Film {
    data: Arc<Data>,
    /// die Einstellungen in ihrer Reihenfolge
    script: &'static [Shot],
    /// Seed der Insel, zugleich des Waldes im Bild
    seed: String,
    /// Intro einer Welt: endet schwarz statt als Kulisse und trägt keinen Titel
    tale: bool,
    /// Der Film lief bis zum Ende, niemand hat ihn abgebrochen
    told: bool,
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
    /// die Zauber des Drehbuchs, einmal geprobt (`cast.rs`)
    cast: OnceCell<Vec<&'static str>>,
}

impl Film {
    /// Baut die Insel des Films; `trailer`: mit dem Film beginnen, sonst gleich mit der Kulisse.
    pub fn open(trailer: bool) -> Result<Film, String> {
        let data = game_data().map_err(|e| e.to_string())?;
        let world = load_world_def(None, "")?;
        let mut f = Film::on(data, &world, SEED, SHOTS)?;
        set::arrange(&mut f.bare.stages[0]);
        if !trailer {
            (f.phase, f.shot) = (Phase::Backdrop, SHOTS.len() - 1);
        }
        f.stage_shot();
        log::info("🚀 Film", &[("einstellungen", &SHOTS.len()), ("trailer", &trailer)]);
        Ok(f)
    }

    /// Die erste Insel der Welt mit einem König, noch ohne aufgestellte Einstellung.
    fn on(data: Arc<Data>, world: &WorldDef, seed: &str, script: &'static [Shot]) -> Result<Film, String> {
        let mut world = world.clone();
        let plans = world.islands.iter_mut().flat_map(|i| i.planned_chunks.values_mut());
        for c in plans.flatten().filter(|c| c.kind == HARBOR_KIND) {
            c.slot = HARBOR_SLOT;
        }
        let mut bare = create_island_in(&data, &world, seed, &[0], 1.0, CreateOptions::default())?;
        let pi = add_island_player(&mut bare, 0);
        let king = bare.stages[0].players[pi].index;
        Ok(Film {
            data,
            script,
            seed: seed.to_string(),
            tale: false,
            told: false,
            isl: bare.clone(),
            bare,
            king,
            phase: Phase::Rolling,
            shot: 0,
            tick: 0,
            total: 0,
            veil: 1.0,
            risen: 0,
            gag: None,
            next_gag: 0,
            calm: 0,
            flight: None,
            walk: None,
            cast: OnceCell::new(),
        })
    }

    pub fn phase(&self) -> Phase {
        self.phase
    }

    fn shot(&self) -> &'static Shot {
        &self.script[self.shot.min(self.script.len() - 1)]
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
        if self.phase == Phase::Over {
            self.veil = (self.veil - 1.0 / CUT as f64).max(0.0);
            return;
        }
        self.play(self.tick);
        self.tick += 1;
        self.total += 1;
        match self.phase {
            Phase::Rolling => self.roll(),
            Phase::Leaving => {
                self.fly(); // die Kamera fliegt unter der Blende weiter, sonst zittert sie
                self.veil += 1.0 / CUT as f64;
                if self.veil >= 1.0 && self.tale {
                    self.end();
                } else if self.veil >= 1.0 {
                    self.shot = self.script.len() - 1;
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
            Phase::Over => {}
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
        self.told = false;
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
        let last = self.shot + 1 == self.script.len();
        if last && left <= 0 {
            self.told = true;
            if self.tale {
                self.end();
            } else {
                self.phase = Phase::Backdrop;
            }
            return;
        }
        self.veil = (1.0 - self.total as f64 / CUT as f64).clamp(0.0, 1.0); // nur der Anfang blendet auf
        if last && self.tale {
            self.veil = self.veil.max(1.0 - left as f64 / CUT as f64); // und das Intro einer Welt am Ende ab
        }
        if left <= 0 {
            self.take_off();
        }
    }

    /// Die Kulisse geht mit einem laufenden Spiel in Ruhe; danach blendet sie neu auf.
    pub fn rest(&mut self) {
        if self.phase != Phase::Backdrop {
            self.shot = self.script.len() - 1;
            self.stage_shot();
            self.phase = Phase::Backdrop;
        }
        self.veil = 1.0;
        self.risen = RISE;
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
#[cfg(test)]
mod stage_tests;
#[cfg(test)]
mod voice_tests;
