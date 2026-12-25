//! Laden neben dem laufenden Spiel: Welche gemalten Ebenen gebraucht werden, das Papier ihrer Nachbarn und die Blende einer
//! Hälfte, deren Ebene noch unterwegs ist. Der Ladebildschirm (`loading.rs`) bleibt frischen Spielen und Papier-Ebenen.
//!
//! Der Takt entscheidet (`sync_packs`, `sync_beside`, `sync_veils`), `run_beside` lädt am Anfang von `draw`.

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use k3c_data::painted::{FOREST, is_level};
use k3c_platform::{Canvas, Rect, log};
use k3c_sim::state::World;

use crate::art::packs::{LEVELS, Lair, Need, Pack, ROOM};
use crate::art::{ArtError, LevelLoad, Levels};
use crate::game::Game;
use crate::game::fault::level_fault;
use crate::game::levels::{stage_skins, wanted_assets};
use crate::game::loading::exits::Exits;
use crate::game::loading::riders::Wanted;
use crate::local::worlds::game_data;
use crate::view::MAX_PLAYERS;
use crate::view::frame::Stage;
use crate::view::screen::Z_VEIL;
use crate::world::camera::fade_alpha;

/// Takte zwischen zwei Blicken nach Reisepunkten.
const LOOK: u32 = 10;

/// Blende über der Hälfte eines Spielers.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
enum Veil {
    #[default]
    Open,
    /// schwarz, die Ebene lädt noch
    Held,
    /// geht seit der Zeit `since` (`Frame::clock`) auf; `view`: das Ladebild stand schon ganz und verblasst mit
    Opening { since: f64, view: bool },
}

#[derive(Default)]
pub struct Beside {
    veils: [Veil; MAX_PLAYERS],
    here: Vec<Need>,
    near: Vec<Need>,
    exits: Exits,
    pub(super) riders: Wanted,
    /// Ein Spiel oder eine Insel beginnt: Bis alle Reiter liegen, bleiben die Hälften dunkel. Danach steigt jeder ohne Blende um.
    saddling: bool,
    skins: Rc<BTreeMap<String, String>>,
    /// Welt der laufenden Insel, damit ihre Pakete Reiter und eigene Stücke tragen
    pub(in crate::game) world: Option<Rc<str>>,
    /// Spiel und Insel, für die geladen ist
    run: (u64, String),
    ticks: u32,
    /// Papier der gemalten Ebenen, das gerade lädt
    paper: Option<(Levels, LevelLoad)>,
    /// Ebenen mit kaputtem Papier: Sie laden erst, wenn jemand sie betritt
    paper_bad: BTreeSet<String>,
    /// Hinter dem Ladebildschirm, bis die erste Hälfte etwas zeigen kann
    pub(super) waits: bool,
    /// Ein Spiel hat schon Grafik: Im Messmodus lädt nur das erste Mal in einem Zug.
    settled: bool,
}

impl Game {
    /// Aufnahmen laden in einem Zug, damit das Bild nur vom Takt abhängt; Messungen nur am Anfang.
    fn at_once(&self) -> bool {
        !self.args.shots.is_empty() || (self.args.measure.seconds > 0.0 && !self.load.beside.settled)
    }

    /// Stand des gemalten Pakets; `None`, wenn das Level keine gemalte Ebene ist.
    fn pack(&self, level: &str) -> Option<Pack> {
        self.parts.art.as_ref()?.library()?.borrow().pack_of(level)
    }

    /// Ob die Ebene gemalt ist, aber noch nicht bereit (unterwegs oder kaputt).
    pub(in crate::game) fn on_the_way(&self, level: &str) -> bool {
        self.pack(level).is_some_and(|p| p != Pack::Ready)
    }

    /// Ob der Hälfte in der Ebene noch etwas fehlt.
    fn dark(&self, level: &str) -> bool {
        self.pack(level).is_some_and(|p| {
            p != Pack::Ready || self.load.beside.saddling || !self.load.levels.iter().any(|l| l == level)
        })
    }

    /// Ob der Film auf seine Landschaft wartet.
    pub(in crate::game) fn film_set_missing(&self) -> bool {
        self.on_the_way(FOREST)
    }

