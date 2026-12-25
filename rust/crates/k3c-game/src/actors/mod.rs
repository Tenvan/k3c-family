//! Port von `native/k3c-game/actors/actors.go`.
//!
//! Zeichnet die Figuren aus dem Spielzustand (NG3, B-796): Monarchen auf ihrem Reittier, Truppen je Beruf, Gegner und
//! Bosse. Figuren mit Teile-Baum laufen als Rig (art::Actor, art::Painter), `requisite`-Figuren als Sheet. Zuordnung
//! Rolle → Asset steht in catalog.rs (RU13.4), Zustand → Animation als reine Funktionen in anim.rs.
//!
//! Ablauf: Listen (einmal je Frame) gleicht die Figuren über stabile IDs mit der Welt ab, wählt die Pose und schreibt
//! Animation und Umhang aller Rig-Figuren im Takt fort; Draw zeichnet nur (figures.rs, pose.rs, draw.rs; RU13.4/5).
//!
//! Abweichung von Go: Die Rig-Actors brauchen eine Zeichenfläche (Textur-Upload) und die Bibliothek veränderlich;
//! `lib` ist darum `Rc<RefCell<Library>>`, `check_rigs` nimmt die Zeichenfläche, und `ActorsDrawer` (draw.rs) meldet
//! den Zustand als Drawer und Listener an. Die Rig-Bilder lädt der Aufrufer vorher (`Library::load_rigs`).

use std::cell::RefCell;
use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use k3c_data::Source;
use k3c_platform::Canvas;
use k3c_sim::state::World as SimWorld;

use crate::art::flashes::Flashes;
use crate::art::skins::{Probe, Rules, Skins, is_figure, no_variants, world_skins};
use crate::art::spelltime::ShowClock;
use crate::art::{Library, Painter};

/// Animationen, die ein Ersatz-Gegner als Sheet mindestens braucht (anim.rs; sonst bleibt die ganze Art Basis).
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
pub mod levels;
pub mod markdraw;
pub mod marks;
pub mod painted;
mod painted_signs;
pub mod placeholder;
pub mod pose;
mod riders;
pub mod sizes;
pub mod swarm;
pub mod towers;
mod walk;
mod windup;

#[cfg(test)]
mod loading_tests;

use catalog::{Catalog, load_catalog};
use combatmarks::MARK_ASSETS;
use figures::{Figure, Key, WarnKey};
use jobmarks::SIGN_ASSETS;
use markdraw::Ink;

/// Actors ist Drawer (LayerActors), Listener und AssetSource der Figuren (Go: `drawer`). Die `DrawImageOptions` von
/// Go entfallen.
pub struct Actors {
    pub lib: Option<Rc<RefCell<Library>>>,
    pub cat: Option<Catalog>,
    pub painter: Option<Painter>,
    /// Vorlagen der Anzeigen, beim ersten Zeichnen angelegt (markdraw.rs)
    pub ink: Option<Ink>,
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
    /// Assets, die als Sheet gezeichnet werden (AssetSource)
    pub sheets: Vec<String>,
    /// Welt-Skins der aktiven Welt, aufgelöst beim Laden der Level (`assets`, B-994) und im Takt (`ActorsDrawer`)
    pub skins: RefCell<Skins>,
    /// Boss-Sheets, die nicht ladbar sind und als Platzhalter erscheinen (placeholder.rs, B-1322)
    pub placeholders: RefCell<BTreeSet<String>>,
    /// Die gerade abgeglichene Stufe zeigt die gemalte Welt.
    pub stage_painted: bool,
    /// Gefallene Gegner, die noch zu Boden gehen, und die Welten, in denen sie liegen (fallen.rs)
    pub fallen: Vec<fallen::Fallen>,
    pub grounds: Vec<fallen::Ground>,
    /// Blitz-Kontingent der Stufen, mit `fx` geteilt (`game::packages`)
    pub flashes: Flashes,
}

