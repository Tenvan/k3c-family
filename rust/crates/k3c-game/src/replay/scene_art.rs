//! Die gemalte Grafik der Wiedergabe und der Läufe im Fenster: das Paket der gezeigten Ebene und die Reiter der Monarchen,
//! geladen in einem Zug, damit ein Bild nur vom Takt abhängt. Sie lebt so lange wie das Fenster: Ein neuer Lauf in derselben
//! Ebene lädt nichts, eine andere Ebene löst die älteste ab (`Packs`).

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::Canvas;
use k3c_sim::state::World;

use crate::art::packs::{Lair, Need, Packs};
use crate::art::skins::world_skins;
use crate::art::{Config, Library, Rider, complete};
use crate::game::fault::level_fault;
use crate::game::levels::planner::Planner;
use crate::game::loading::riders::Wanted;

pub struct SceneArt {
    /// Bibliothek der Welt, liest den Stand der geteilten mit
    pub world: Rc<Library>,
    /// Bibliothek der übrigen Zeichner; sie hält die Pakete, wenn es gemalte Grafik gibt
    pub shared: Rc<RefCell<Library>>,
    need: Need,
    riders: Wanted,
    /// Reiter, für die geladen ist
    ridden: Vec<Rider>,
}

/// Was die Ebene `level` der Welt `w` braucht. Die Welt der Insel steht nicht im Zustand, ihre eigenen Stücke fehlen darum.
fn need_of(level: &str, w: &World) -> Need {
    let boss = w.lair_boss.as_ref();
    Need {
        level: level.to_string(),
        lair: boss.map_or(Lair::None, |b| Lair::Boss(b.id.clone())),
        skins: Rc::new(world_skins(w).clone()),
        world: None,
    }
}

/// Ob `need` noch gilt; ohne Allokation, weil jedes Bild fragt.
fn holds(need: &Need, level: &str, w: &World) -> bool {
    let lair = match (&need.lair, w.lair_boss.as_ref()) {
        (Lair::Boss(id), Some(b)) => *id == b.id,
        (Lair::None, None) => true,
        _ => false,
    };
    lair && need.level == level && *need.skins == *world_skins(w)
}

/// Prüft die gemalte Grafik und lädt Gemeinsames samt der ersten Ebene.
fn start(cfg: &Config, need: Need, c: &mut dyn Canvas) -> Result<Packs, String> {
    let files = complete::files(&cfg.grafik_dir)?;
    if !c.can_paint() {
        return Err("Die Zeichenfläche kann die gemalte Welt nicht zeichnen.".to_string());
    }
    Packs::start(files, Box::new(Planner::open()?), need, c).map_err(|e| complete::broken(&e))
}

impl SceneArt {
    /// Öffnet die Grafik unter `cfg` mit der Ebene `level`. Was fehlt, steht in `notes`: ohne Schrift gibt es keine
    /// Bibliothek, ohne gemalte Grafik eine ohne Bilder.
    pub fn open(cfg: &Config, level: &str, w: &World, c: &mut dyn Canvas, notes: &mut Vec<String>) -> Option<SceneArt> {
        let cfg = Config {
            rig_dir: std::path::PathBuf::new(), // die gemalte Welt kennt keine Rigs
            ..cfg.clone()
        };
        let mut open = || Library::new(cfg.clone()).map_err(|e| notes.push(format!("Bibliothek: {e}")));
        let (mut world, mut shared) = (open().ok()?, open().ok()?);
        let need = need_of(level, w);
        match start(&cfg, need.clone(), c) {
            Ok(p) => {
                (world.shelf, shared.painted) = (Some(p.shelf()), Some(p.art()));
                shared.packs = Some(p);
            }
            Err(e) => notes.push(e),
        }
        Some(SceneArt {
            world: Rc::new(world),
            shared: Rc::new(RefCell::new(shared)),
            need,
            riders: Wanted::default(),
            ridden: Vec::new(),
        })
    }

    /// Lädt, was die Ebene `level` und die Reiter von `w` neu brauchen; meist nichts. Meldet eine kaputte Ebene.
    pub fn follow(&mut self, level: &str, w: &World, c: &mut dyn Canvas) -> Option<String> {
        self.riders.fill(std::iter::once(w), false);
        let same = holds(&self.need, level, w);
        if same && self.riders.list() == self.ridden {
            return None;
        }
        if !same {
            self.need = need_of(level, w);
        }
        self.ridden.clear();
        self.ridden.extend_from_slice(self.riders.list());
        let mut lib = self.shared.borrow_mut();
        let packs = lib.packs.as_mut()?;
        packs.want(std::slice::from_ref(&self.need), &[]);
        packs.ride(&self.ridden);
        lib.run_packs(c, None);
        let why = lib.packs.as_ref()?.fault(level)?;
        Some(level_fault(level, why))
    }
}
