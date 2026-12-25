//! Port von `native/k3c-game/actors/actors.go`.
//!
//! Zeichnet die Figuren aus dem Spielzustand (NG3, B-796): Monarchen auf ihrem Reittier, Truppen je Beruf, Gegner und
//! Bosse, alle aus gemalten Blättern (Entscheidung 015). Zuordnung Rolle → Blatt steht in catalog.rs (RU13.4),
//! Zustand → Animation als reine Funktionen in anim.rs.
//!
//! Ablauf: Listen (einmal je Frame) gleicht die Figuren über stabile IDs mit der Welt ab und wählt die Pose; Draw zeichnet
//! nur (figures.rs, draw.rs, painted.rs). `ActorsDrawer` (draw.rs) meldet den Zustand als Drawer und Listener an.

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_data::Source;
use k3c_sim::state::World as SimWorld;

use crate::art::Library;
use crate::art::flashes::Flashes;
use crate::art::skins::{Probe, Rules, Skins, is_figure, no_variants};
use crate::art::spelltime::ShowClock;

/// Animationen, die ein Ersatz-Gegner mindestens braucht (anim.rs; sonst bleibt die ganze Art Basis).
const FIGURE_ANIMS: [&str; 3] = [anim::ANIM_IDLE, anim::ANIM_RUN, anim::ANIM_ATTACK];

/// `skin_rules`: Ersatz-Gegner und -Bosse brauchen Ruhe, Lauf und Angriff (B-994).
pub fn skin_rules(probe: &dyn Probe) -> Rules<'_> {
    Rules {
        probe,
        takes: is_figure,
        variants: no_variants,
        need: &FIGURE_ANIMS,
        rigs: true,
    }
}
use crate::view::roles::AssetSource;

pub mod anim;
pub mod call;
pub mod catalog;
pub mod combatmarks;
pub mod draw;
pub mod fallen;
pub mod festival;
pub mod figures;
pub mod figures_pose;
pub mod foes;
mod footing;
pub mod gauge;
pub mod gestures;
mod halt;
pub mod jobmarks;
pub mod markdraw;
pub mod marks;
pub mod painted;
mod painted_signs;
mod riders;
pub mod sizes;
pub mod swarm;
pub mod towers;
mod walk;
mod windup;

#[cfg(test)]
mod loading_tests;

use catalog::{Catalog, load_catalog};
use figures::{Figure, Key, WarnKey};

/// Actors ist Drawer (LayerActors), Listener und AssetSource der Figuren (Go: `drawer`). Die `DrawImageOptions` von
/// Go entfallen.
pub struct Actors {
    pub lib: Option<Rc<RefCell<Library>>>,
    pub cat: Option<Catalog>,
    pub figs: BTreeMap<Key, Figure>,
    pub generation: u64,
    /// Darstellungszeit in Sekunden seit dem ersten Frame (steht in der Pause) und die Uhr, aus der sie läuft
    pub now: f64,
    pub time: ShowClock,
    /// Sekunden seit dem Takt davor (0 in der Pause)
    pub step: f64,
    /// Welt-x der lebenden Gegner der gerade abgeglichenen Stufe, sortiert (walk.rs)
    pub foes: Vec<f64>,
    pub warned: BTreeMap<WarnKey, bool>,
    /// Welt-Skins der aktiven Welt, aufgelöst beim Laden der Level (`assets`, B-994) und im Takt (`ActorsDrawer`)
    pub skins: RefCell<Skins>,
    /// Gefallene Gegner, die noch zu Boden gehen, und die Welten, in denen sie liegen (fallen.rs)
    pub fallen: Vec<fallen::Fallen>,
    pub grounds: Vec<fallen::Ground>,
    /// Blitz-Kontingent der Stufen, mit `fx` geteilt (`game::packages`)
    pub flashes: Flashes,
}

/// New liefert den Drawer der Figuren. lib darf `None` sein (Tests): Dann rechnet er die Posen, zeichnet aber nichts.
/// Fehlt der Katalog, steht das beim Start im Log.
pub fn new(lib: Option<Rc<RefCell<Library>>>) -> Actors {
    let mut d = Actors {
        lib,
        cat: None,
        figs: BTreeMap::new(),
        generation: 0,
        now: 0.0,
        time: ShowClock::default(),
        step: 0.0,
        foes: Vec::new(),
        warned: BTreeMap::new(),
        skins: RefCell::default(),
        fallen: Vec::new(),
        grounds: Vec::new(),
        flashes: Flashes::default(),
    };
    match load_catalog(&Source::from_env()) {
        Ok(c) => d.cat = Some(c),
        Err(e) => k3c_platform::log::error(
            "❌ Figuren-Katalog nicht lesbar, es erscheinen keine Figuren",
            &[("err", &e)],
        ),
    }
    d
}

impl Actors {
    /// Löst die Skin-Tabelle der laufenden Welt auf (Weltwechsel tauscht). Welten ohne Wertesatz (Asset-Listen ohne Spiel)
    /// lassen die Auflösung stehen.
    pub fn follow_skins<'w>(&self, worlds: impl IntoIterator<Item = &'w SimWorld>) {
        if let Some(lib) = &self.lib {
            self.skins.borrow_mut().follow(worlds, lib, skin_rules);
        }
    }
}

impl AssetSource for Actors {
    /// Löst vor dem Laden eines Levels die Welt-Skins auf; eigene Blätter nennt das Paket der Ebene (`art::packs`).
    fn assets(&self, _level: &str, w: &SimWorld) -> Vec<String> {
        self.follow_skins([w]);
        Vec::new()
    }
}