/// New liefert den Drawer der Figuren. lib darf `None` sein (Tests): Dann rechnet er die Posen, zeichnet aber nichts.
/// Fehlt der Katalog, steht das beim Start im Log; die Rigs prüft `check_rigs` (braucht die Zeichenfläche).
pub fn new(lib: Option<Rc<RefCell<Library>>>) -> Actors {
    let mut d = Actors {
        lib: lib.clone(),
        cat: None,
        painter: None,
        ink: None,
        figs: BTreeMap::new(),
        generation: 0,
        now: 0.0,
        time: ShowClock::default(),
        step: 0.0,
        foes: Vec::new(),
        warned: BTreeMap::new(),
        sheets: Vec::new(),
        skins: RefCell::default(),
        placeholders: RefCell::default(),
        stage_painted: false,
        fallen: Vec::new(),
        grounds: Vec::new(),
        flashes: Flashes::default(),
    };
    let cat = match load_catalog(&Source::from_env()) {
        Ok(c) => c,
        Err(e) => {
            k3c_platform::log::error(
                "❌ Figuren-Katalog nicht lesbar, es erscheinen keine Figuren",
                &[("err", &e)],
            );
            return d;
        }
    };
    d.sheets = cat.sheet_assets();
    d.cat = Some(cat);
    let Some(lib) = lib else {
        return d;
    };
    if lib.borrow().config().rig_dir.as_os_str().is_empty() {
        return d; // das Spiel zeichnet gemalte Figuren, keine Rigs
    }
    match lib.borrow().new_painter() {
        Ok(p) => d.painter = Some(p),
        Err(e) => {
            k3c_platform::log::error("❌ Rig-Zeichner fehlt, es erscheinen keine Rig-Figuren", &[("err", &e)]);
            return d;
        }
    }
    d
}

impl Actors {
    /// checkRigs legt je Rig-Look einmal einen Actor an, damit eine fehlende Rig-Datei beim Start im Log steht und
    /// nicht erst, wenn die Figur auftaucht. In fester Reihenfolge (sortierte Arten, `BTreeMap`): Die Teil-Bilder
    /// landen so bei jedem Start an derselben Stelle im Atlas, sonst weicht das lineare Filtern um ±1 ab (Aufnahme
    /// nicht bildgleich).
    pub fn check_rigs(&mut self, canvas: &mut dyn Canvas) {
        let Some(cat) = self.cat.clone() else {
            return;
        };
        let mut n = 0;
        for m in [&cat.troops, &cat.enemies, &cat.bosses] {
            for l in m.values() {
                if !l.sheet {
                    let (_, broken) = self.new_actor(canvas, l, None);
                    if !broken {
                        n += 1;
                    }
                }
            }
        }
        let (_, broken) = self.new_actor(canvas, &cat.player(0), Some(""));
        if !broken {
            n += 1;
        }
        k3c_platform::log::info("✅ Figuren geladen", &[("rigs", &n), ("sheets", &self.sheets.len())]);
    }

    /// Löst die Skin-Tabelle der laufenden Welt auf (Weltwechsel tauscht). Welten ohne Wertesatz (Asset-Listen ohne Spiel)
    /// lassen die Auflösung stehen.
    pub fn follow_skins<'w>(&self, worlds: impl IntoIterator<Item = &'w SimWorld>) {
        if let Some(lib) = &self.lib {
            self.skins.borrow_mut().follow(worlds, lib, skin_rules);
        }
    }
}

impl AssetSource for Actors {
    /// Assets nennt die Sheets der `requisite`-Figuren, die im Level vorkommen können (Biom und Tiefe der Welt,
    /// levels.rs).
    /// Löst vorher die Welt-Skins auf und nennt die Sheets der Ersatz-Figuren mit.
    fn assets(&self, _level: &str, w: &SimWorld) -> Vec<String> {
        let Some(cat) = &self.cat else {
            return Vec::new();
        };
        self.follow_skins([w]);
        let skins = self.skins.borrow();
        let active = skins.active(world_skins(w)).then_some(&*skins);
        let mut out = cat.level_sheets(w, active);
        self.drop_unloadable_bosses(&mut out, &cat.boss_sheets(w, active));
        // Banner, Krone und Schild: Papier-Bilder der Anzeigen (B-940)
        out.extend(MARK_ASSETS.iter().chain(&SIGN_ASSETS).map(|s| (*s).to_string()));
        out.sort();
        out.dedup();
        out
    }
}
