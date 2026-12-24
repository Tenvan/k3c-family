//! Start der Schleife mit Schaltern: das Spiel der Szene und der Vorlauf vor dem ersten Bild.

use k3c_platform::{InputState, log};

use super::Game;
use super::stack::Mode;
use crate::view::session::NewGame;

impl Game {
    /// Lässt `Scene::tick` Takte vorlaufen; im Messmodus baut es nach dem ersten Takt die Last-Szene auf (die Plätze
    /// der Spieler stehen dann).
    pub(super) fn prerun(&mut self) -> Result<(), String> {
        let raw = InputState::new();
        for i in 0..self.args.scene.tick {
            self.advance(&raw);
            if i == 0 && self.meter.is_some() {
                let load = self.args.measure.load.clone();
                self.measure_load(&load)?;
            }
        }
        Ok(())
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
                ..NewGame::default()
            };
            self.sim.new_game(g)
        } else {
            self.sim.load(&sc.load, &devices)
        };
        started.map_err(|e| e.to_string())?;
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
