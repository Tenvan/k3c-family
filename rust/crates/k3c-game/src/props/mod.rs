//! Port von `native/k3c-game/props/` (Paketkopf `props.go`): Zeichnen von Bauten, Natur und Objekten aus dem
//! Spielzustand (Sprint NG4, B-797): Burg mit Wachstumsreihe, Bauplätze mit Stufe, Schaden und Ruine, Hintergrundmauer,
//! Baustellen mit Gerüst, Bauschild, Preis-Anzeige und Wartegrund, Bäume, Felsen, Büsche, Adern mit Abbau-Schild,
//! Plantage, Portal, Ausgang, Hafen, Lager, Truhen, Sterne, Münzen, wie der Browser; Fackeln zeichnet world (Licht).
//! Alles liegt auf `Layer::BUILDINGS`, Schilder, Balken und Texte wie im Browser hinter den Figuren.
//!
//! Aufbau: `listen` rechnet je Update den abgeleiteten Zustand (`Infos`), `plan*` baut je Zelle die Zeichenliste (rein,
//! getestet), `paint` zeichnet sie; `buildings`, `sites` und `nature` sind die Auswahl-Regeln.
//!
//! Abweichungen von Go: Der Drawer hat nur `&self` (Trait `view::Drawer`); Planer, Zeichner und Zustand liegen in einer
//! `RefCell`. Die Bibliothek ist `Rc<RefCell<Library>>` wie bei `actors` (Schrift und Zeichnen brauchen sie
//! veränderlich). Die Sim-Sicht (`SimView`) bekommt der Drawer im Konstruktor; `new_pending` nimmt `LiveSimView`
//! bis RU15 und RU18 die Sim liefern.

use std::cell::{Cell as Flag, RefCell};
use std::rc::Rc;

use k3c_platform::Canvas;
use k3c_sim::state::World;

use self::boss_ground::Pass;
use self::listen::Infos;
use self::paint::Painter;
use self::painted::Works;
use self::pending::LiveSimView;
use self::plan::{Planner, Sheets};
use self::simview::SimView;
use crate::art::Library;
use crate::art::brush::SIGNS;
use crate::art::skins::{Probe, Rules, is_figure, world_skins};
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::layer::{Drawer, Layer, Listener};
use crate::view::roles::AssetSource;

pub mod assets;
pub mod boss_ground;
pub mod buildings;
pub mod coin_fountain;
pub mod coin_heap;
pub mod data;
pub mod decor;
pub mod decor_glow;
pub mod late_loot;
pub mod listen;
pub mod nature;
pub mod paint;
pub mod painted;
pub mod pending;
pub mod plan;
pub mod plan_board;
pub mod plan_castle;
pub mod plan_combat;
pub mod plan_cost;
pub mod plan_entities;
pub mod plan_hermit;
pub mod plan_lair;
pub mod plan_merchant;
pub mod plan_objects;
pub mod plan_sites;
pub mod plan_sites_cargo;
pub mod plan_sites_gate;
pub mod plan_sites_marks;
mod rim;
pub mod simview;
pub mod sites;
pub mod veins;

#[cfg(test)]
mod assets_tests;
#[cfg(test)]
mod buildings_tests;
#[cfg(test)]
mod coin_fountain_tests;
#[cfg(test)]
mod coin_heap_tests;
#[cfg(test)]
mod decor_tests;
#[cfg(test)]
mod felling_tests;
#[cfg(test)]
mod late_loot_tests;
#[cfg(test)]
mod listen_tests;
#[cfg(test)]
mod mod_tests;
#[cfg(test)]
mod nature_tests;
#[cfg(test)]
mod plan_board_tests;
#[cfg(test)]
mod plan_chest_tests;
#[cfg(test)]
mod plan_combat_tests;
#[cfg(test)]
mod plan_cost_tests;
#[cfg(test)]
mod plan_hermit_tests;
#[cfg(test)]
mod plan_lair_tests;
#[cfg(test)]
#[path = "plan_merchant_tests.rs"]
mod plan_merchant_tests;
#[cfg(test)]
mod plan_objects_stage_tests;
#[cfg(test)]
mod plan_sites_cargo_tests;
#[cfg(test)]
mod plan_sites_gate_tests;
#[cfg(test)]
mod plan_sites_tests;
#[cfg(test)]
mod plan_skins_tests;
#[cfg(test)]
mod plan_tests;
#[cfg(test)]
mod simview_tests;
#[cfg(test)]
mod sites_tests;
#[cfg(test)]
mod sizes_sites_tests;
#[cfg(test)]
mod testutil;
#[cfg(test)]
mod veins_tests;
#[cfg(test)]
mod walls_tests;

