//! Tests der Welt-Skins und die Spiel-Hilfen (`stages`, `painted`, `game_with`), die sich alle Lade-Tests teilen. Geladen wird
//! im Zeichen-Takt: `run_pending_load`.

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;
use std::sync::Arc;

use k3c_platform::{Canvas, Frame as Batch};
use k3c_sim::state::{World, WorldValues};

use super::*;
use crate::art::packs::{Need, Packs};
use crate::art::packs_testutil::{Shelfmark, grafik, need, piece};
use crate::art::{Config, Library};
use crate::game::testutil::{FakeSim, parts};
use crate::game::{Args, Game};
use crate::view::frame::Seat;
use crate::view::screen::StepKind;

/// Stufen mit den gegebenen Leveln (Go: `stages`).
pub fn stages(levels: &[&str]) -> Vec<Stage> {
    levels
        .iter()
        .enumerate()
        .map(|(i, lv)| Stage {
            index: i as i64,
            level: (*lv).to_string(),
            world: Some(Rc::new(World::default())),
            ..Stage::default()
        })
        .collect()
}

/// Eine Bibliothek mit den gemalten Paketen aus `dir`; nur `first` liegt schon.
pub fn painted(dir: std::path::PathBuf, first: Need, c: &mut dyn Canvas) -> Rc<RefCell<Library>> {
    let mut lib = Library::new(Config {
        grafik_dir: dir,
        font_path: "gibt-es-nicht.ttf".into(),
        ..Config::default()
    })
    .unwrap();
    lib.packs = Packs::open(&lib.config().grafik_dir, Box::new(Shelfmark::default()), first, c).unwrap();
    lib.painted = lib.packs.as_ref().map(Packs::art);
    Rc::new(RefCell::new(lib))
}

/// Eine Schleife mit der Bibliothek, im Menü und ohne Kulisse.
pub fn game_with(art: Option<Rc<RefCell<Library>>>, args: Args) -> Game {
    let log = Rc::new(RefCell::new(Vec::new()));
    let mut p = parts(StepKind::Stay, &log, Vec::new());
    p.art = art;
    let (sim, _) = FakeSim::new(2);
    let mut g = Game::new(p, Box::new(sim), args).unwrap_or_else(|e| unreachable!("{e}"));
    g.film = None;
    g
}

/// Der Gegner der Höhle in [`Shelfmark`].
const FOE: &str = "gegner/noch-nicht-gemalt";

/// Eine Stufe in der Höhle, deren Welt den Gegner durch `to` ersetzt.
fn with_skins(to: &str) -> Vec<Stage> {
    let mut st = stages(&["cave"]);
    st[0].world = Some(Rc::new(World {
        vals: Some(Arc::new(WorldValues {
            skins: BTreeMap::from([(FOE.to_string(), to.to_string())]),
            ..Default::default()
        })),
        ..World::default()
    }));
    st
}

/// B-994 (WN2.5): Ein Weltwechsel bei gleichen Ebenen (andere Skin-Tabelle, andere Insel) lädt das Paket neu, damit die Skins der
/// neuen Welt liegen, und wartet so lange hinter dem Ladebildschirm; dieselbe Welt lädt nicht noch einmal.
#[test]
fn weltwechsel_mit_anderen_skins_laedt_neu() {
    let c = &mut Batch::new();
    let root = grafik("levels-skins");
    piece(&root, FOE);
    let lib = painted(root, need("forest"), c);
    let mut g = game_with(Some(Rc::clone(&lib)), Args::default());
    g.frame.seats = vec![Seat::default()];
    let art = |lib: &Rc<RefCell<Library>>| lib.borrow().packs.as_ref().unwrap().art();
    let mut seen = Vec::new();
    // Der Ersatz der ersten Welt ist gemalt, der Gegner lädt darum nicht; die zweite Welt zeigt ihn wieder selbst
    for (run, to, own) in [(1, "licht/schein", false), (2, "gegner/fehlt", true)] {
        (g.frame.campaign.run, g.frame.stages) = (run, with_skins(to));
        assert_eq!(stage_skins(&g.frame.stages)[FOE], to);
        g.sync_levels();
        assert!(g.loading() && g.held(0), "{to}: wartet");
        for _ in 0..100_000 {
            g.run_pending_load(c);
            g.sync_levels();
            if !g.loading() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert!(!g.loading() && !g.held(0), "{to}: geladen");
        assert_eq!(art(&lib).clip(FOE, "ruhe").is_some(), own, "{to}");
        seen.push(art(&lib).epoch("cave"));
    }
    assert_ne!(seen[0], seen[1], "andere Skins: neu geladen");
    for _ in 0..3 {
        g.frame.stages = with_skins("gegner/fehlt");
        g.sync_levels();
        g.run_pending_load(c);
        assert!(!g.loading() && !g.held(0));
    }
    assert_eq!(art(&lib).epoch("cave"), seen[1], "gleiche Welt: einmal");
}