    /// Meldet den Paketen, wer wo steht und wohin es gleich gehen kann. Ist eine betretene Ebene kaputt, zeigt das Spiel den
    /// Grund; eine nur vorgeladene steht erst im Log.
    pub(super) fn sync_packs(&mut self) {
        let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) else {
            return;
        };
        if lib.borrow().packs.is_none() {
            return;
        }
        let mut b = std::mem::take(&mut self.load.beside);
        self.look_around(&mut b);
        let c = &self.frame.campaign;
        let moved = b.run.0 != c.run || b.run.1 != c.island;
        if moved {
            b.run = (c.run, c.island.clone());
        }
        let tight = lib.borrow().stills_busy();
        self.look_at_riders(&mut b, tight);
        let mut fault = None;
        if let Some(p) = lib.borrow_mut().packs.as_mut() {
            if moved {
                p.forget(&b.here);
            }
            p.ride(b.riders.list());
            if tight {
                p.unsaddle(b.riders.list());
            }
            b.saddling = (moved || b.saddling) && !p.seated(b.riders.list());
            p.want(&b.here, &b.near);
            let why = |n: &Need| p.fault(&n.level).map(|e| level_fault(&n.level, e));
            fault = b.here.iter().find_map(why);
        }
        self.load.beside = b;
        if let Some(msg) = fault {
            self.report_fault(msg, true);
        }
    }

    /// Schreibt `here` und `near` neu.
    fn look_around(&self, b: &mut Beside) {
        let skins = stage_skins(&self.frame.stages);
        if *b.skins != *skins {
            b.skins = Rc::new(skins.clone());
        }
        self.island_world(&mut b.world);
        let film = self.film.is_some() && !self.sim.active();
        b.here.clear();
        for st in self.frame.stages.iter().filter(|st| is_level(&st.level)) {
            if b.here.iter().all(|n| n.level != st.level) {
                let boss = st.world.as_deref().and_then(|w| w.lair_boss.as_ref());
                b.here.push(Need {
                    level: st.level.clone(),
                    // Der Film stellt seinen Häuptling abseits des Baus auf, dort lädt kein Gebiet
                    lair: match boss {
                        None => Lair::None,
                        Some(_) if film => Lair::Guest,
                        Some(x) => Lair::Boss(x.id.clone()),
                    },
                    skins: Rc::clone(&b.skins),
                    world: b.world.clone(),
                });
            }
        }
        if self.frame.stages.is_empty() {
            b.near.clear();
            b.here.push(film_need()); // die Kulisse hinter dem Menü
            return;
        }
        self.watch(&mut b.exits);
        b.ticks = b.ticks.wrapping_add(1);
        if !self.args.shots.is_empty() || !b.ticks.is_multiple_of(LOOK) {
            return;
        }
        b.near = self
            .exits(&mut b.exits)
            .into_iter()
            .filter_map(|e| {
                let depth = e.depth;
                let data = game_data().ok()?;
                let level = data.biomes.iter().find(|x| x.depth == depth)?.id.clone();
                is_level(&level).then(|| Need {
                    level,
                    lair: self.lair(depth),
                    skins: Rc::clone(&b.skins),
                    world: b.world.clone(),
                })
            })
            .collect();
    }

    /// Schreibt die Welt fort, in der die laufende Insel liegt.
    fn island_world(&self, held: &mut Option<Rc<str>>) {
        let island = &self.frame.campaign.island;
        let entry = self.frame.route.iter().find(|r| r.id == *island);
        let want = entry.map(|r| r.world.as_str());
        if held.as_deref() != want {
            *held = want.map(Rc::from);
        }
    }

    /// Der Bau in dieser Tiefe: in der untersten Stufe der Endboss der Insel, darüber der Endboss der Tiefe (B-1419).
    fn lair(&self, depth: i64) -> Lair {
        let here = &self.frame.campaign.island;
        match self.frame.route.iter().find(|r| r.id == *here) {
            Some(r) if depth < 0 || depth >= r.stages => Lair::None,
            None => Lair::None,
            Some(r) if depth + 1 < r.stages || r.end_boss.is_empty() => Lair::Usual,
            Some(r) => Lair::Boss(r.end_boss.clone()),
        }
    }

    /// Stellt das Papier der Stufen und der geladenen Nachbarn ein, ohne das Spiel anzuhalten; `false`, wenn der
    /// Ladebildschirm zuständig ist (frisches Spiel, Papier-Ebene).
    pub(super) fn sync_beside(&mut self) -> bool {
        let have = &self.load.levels;
        let smooth = |st: &Stage| have.contains(&st.level) || self.pack(&st.level).is_some();
        let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) else {
            return false;
        };
        if self.args.stall || !self.args.shots.is_empty() || have.is_empty() || self.frame.stages.is_empty() {
            return false;
        }
        if lib.borrow().packs.is_none() || !self.frame.stages.iter().all(smooth) {
            return false;
        }
        let mut goal: Vec<String> = self.frame.stages.iter().map(|s| s.level.clone()).collect();
        if let Some(p) = &lib.borrow().packs {
            let bad = &self.load.beside.paper_bad;
            goal.extend(p.levels().filter(|l| !bad.contains(*l)).map(String::from));
        }
        goal.sort_unstable();
        goal.dedup();
        self.abort_load();
        self.loading = false;
        let planned = self.load.beside.paper.as_ref().map(|(want, _)| want.keys());
        if planned.is_some_and(|k| k.eq(&goal)) {
            return true;
        }
        self.drop_paper();
        if goal != self.load.levels {
            self.plan_paper(&goal);
        }
        true
    }

    /// Plant das Papier genau der Ebenen `goal`.
    fn plan_paper(&mut self, goal: &[String]) {
        let mut stages = self.frame.stages.clone();
        let vals = stages.iter().find_map(|s| s.world.as_ref()?.vals.clone());
        for level in goal.iter().filter(|l| self.frame.stages.iter().all(|s| s.level != **l)) {
            let Some(biome) = game_data()
                .ok()
                .and_then(|d| d.biomes.iter().find(|b| b.id == *level).cloned())
            else {
                continue;
            };
            stages.push(Stage {
                index: -1,
                depth: biome.depth,
                level: level.clone(),
                world: Some(Rc::new(World {
                    biome,
                    vals: vals.clone(),
                    ..World::default()
                })),
            });
        }
        let want = wanted_assets(&stages, &self.parts.assets);
        let ld = self.parts.art.as_ref().and_then(|a| a.begin_ahead(&want));
        self.load.beside.paper = ld.map(|ld| (want, ld));
    }

    pub(super) fn drop_paper(&mut self) {
        if let Some((_, ld)) = self.load.beside.paper.take() {
            self.load.dropped.push(ld);
        }
    }

    /// Das Papier lädt nicht. Waren Ebenen ohne Spieler dabei, geht es ohne sie weiter; sonst zeigt das Spiel den Fehler.
    fn paper_failed(&mut self, e: &ArtError) {
        let want = self.load.beside.paper.take().map(|(want, _)| want).unwrap_or_default();
        let empty = |l: &String| self.frame.stages.iter().all(|s| s.level != *l);
        let ahead: Vec<String> = want.into_keys().filter(empty).collect();
        if ahead.is_empty() {
            return self.fail(e);
        }
        log::warn(
            "🤒 Papier der Nachbar-Ebene fehlt, sie lädt erst beim Betreten",
            &[("ebene", &ahead.join(",")), ("err", e)],
        );
        self.load.beside.paper_bad.extend(ahead);
    }

    /// Hält die Hälften dunkel, deren Ebene fehlt, und lässt sie danach aufgehen.
    pub(super) fn sync_veils(&mut self) {
        let clock = self.frame.clock;
        let mut veils = [Veil::Open; MAX_PLAYERS];
        for s in &self.frame.seats {
            let Some(p) = usize::try_from(s.player).ok().filter(|p| *p < MAX_PLAYERS) else {
                continue;
            };
            let level = self.frame.stage(s.stage).map(|st| st.level.as_str());
            veils[p] = match self.load.beside.veils[p] {
                _ if !self.at_once() && level.is_some_and(|l| self.dark(l)) => Veil::Held,
                Veil::Held => Veil::Opening {
                    since: clock,
                    view: level.is_some_and(|l| self.view_stands(l)),
                },
                Veil::Opening { since, .. } if fade_alpha(clock - since) <= 0.0 => Veil::Open,
                v => v,
            };
        }
        self.frame.dark = veils.map(|v| v == Veil::Held);
        self.load.beside.veils = veils;
    }

    /// Ob keine Hälfte etwas zeigen könnte.
    pub(super) fn all_dark(&self) -> bool {
        let veils = &self.load.beside.veils;
        let held = |p: i64| usize::try_from(p).is_ok_and(|p| veils.get(p) == Some(&Veil::Held));
        !self.frame.seats.is_empty() && self.frame.seats.iter().all(|s| held(s.player))
    }

    /// Ob die Hälfte des Spielers dunkel bleibt; dann zeichnet dort niemand.
    pub(in crate::game) fn held(&self, player: i64) -> bool {
        usize::try_from(player).is_ok_and(|p| self.load.beside.veils.get(p) == Some(&Veil::Held))
    }

    /// Legt die Blenden über alles, was zum Spiel gehört, aber unter ein offenes Menü.
    pub(in crate::game) fn draw_veils(&self, c: &mut dyn Canvas, menu: bool) {
        for cell in &self.frame.cells {
            let veil = usize::try_from(cell.player)
                .ok()
                .and_then(|p| self.load.beside.veils.get(p));
            let (k, view) = match veil {
                Some(Veil::Held) => (1.0, true),
                Some(Veil::Opening { since, view }) => (fade_alpha(self.frame.clock - since), *view),
                _ => continue,
            };
            if !menu {
                c.layer(Z_VEIL);
            }
            let r = cell.rect.to_rect();
            let r = Rect::new(r.x, r.y, r.w, r.h);
            #[allow(clippy::cast_possible_truncation)]
            let k = k as f32;
            c.rect(r, [0.0, 0.0, 0.0, k]);
            if view {
                self.draw_veil_view(c, cell.player, r, k);
            }
        }
    }

    /// Anfang von `draw`: lädt höchstens [`ROOM`] Byte hoch, Papier, Seekarte und gemalte Ebenen zusammen. Was übrig bleibt, und
    /// ein fester Anteil, gehört den Ladebildern, die dieses Bild noch zeichnet.
    pub(super) fn run_beside(&mut self, c: &mut dyn Canvas) {
        let lib = self.parts.art.as_ref().and_then(|a| a.library());
        let kept = lib.as_ref().map_or(0, |l| l.borrow().stills_share());
        let mut room = ROOM - kept;
        self.load_beside(c, &mut room);
        if let Some(lib) = lib {
            lib.borrow_mut().leave_room(kept + room);
        }
    }

    fn load_beside(&mut self, c: &mut dyn Canvas, room: &mut u64) {
        let once = self.at_once();
        if let (Some((_, ld)), Some(art)) = (self.load.beside.paper.as_mut(), self.parts.art.as_mut()) {
            match art.step_ahead(ld, room, c) {
                Ok(false) => {}
                Ok(true) => {
                    if let Some((want, _)) = self.load.beside.paper.take() {
                        self.load.beside.paper_bad.retain(|l| !want.contains_key(l));
                        self.set_levels(&want);
                    }
                }
                Err(e) => self.paper_failed(&e),
            }
        }
        self.feed_chart(c, room);
        if self.load.lload.is_some() {
            return; // der Ladebildschirm lädt in diesem Bild schon hoch
        }
        if let Some(lib) = self.parts.art.as_ref().and_then(|a| a.library()) {
            lib.borrow_mut().run_packs(c, (!once).then_some(room));
        }
        self.load.beside.settled |= !self.frame.stages.is_empty();
    }
}

/// Was Startfilm und Kulisse brauchen: die Oberwelt samt Endboss.
pub fn film_need() -> Need {
    Need {
        level: FOREST.to_string(),
        lair: Lair::Guest,
        ..Need::default()
    }
}

const _: () = assert!(LEVELS >= 2, "zwei Spieler in zwei Ebenen");

#[cfg(test)]
#[path = "loading_beside_tests.rs"]
pub(in crate::game) mod loading_beside_tests;

#[cfg(test)]
#[path = "loading_budget_tests.rs"]
mod loading_budget_tests;
