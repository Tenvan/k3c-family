//! Welche Reiter geladen sein müssen: das Reittier jedes Monarchen und vor dem Gatter schon das neue, damit beim
//! Umsteigen keine Lücke entsteht. Dazu die Zauber, die ein Monarch gelernt hat, ein Film zeigt oder die offene Skill-Seite zum
//! Lernen anbietet, und das Blatt des Begleiters, sobald einer da ist.

use k3c_sim::monarch::can_learn;
use k3c_sim::state::World;
use k3c_sim::world::vals;

use super::beside::Beside;
use crate::art::Monarch;
use crate::companion;
use crate::fx::spells::{RECIPES, Recipe};
use crate::game::Game;
use crate::props::plan_sites_gate::steed_look;

/// Ab dieser Entfernung (Units) zum Gatter lädt sein Tier: Auch im Galopp bleiben mehrere Sekunden, das Blatt liegt nach 0,3 s.
const NEAR: f64 = 30.0;
/// Jeder Spieler auf seinem Tier und vor einem Gatter das neue dazu. Stehen beide an verschiedenen Gattern, wartet das zweite
/// Tier bis zum Kauf: Ein viertes Blatt sprengte den Grafikspeicher (B-1422).
const MOST: usize = 3;
/// So viele Monarchen zeigt das Spiel; wer noch fehlt, dessen Pferd steht bereit.
const PLAYERS: i64 = 2;

/// Die gewünschten Reiter eines Takts, jeder einmal.
#[derive(Default)]
pub(crate) struct Wanted {
    list: Vec<&'static str>,
    /// Reiter, dahinter Zauber und Begleiter; auf die wartet niemand
    all: Vec<&'static str>,
    /// Der erste Spieler ist die Königin (`Settings::queen_first`)
    pub(crate) queen_first: bool,
}

impl Wanted {
    fn add(&mut self, sheet: &'static str) {
        if !self.list.contains(&sheet) && self.list.len() < MOST {
            self.list.push(sheet);
        }
    }

    /// Die Reiter allein: Auf sie wartet das Bild.
    pub(crate) fn list(&self) -> &[&'static str] {
        &self.list
    }

    /// Alles, was laden soll.
    pub(crate) fn all(&self) -> &[&'static str] {
        &self.all
    }

    /// Lädt `sheets` dazu; niemand wartet auf sie.
    pub(crate) fn also(&mut self, sheets: impl IntoIterator<Item = &'static str>) {
        for sheet in sheets {
            if !self.all.contains(&sheet) {
                self.all.push(sheet);
            }
        }
    }

    /// Schreibt `all` neu: die Reiter, die gelernten Zauber, den Begleiter und die Tiere am nahen Gatter.
    fn invite<'a>(&mut self, worlds: impl Iterator<Item = &'a World>) {
        self.all.clone_from(&self.list);
        for w in worlds {
            let spells = w.players.iter().flat_map(|p| &p.skills);
            let spells = spells.filter_map(|s| Recipe::of(s)).map(|r| r.sheet);
            let guest = (!w.companions.list.is_empty()).then_some(companion::SHEET);
            self.also(spells.chain(guest));
            // B-1579: das Tier, das im Gatter steht oder gleich dort bleibt
            if let Some(g) = &w.mount_gate {
                for p in w.players.iter().filter(|p| (p.x - g.x).abs() < NEAR) {
                    self.also([steed_look(&p.mount).asset, steed_look(g.stands_for(p.index).0).asset]);
                }
            }
        }
    }

    /// Schreibt beide Listen neu. Wer nicht mitspielt, behält das übliche Pferd: Dann steht er beim Beitreten sofort im Bild. Mit
    /// `tight` ist kein Platz zum Vorladen: Beim Umsteigen bleibt das alte Tier etwas länger im Bild.
    pub(crate) fn fill<'a>(&mut self, worlds: impl Iterator<Item = &'a World> + Clone, tight: bool) {
        self.list.clear();
        let queen_first = self.queen_first;
        let who = |index: i64| Monarch::of(index, queen_first);
        let sheet = |index: i64, mount: &str| who(index).sheet(mount).unwrap_or(who(index).horse());
        for w in worlds.clone() {
            for p in &w.players {
                self.add(sheet(p.index, &p.mount));
            }
        }
        for i in (0..PLAYERS).filter(|i| !worlds.clone().any(|w| w.players.iter().any(|p| p.index == *i))) {
            self.add(who(i).horse());
        }
        for w in worlds.clone().filter(|_| !tight) {
            let Some(g) = w.mount_gate.as_ref() else { continue };
            for p in w.players.iter().filter(|p| (p.x - g.x).abs() < NEAR) {
                self.add(sheet(p.index, g.stands_for(p.index).0));
            }
        }
        self.invite(worlds);
    }
}

/// Die Zauber, die der Spieler mit der Nummer `monarch` in seiner Welt gerade lernen kann.
fn learnable(w: &World, monarch: i64) -> impl Iterator<Item = &'static str> {
    let who = w.players.iter().position(|p| p.index == monarch);
    let at = who.map(|pi| (pi, vals(w)));
    let can = move |skill: &str| at.as_ref().is_some_and(|(pi, v)| can_learn(w, v, *pi, skill).is_ok());
    RECIPES.iter().filter(move |r| can(r.skill)).map(|r| r.sheet)
}

impl Game {
    /// Blickt sich nach den Reitern um; `tight`: Ein großes Bild belegt den Platz zum Vorladen.
    pub(super) fn look_at_riders(&self, b: &mut Beside, tight: bool) {
        let worlds = self.frame.stages.iter().filter_map(|s| s.world.as_deref());
        let tale = self.tale_world(); // sein König reitet das Tier der Welt
        let worlds = worlds.chain(tale);
        b.riders.queen_first = self.frame.settings.queen_first;
        b.riders.fill(worlds, tight);
        b.riders.also(self.film_spells().iter().copied());
        for s in self.frame.seats.iter().filter(|_| !tight) {
            let open = usize::try_from(s.player).ok().and_then(|p| b.pages.get(p));
            let stage = self.frame.stage(s.stage).filter(|_| open == Some(&true));
            if let Some(w) = stage.and_then(|st| st.world.as_deref()) {
                b.riders.also(learnable(w, s.monarch));
            }
        }
    }
}

#[cfg(test)]
#[path = "loading_riders_tests.rs"]
mod loading_riders_tests;
