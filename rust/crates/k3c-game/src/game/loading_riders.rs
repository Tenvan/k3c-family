//! Welche Reiter geladen sein müssen: das Reittier jedes Monarchen in seiner Farbe und vor dem Gatter schon das neue, damit beim
//! Umsteigen keine Lücke entsteht.

use k3c_sim::state::World;

use super::beside::Beside;
use crate::art::{HOME, HORSE, Rider, rider_sheet};
use crate::game::Game;

/// Ab dieser Entfernung (Units) zum Gatter lädt sein Tier: Auch im Galopp bleiben mehrere Sekunden, das Blatt liegt nach 0,3 s.
const NEAR: f64 = 30.0;
/// Jeder Spieler auf seinem Tier und vor dem Gatter das neue dazu.
const MOST: usize = 4;

/// Die gewünschten Reiter eines Takts, jeder einmal.
#[derive(Default)]
pub(crate) struct Wanted {
    list: Vec<Rider>,
}

impl Wanted {
    fn add(&mut self, sheet: &'static str, second: bool) {
        let r = Rider { sheet, second };
        if !self.list.contains(&r) && self.list.len() < MOST {
            self.list.push(r);
        }
    }

    pub(crate) fn list(&self) -> &[Rider] {
        &self.list
    }

    /// Schreibt die Liste neu. Wer nicht mitspielt, behält das übliche Pferd: Dann steht er beim Beitreten sofort im Bild. Mit
    /// `tight` ist kein Platz zum Vorladen: Beim Umsteigen bleibt das alte Tier etwas länger im Bild.
    pub(crate) fn fill<'a>(&mut self, worlds: impl Iterator<Item = &'a World> + Clone, tight: bool) {
        self.list.clear();
        for w in worlds.clone() {
            for p in &w.players {
                self.add(rider_sheet(&p.mount).unwrap_or(HORSE), p.index % 2 == 1);
            }
        }
        for r in HOME {
            if self.list.iter().all(|have| have.second != r.second) {
                self.add(r.sheet, r.second);
            }
        }
        for w in worlds.filter(|_| !tight) {
            let Some(g) = w.mount_gate.as_ref() else { continue };
            let buys = |p: &&k3c_sim::state::Player| p.mount != g.mount && (p.x - g.x).abs() < NEAR;
            for p in w.players.iter().filter(buys) {
                if let Some(sheet) = rider_sheet(&g.mount) {
                    self.add(sheet, p.index % 2 == 1);
                }
            }
        }
    }
}

impl Game {
    /// Blickt sich nach den Reitern um; `tight`: Ein großes Bild belegt den Platz zum Vorladen.
    pub(super) fn look_at_riders(&self, b: &mut Beside, tight: bool) {
        let worlds = self.frame.stages.iter().filter_map(|s| s.world.as_deref());
        b.riders.fill(worlds, tight);
    }
}

#[cfg(test)]
#[path = "loading_riders_tests.rs"]
mod loading_riders_tests;