/// `State` ist der Zustand des Drawers über die Bilder: Planer (Puffer bleiben erhalten), Zeichner und Stufen-Zustand.
struct State {
    plan: Planner,
    paint: Painter,
    infos: Infos,
}

/// `Props` ist der Beitrag des Pakets: Drawer (`Layer::BUILDINGS`), Listener und AssetSource (Go: `drawer`).
pub struct Props {
    lib: Option<Rc<RefCell<Library>>>,
    view: Box<dyn SimView>,
    state: RefCell<State>,
    /// Ein `Front`-Drawer ist angemeldet: Er zeichnet das Vordere des Boss-Gebiets über die Figuren.
    fronted: Flag<bool>,
}

/// `new` liefert den Drawer der Bauten; `lib` (Grafik) darf `None` sein, dann zeichnen die Platzhalter-Formen.
pub fn new(lib: Option<Rc<RefCell<Library>>>, view: Box<dyn SimView>) -> Props {
    let sheets = lib.clone().map(|l| l as Rc<dyn Sheets>);
    Props {
        lib,
        view,
        state: RefCell::new(State {
            plan: Planner::new(sheets),
            paint: Painter::default(),
            infos: Infos::default(),
        }),
        fronted: Flag::new(false),
    }
}

/// `new_pending` wie `new` mit `LiveSimView` (die Sim-Funktionen fehlen bis RU15 und RU18).
pub fn new_pending(lib: Option<Rc<RefCell<Library>>>) -> Props {
    new(lib, Box::new(LiveSimView))
}

impl Drawer for Props {
    fn layer(&self) -> Layer {
        Layer::BUILDINGS
    }

    /// `draw` zeichnet die Bauten der Welt, in der der Spieler der Zelle steht.
    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let Some(seat) = f.seat(c.player) else {
            return;
        };
        let Some(stage) = f.stage(seat.stage) else {
            return;
        };
        let Some(w) = stage.world.as_deref() else {
            return;
        };
        let mut st = self.state.borrow_mut();
        let State { plan, paint, infos } = &mut *st;
        let mut guard = self.lib.as_ref().map(|l| l.borrow_mut());
        let art = guard.as_ref().and_then(|l| l.painted_for(&stage.level, dst));
        plan.art.clone_from(&art);
        drop(guard.take()); // der Planer fragt die Bibliothek selbst nach Maßen
        plan.viewer = viewer_of(w, seat.monarch);
        plan.boards.grow = board_scale(c, f.seats.len());
        plan.plan(Some(w), infos.info(stage.index), &c.camera, f.clock, self.view.as_ref());
        guard = self.lib.as_ref().map(|l| l.borrow_mut());
        if let Some(art) = art.as_deref() {
            let pass = if self.fronted.get() { Pass::Behind } else { Pass::All };
            boss_ground::draw(dst, art, w, c, f.clock, pass); // hinter Bauten und Figuren
        }
        let mut works = art.as_deref().map(|art| Works {
            art,
            clock: f.clock,
            lit: true,
        });
        paint.paint(dst, &plan.body, (guard.as_deref_mut(), works.as_ref()), c, f.clock);
        plan.shine.iter().for_each(|l| l.light(dst, c));
        dst.shade(false); // Preise und Balken bleiben hell
        if f.scenery.on() {
            return; // Startfilm und Kulisse: keine Preise und Balken
        }
        if let Some(w) = &mut works {
            w.lit = false;
            dst.layer(SIGNS);
        }
        paint.paint(dst, &plan.top, (guard.as_deref_mut(), works.as_ref()), c, f.clock);
        dst.layer(0);
    }
}

