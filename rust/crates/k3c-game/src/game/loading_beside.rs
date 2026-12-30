//! Laden neben dem laufenden Spiel: Welche gemalten Ebenen gebraucht werden und die Blende einer Hälfte, deren Ebene noch
//! unterwegs ist. Der Ladebildschirm (`loading.rs`) bleibt frischen Spielen und neuen Inseln.
//!
//! Der Takt entscheidet (`sync_packs`, `sync_veils`), `run_beside` lädt am Anfang von `draw`.

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_data::painted::{FOREST, is_level};
use k3c_platform::{Canvas, Rect};
use k3c_sim::state::Event as SimEvent;

use crate::art::packs::{LEVELS, Lair, Need, Pack, ROOM};
use crate::audio::events::{STAIRS_DOWN_EVENT, STAIRS_UP_EVENT};
use crate::game::Game;
use crate::game::fault::level_fault;
use crate::game::levels::stage_skins;
use crate::game::loading::exits::Exits;
use crate::game::loading::riders::Wanted;
use crate::local::worlds::game_data;
use crate::view::MAX_PLAYERS;
use crate::view::frame::Event;
use crate::view::screen::Z_VEIL;
use crate::world::camera::fade_alpha;

/// Takte zwischen zwei Blicken nach Reisepunkten.
const LOOK: u32 = 10;

/// B-1561: So lange steht das Ladebild nach einer Treppe mindestens (Sekunden).
pub const STAIR_SECONDS: f64 = 2.0;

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
    /// Stufe je Spieler und bis wann das Ladebild nach der Treppe steht
    stairs: [Option<(i64, f64)>; MAX_PLAYERS],
    /// Tests der Paket-Blende: ohne die Mindestzeit der Treppe
    pub(in crate::game) skip_stairs: bool,
    here: Vec<Need>,
    near: Vec<Need>,
    exits: Exits,
    pub(super) riders: Wanted,
    /// Wessen Skill-Seite offen ist (`OverlayStep::skills`)
    pub(in crate::game) pages: [bool; MAX_PLAYERS],
    /// Ein Spiel oder eine Insel beginnt: Bis alle Reiter liegen, bleiben die Hälften dunkel. Danach steigt jeder ohne Blende um.
    saddling: bool,
    skins: Rc<BTreeMap<String, String>>,
    /// Welt der laufenden Insel, damit ihre Pakete Reiter und eigene Stücke tragen
    pub(in crate::game) world: Option<Rc<str>>,
    /// Spiel und Insel, für die geladen ist
    run: (u64, String),
    ticks: u32,
    /// Ein Spiel oder eine Insel hat begonnen, Stufen und Plätze standen aber noch nie zusammen im Frame
    pub(super) fresh: bool,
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
        self.parts.art.as_ref()?.borrow().pack_of(level)
    }

    /// Ob die Ebene gemalt ist, aber noch nicht bereit (unterwegs oder kaputt).
    pub(in crate::game) fn on_the_way(&self, level: &str) -> bool {
        self.pack(level).is_some_and(|p| p != Pack::Ready)
    }

    /// Ob der Hälfte in der Ebene noch etwas fehlt.
    fn dark(&self, level: &str) -> bool {
        self.pack(level)
            .is_some_and(|p| p != Pack::Ready || self.load.beside.saddling)
    }

    /// Ob der Film auf seine Landschaft wartet.
    pub(in crate::game) fn film_set_missing(&self) -> bool {
        self.on_the_way(FOREST)
    }

    /// Meldet den Paketen, wer wo steht und wohin es gleich gehen kann. Ist eine betretene Ebene kaputt, zeigt das Spiel den
    /// Grund; eine nur vorgeladene steht erst im Log.
    pub(super) fn sync_packs(&mut self) {
        let Some(lib) = self.parts.art.clone() else {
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
            (b.run, b.fresh) = ((c.run, c.island.clone()), true);
            b.stairs = Default::default(); // ein neues Spiel oder eine neue Insel ist keine Treppe
        }
        let tight = lib.borrow().stills_busy();
        self.look_at_riders(&mut b, tight);
        let mut fault = None;
        if let Some(p) = lib.borrow_mut().packs.as_mut() {
            if moved {
                p.forget(&b.here);
            }
            p.ride(b.riders.all());
            if tight {
                p.unsaddle(b.riders.all());
            }
            b.saddling = (moved || b.saddling) && !p.seated(b.riders.list());
            p.want(&b.here, &b.near);
            let why = |n: &Need| p.fault(&n.level).map(|e| level_fault(&n.level, e));
            fault = b.here.iter().find_map(why);
        }
        self.load.beside = b;
        if let Some(msg) = fault {
            self.report_fault(msg);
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

    /// Hält die Hälften dunkel, deren Ebene fehlt, und lässt sie danach aufgehen.
    pub(super) fn sync_veils(&mut self) {
        let clock = self.frame.clock;
        let mut veils = [Veil::Open; MAX_PLAYERS];
        let mut rides = Vec::new();
        for s in &self.frame.seats {
            let Some(p) = usize::try_from(s.player).ok().filter(|p| *p < MAX_PLAYERS) else {
                continue;
            };
            let level = self.frame.stage(s.stage).map(|st| st.level.as_str());
            let until = match self.load.beside.stairs[p] {
                Some((stage, until)) if stage == s.stage => until,
                Some((from, _)) if !self.load.beside.skip_stairs => {
                    rides.push((from, s.stage, s.player));
                    clock + STAIR_SECONDS
                }
                Some(_) => clock,
                None => clock,
            };
            self.load.beside.stairs[p] = Some((s.stage, until));
            let dark = clock < until || level.is_some_and(|l| self.dark(l));
            veils[p] = match self.load.beside.veils[p] {
                _ if !self.at_once() && dark => Veil::Held,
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
        for (from, to, player) in rides {
            self.gallop(from, to, player);
        }
    }

    /// Hinter dem Ladebild galoppiert das Pferd über die Treppe (B-1561): ein Ereignis für den Ton, noch in diesem Takt.
    fn gallop(&mut self, from: i64, to: i64, player: i64) {
        let name = if to > from { STAIRS_DOWN_EVENT } else { STAIRS_UP_EVENT };
        let mut data = SimEvent::default();
        data.insert("type".into(), name.into());
        data.insert("player".into(), player.into());
        self.frame.events.push(Event {
            stage: from.max(to),
            tick: self.frame.tick,
            data,
        });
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

    /// Anfang von `draw`: lädt höchstens [`ROOM`] Byte hoch, Seekarte und Ebenen zusammen; in einem Zug ohne Grenze. Was übrig
    /// bleibt, und ein fester Anteil, gehört den Ladebildern, die dieses Bild noch zeichnet.
    pub(in crate::game) fn run_beside(&mut self, c: &mut dyn Canvas) {
        let Some(lib) = self.parts.art.clone() else {
            return;
        };
        lib.borrow_mut().stills.at_once = !self.args.shots.is_empty();
        let kept = lib.borrow().stills_share();
        let mut room = ROOM - kept;
        self.feed_chart(c, &mut room);
        let once = self.at_once();
        let mut lib = lib.borrow_mut();
        lib.run_packs(c, (!once).then_some(&mut room));
        lib.leave_room(kept + room);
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
