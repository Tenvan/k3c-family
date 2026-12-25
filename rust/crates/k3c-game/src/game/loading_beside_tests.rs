//! Laden neben dem Spiel: nur die Hälfte des Wartenden ist schwarz, Vorladen vor dem Reisepunkt, frisches Spiel wartet.

use std::cell::RefCell;

use k3c_platform::Frame as Batch;
use k3c_sim::state::Player;

use super::*;
use crate::art::packs::Packs;
use crate::art::packs_testutil::{Shelfmark, grafik, need};
use crate::art::{Config, Library};
use crate::game::levels::Loader;
use crate::game::levels::levels_tests::{AssetsOf, game_with, stages};
use crate::game::testutil::LogDrawer;
use crate::game::{Args, LibLoader};
use crate::view::cell::{Cell, rect};
use crate::view::frame::Seat;
use crate::view::layer::Layer;

/// Eine Ebene ohne gemalten Look, egal was `data/look.json` einschaltet.
const PAPER: &str = "papier";

/// Ein Spiel mit Paketen, in denen nur `first` schon liegt.
fn game(name: &str, first: &str, c: &mut Batch) -> Game {
    game_from(grafik(name), first, c)
}

fn game_from(grafik_dir: std::path::PathBuf, first: &str, c: &mut Batch) -> Game {
    let mut lib = Library::new(Config {
        grafik_dir,
        font_path: "gibt-es-nicht.ttf".into(),
        ..Config::default()
    })
    .unwrap();
    let packs = Packs::open(&lib.config().grafik_dir, Box::new(Shelfmark::default()), need(first), c).unwrap();
    lib.painted = packs.as_ref().map(Packs::art);
    lib.packs = packs;
    let loader: Box<dyn Loader> = Box::new(LibLoader::new(Rc::new(RefCell::new(lib)), Default::default()));
    let mut g = game_with(loader, vec![Box::new(AssetsOf::of(&[]))], Args::default());
    g.film = None;
    g
}

fn seats(on: &[i64]) -> Vec<Seat> {
    let seat = |(i, stage): (usize, &i64)| Seat {
        player: i as i64,
        monarch: i as i64,
        stage: *stage,
        ..Seat::default()
    };
    on.iter().enumerate().map(seat).collect()
}

fn state(g: &Game, level: &str) -> Pack {
    let lib = g.parts.art.as_ref().and_then(|a| a.library()).unwrap();
    let lib = lib.borrow();
    lib.packs.as_ref().unwrap().state(level)
}

/// Lädt weiter, bis der Wald samt Papier liegt.
fn finish(g: &mut Game, c: &mut Batch) {
    for _ in 0..100_000 {
        g.sync_levels();
        g.run_pending_load(c);
        if state(g, "forest") == Pack::Ready && g.load.levels.iter().any(|l| l == "forest") {
            return g.sync_levels();
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    panic!("Wald wird nie fertig");
}

fn paint(g: &mut Game, c: &mut Batch, menu: bool) -> Vec<(Rect, f32)> {
    c.begin();
    g.draw_veils(c, menu);
    c.finish();
    c.instances()
        .map(|i| (Rect::new(i.t[0], i.t[1], i.m[0], i.m[3]), i.c[3]))
        .collect()
}

/// AC-11: Zwei Spieler, einer kommt vor seinem Paket an: Nur seine Hälfte ist schwarz und dort zeichnet niemand (kein
/// Papierbild, keine Anzeige), die andere läuft ohne Ladebildschirm weiter. Danach geht seine Hälfte auf.
#[test]
fn nur_die_haelfte_des_wartenden_bleibt_schwarz() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = game("beside-blende", "cave", c);
        let log = Rc::new(RefCell::new(Vec::new()));
        g.parts.drawers = vec![
            Box::new(LogDrawer::new(Layer::ACTORS, "figuren", &log)),
            Box::new(LogDrawer::new(Layer::HUD, "anzeige", &log)),
        ];
        g.load.levels = vec![PAPER.to_string()];
        g.frame.stages = stages(&[PAPER, "forest"]);
        g.frame.seats = seats(&[0, 1]);
        g.sync_levels();
        assert!(!g.loading(), "kein Ladebildschirm");
        assert_eq!([g.held(0), g.held(1)], [false, true]);
        g.frame.cells = (0..2)
            .map(|p| Cell {
                player: p,
                index: p,
                rect: rect(0, 540 * p, 1920, 540 * (p + 1)),
                ..Cell::default()
            })
            .collect();
        g.draw_layers(c, None);
        let log = log.borrow();
        assert_eq!(*log, ["figuren0", "anzeige0"], "nur die Hälfte 0");
        let half = Rect::new(0.0, 540.0, 1920.0, 540.0);
        assert_eq!(paint(&mut g, c, false), [(half, 1.0)]);

        finish(&mut g, c);
        assert!(!g.held(1) && g.load.levels.iter().any(|l| l == PAPER));
        g.frame.clock += 0.3;
        g.sync_levels();
        let k = paint(&mut g, c, false)[0].1;
        assert!((k - 0.5).abs() < 0.01, "geht auf: {k}");
        g.frame.clock += 0.4;
        g.sync_levels();
        assert!(paint(&mut g, c, false).is_empty());
    });
}