/// Zweiter Drawer der Bauten: Das Vordere des Boss-Gebiets liegt über den Figuren, Ufer und Wasser (`Layer::HUD`, nach
/// der Welt und vor den Anzeigen angemeldet).
pub struct Front(Rc<RefCell<Props>>);

/// `front` meldet den vorderen Drawer zu `props` an; ohne ihn zeichnet `Props` alles hinter den Figuren.
pub fn front(props: &Rc<RefCell<Props>>) -> Front {
    props.borrow().fronted.set(true);
    Front(Rc::clone(props))
}

impl Drawer for Front {
    fn layer(&self) -> Layer {
        Layer::HUD
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        let Some(stage) = f.seat(c.player).and_then(|s| f.stage(s.stage)) else {
            return;
        };
        let (Some(w), Some(lib)) = (stage.world.as_deref(), self.0.borrow().lib.clone()) else {
            return;
        };
        let art = lib.borrow().painted_for(&stage.level, dst);
        if let Some(art) = art {
            dst.shade(true); // Nacht und Lampen wie die Bauten
            boss_ground::draw(dst, &art, w, c, f.clock, Pass::Front);
            dst.shade(false);
        }
    }
}

/// So viel kleiner als im ganzen Bild dürfen die Schilder im geteilten Bild höchstens sein.
const BOARD_LEAST: f64 = 0.85;

/// Vergrößerung der Schilder einer Zelle, wenn `n` Zellen im Fenster liegen: Die Welt schrumpft im geteilten Bild stärker, als
/// Schrift es verträgt.
#[allow(clippy::cast_precision_loss)]
fn board_scale(c: &Cell, n: usize) -> f64 {
    let whole = k3c_data::look::current().cell_scale(c.world_rect().dy() as f64 * n.max(1) as f64, 1);
    if c.camera.scale > 0.0 {
        (BOARD_LEAST * whole / c.camera.scale).max(1.0)
    } else {
        1.0
    }
}

/// `skin_rules`: Ersatz-Assets der Bauten und Objekte sind Sheets mit allen Animationen der Basis (Stufen); Baum-Höhen
/// und Fels-Formen erben den Skin ihrer Art (B-994).
pub fn skin_rules(probe: &dyn Probe) -> Rules<'_> {
    Rules {
        probe,
        takes: |base| !is_figure(base),
        variants: nature::skin_variants,
        need: &[],
        rigs: false,
    }
}

/// `viewer_of` ist der Index des Monarchen `monarch` in `w.players` (`None`: keiner).
fn viewer_of(w: &World, monarch: i64) -> Option<usize> {
    w.players.iter().position(|m| m.index == monarch)
}

impl Listener for Props {
    /// `listen` rechnet den abgeleiteten Zustand aller Stufen des Frames (einmal je Update) und löst nach einem Weltwechsel
    /// die Welt-Skins auf.
    fn listen(&mut self, f: &Frame) {
        let st = self.state.get_mut();
        if let Some(lib) = &self.lib {
            let worlds = f.stages.iter().filter_map(|s| s.world.as_deref());
            st.plan.skins.follow(worlds, lib, skin_rules);
        }
        st.infos.listen(f, self.view.as_ref());
    }
}

impl AssetSource for Props {
    /// `assets` nennt alle Papier-Assets, die props im Level zeichnen kann, dazu die Ersatz-Assets der Welt-Skins (nur
    /// der aktiven Welt). Beim Laden der Level löst es die Skins vor dem ersten Takt der Welt auf (B-994).
    fn assets(&self, level: &str, w: &World) -> Vec<String> {
        let mut st = self.state.borrow_mut();
        if let Some(lib) = &self.lib {
            st.plan.skins.follow([w], lib, skin_rules);
        }
        let active = st.plan.skins.active(world_skins(w)).then_some(&st.plan.skins);
        assets::skinned_assets(level, active)
    }
}
