//! Start der Schleife mit Schaltern: das Spiel der Szene und der Vorlauf vor dem ersten Bild.

use k3c_platform::{Canvas, InputState, log};

use super::Game;
use super::stack::Mode;
use crate::view::session::NewGame;

impl Game {
    /// Lässt `Scene::tick` Takte vorlaufen und legt danach das Menü der Szene auf; im Messmodus baut es nach dem ersten Takt
    /// die Last-Szene auf (die Plätze der Spieler stehen dann). Mit `c` (Aufnahme) lädt jeder Takt, was er verlangt, und ein
    /// Spiel ohne Vorlauf rechnet den ersten Takt, sonst wäre das erste Bild leer.
    pub(super) fn prerun(&mut self, mut c: Option<&mut (dyn Canvas + '_)>) -> Result<(), String> {
        let raw = InputState::new();
        let mut ticks = self.args.scene.tick;
        if let Some(s) = self.shots.as_mut().filter(|_| ticks == 0 && self.sim.active()) {
            s.began();
            ticks = 1;
        }
        for i in 0..ticks {
            self.advance_on(&raw, c.as_deref_mut());
            if i == 0 && self.meter.is_some() {
                let load = self.args.measure.load.clone();
                self.measure_load(&load)?;
            }
        }
        self.open_menu(c)
    }

    /// Startet das Spiel der Szene ohne Menü.
    pub(super) fn start_scene(&mut self) -> Result<(), String> {
        let sc = &self.args.scene;
        let devices = sc.devices();
        let started = if sc.load.is_empty() {
            let g = NewGame {
                seed: sc.seed.clone(),
                depth: sc.depth,
                devices,
                world: self.args.film.world().unwrap_or_default().to_string(),
                ..NewGame::default()
            };
            self.sim.new_game(g)
        } else {
            self.sim.load(&sc.load, &devices)
        };
        started.map_err(|e| e.to_string())?;
        for (_, d) in sc.companion_devices() {
            self.sim.join_companion(d).map_err(|e| e.to_string())?;
        }
        self.mode = Mode::Play;
        let sc = &self.args.scene;
        log::info(
            "🚀 Szene gestartet",
            &[
                ("seed", &sc.seed),
                ("load", &sc.load),
                ("tiefe", &sc.depth),
                ("spieler", &sc.players),
                ("vorlauf", &sc.tick),
            ],
        );
        Ok(())
    }
}