/// Die Blende liegt über Goldschrift und Anzeige, ein offenes Menü darüber.
#[test]
fn blende_unter_dem_menue() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = game("beside-menue", "cave", c);
        g.load.levels = vec![PAPER.to_string()];
        g.frame.stages = stages(&[PAPER, "forest"]);
        g.frame.seats = seats(&[1]);
        g.sync_levels();
        g.frame.cells = vec![Cell {
            rect: rect(0, 0, 1920, 1080),
            ..Cell::default()
        }];
        let over = |g: &mut Game, c: &mut Batch, menu: bool| {
            c.begin();
            c.layer(Z_VEIL - 1);
            c.rect(Rect::new(0.0, 0.0, 9.0, 9.0), [1.0; 4]);
            c.layer(crate::view::screen::Z_ASK - 1);
            g.draw_veils(c, menu);
            c.finish();
            c.instances().last().map(|i| i.m[0])
        };
        assert_eq!(over(&mut g, c, false), Some(1920.0), "ohne Menü ganz oben");
        assert_eq!(over(&mut g, c, true), Some(9.0), "das Menü liegt darüber");
    });
}

/// Vorladen beginnt ab 30 Units vor dem Reisepunkt, nicht früher.
#[test]
fn vorladen_vor_dem_reisepunkt() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = game("beside-vorladen", "mine", c);
        let cave = game_data()
            .unwrap()
            .biomes
            .iter()
            .find(|b| b.id == "cave")
            .cloned()
            .unwrap();
        let stage = |x: f64| {
            let mut w = World {
                biome: cave.clone(),
                players: vec![Player { x, ..Player::default() }],
                ..World::default()
            };
            w.sites.push(k3c_sim::state::Site {
                kind: "stairsUp".into(),
                state: "built".into(),
                x: 100.0,
                ..Default::default()
            });
            let mut st = stages(&["cave"]);
            st[0].world = Some(Rc::new(w));
            st
        };
        g.load.levels = vec!["cave".to_string()];
        g.frame.seats = seats(&[0]);
        g.frame.campaign.run = 1; // vergisst den Wald der Menükulisse
        for (x, want) in [(69.0, Pack::Absent), (71.0, Pack::Loading)] {
            g.frame.stages = stage(x);
            (0..LOOK).for_each(|_| g.sync_levels());
            assert_eq!(state(&g, "forest"), want, "Spieler bei {x}");
        }
        finish(&mut g, c);
        assert_eq!(g.load.levels, ["cave", "forest"]);
        assert!(!g.loading());
    });
}

/// Höhle mit beiden Treppen wie am Burgplatz: zur Mine bei 108, zum Wald bei 116; die Spieler stehen bei `at`.
fn stairs(at: &[f64]) -> Vec<Stage> {
    let data = game_data().unwrap();
    let mut w = World {
        biome: data.biomes.iter().find(|b| b.id == "cave").cloned().unwrap(),
        ..World::default()
    };
    w.players.extend(at.iter().enumerate().map(|(i, x)| Player {
        index: i as i64,
        x: *x,
        ..Player::default()
    }));
    for (kind, x) in [("stairsDown", 108.0), ("stairsUp", 116.0)] {
        w.sites.push(k3c_sim::state::Site {
            kind: kind.into(),
            state: "built".into(),
            x,
            ..Default::default()
        });
    }
    let mut st = stages(&["cave"]);
    st[0].world = Some(Rc::new(w));
    st
}

/// Ein Spiel in der Höhle mit fertigem Paket.
fn cave_game(name: &str, c: &mut Batch, at: &[f64]) -> Game {
    cave_from(grafik(name), c, at)
}

pub(in crate::game) fn cave_from(dir: std::path::PathBuf, c: &mut Batch, at: &[f64]) -> Game {
    let mut g = game_from(dir, "cave", c);
    (g.load.levels, g.load.menu_art) = (vec!["cave".to_string()], false);
    g.frame.campaign.run = 1; // vergisst die Menükulisse
    g.frame.seats = seats(&vec![0; at.len()]);
    g.frame.stages = stairs(at);
    g
}

/// Läuft `n` Takte und lädt dabei.
pub(in crate::game) fn run(g: &mut Game, c: &mut Batch, n: u32) {
    for _ in 0..n {
        g.sync_levels();
        g.run_pending_load(c);
    }
}

/// Läuft, bis das Paket der Ebene und ihr Papier liegen.
fn wait(g: &mut Game, c: &mut Batch, level: &str) {
    for _ in 0..100_000 {
        run(g, c, 1);
        if state(g, level) == Pack::Ready && g.load.beside.paper.is_none() {
            return;
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    panic!("{level} wird nie fertig");
}

/// Wer an der Nachbartreppe nur vorbeireitet, behält das fertige Paket; wer dort stehen bleibt, bekommt deren Ebene.
#[test]
fn vorbeireiten_laedt_nicht_um() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("beside-vorbei", c, &[108.0]);
        wait(&mut g, c, "mine");
        let there = (0..=72).map(|i| 108.0 + f64::from(i) / 6.0); // 5 Units je Sekunde
        let ride: Vec<f64> = there.clone().chain(there.rev()).collect();
        for x in ride {
            g.frame.stages = stairs(&[x]);
            run(&mut g, c, 1);
            assert_eq!(
                (state(&g, "mine"), state(&g, "forest")),
                (Pack::Ready, Pack::Absent),
                "bei {x}"
            );
        }
        g.frame.stages = stairs(&[115.5]);
        run(&mut g, c, 2 * LOOK);
        assert_eq!(state(&g, "mine"), Pack::Absent, "für drei Ebenen ist kein Platz");
        wait(&mut g, c, "forest");
    });
}

/// Zwei Spieler an zwei Treppen: Die erste behält ihr Vorladen, auch wenn der andere näher an seine rückt.
#[test]
fn zwei_treppen_nehmen_sich_nichts_weg() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("beside-zwei", c, &[108.6, 116.5]);
        run(&mut g, c, 2 * LOOK);
        assert_eq!(state(&g, "mine"), Pack::Absent);
        for i in 0..6 {
            let near = if i % 2 == 0 { 108.3 } else { 108.7 };
            g.frame.stages = stairs(&[near, 116.5]);
            run(&mut g, c, LOOK);
            let got = (state(&g, "mine"), state(&g, "forest") == Pack::Absent);
            assert_eq!(got, (Pack::Absent, false), "Blick {i}");
        }
        g.frame.stages = stairs(&[108.3, 124.0]);
        run(&mut g, c, 2 * LOOK);
        assert_ne!(state(&g, "mine"), Pack::Absent, "die andere Treppe ist frei");
    });
}

/// Kaputtes Papier einer nur vorgeladenen Ebene stört das Spiel nicht und lädt nicht je Takt neu; erst wer sie betritt, sieht
/// den Fehler.
#[test]
fn kaputtes_papier_nebenan_beendet_nichts() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("beside-papier", c, &[108.0]);
        g.parts.assets = vec![Box::new(AssetsOf::of(&[("mine", &["natur/gibt-es-nicht"])]))];
        wait(&mut g, c, "mine");
        run(&mut g, c, 3);
        assert_eq!(g.fault(), None);
        assert!(g.load.beside.paper.is_none() && g.load.levels == ["cave"]);
        g.frame.stages = stages(&["mine"]);
        for _ in 0..100_000 {
            run(&mut g, c, 1);
            if g.fault().is_some() {
                return;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        panic!("der Fehler der betretenen Ebene bleibt stumm");
    });
}

/// Ins Menü oder hinter den Ladebildschirm: Ein halbes Papier neben dem Spiel ist damit hinfällig.
#[test]
fn menue_bricht_das_papier_ab() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("beside-abbruch", c, &[108.0]);
        (0..LOOK).for_each(|_| g.sync_levels());
        assert!(g.load.beside.paper.is_some(), "Papier der Mine unterwegs");
        g.frame.stages.clear();
        g.sync_levels();
        assert!(g.load.beside.paper.is_none());
        assert_eq!(g.load.dropped.len(), 1, "`draw` gibt es frei");
        for _ in 0..50 {
            run(&mut g, c, 1);
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert!(
            g.load.menu_art && g.load.levels.is_empty(),
            "das Menü bleibt eingestellt"
        );
    });
}

/// Der Bau der tiefsten Stufe lädt schon beim Vorladen den Endboss, den die Insel wirklich hat.
#[test]
fn vorladen_kennt_den_endboss_der_insel() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        for (boss, stages, want) in [
            ("forestChieftain", 3, Lair::Boss("forestChieftain".into())),
            ("", 3, Lair::Usual),
            ("forestChieftain", 5, Lair::Usual),
            ("forestChieftain", 2, Lair::None),
        ] {
            let mut g = cave_game("beside-endboss", c, &[107.0]);
            g.frame.campaign.island = "insel".into();
            g.frame.route = vec![crate::view::frame::RouteIsland {
                id: "insel".into(),
                stages,
                end_boss: boss.into(),
                ..Default::default()
            }];
            (0..LOOK).for_each(|_| g.sync_levels());
            let mine = g.load.beside.near.iter().find(|n| n.level == "mine");
            assert_eq!(mine.map(|n| &n.lair), Some(&want), "{boss:?} bei {stages} Stufen");
        }
    });
}

/// Ein frisches Spiel wartet hinter dem Ladebildschirm, bis seine Ebene ganz da ist.
#[test]
fn frisches_spiel_wartet_hinter_dem_ladebildschirm() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = game("beside-frisch", "cave", c);
        g.frame.stages = stages(&["forest"]);
        g.frame.seats = seats(&[0]);
        g.sync_levels();
        g.load.shown = true;
        g.sync_levels();
        g.run_screen_load(c);
        g.sync_levels();
        assert!(
            g.loading() && g.load.levels == ["forest"],
            "Papier da, gemaltes Paket noch nicht"
        );
        g.draw_loading(c);
        assert!((0.1..0.9).contains(&g.load.progress), "der Balken springt nicht zurück");
        finish(&mut g, c);
        assert!(!g.loading() && !g.held(0));
    });
}

#[path = "loading_apart_tests.rs"]
mod apart;
