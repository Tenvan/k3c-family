//! Laden neben dem Spiel: nur die Hälfte des Wartenden ist schwarz, Vorladen vor dem Reisepunkt, frisches Spiel wartet.

use std::cell::RefCell;

use k3c_platform::Frame as Batch;
use k3c_sim::state::{Player, World};

use super::*;
use crate::art::packs_testutil::{grafik, need};
use crate::game::Args;
use crate::game::levels::levels_tests::{game_with, painted, stages};
use crate::game::testutil::LogDrawer;
use crate::view::cell::{Cell, rect};
use crate::view::frame::{Seat, Stage};
use crate::view::layer::Layer;

/// Ein Spiel mit Paketen, in denen nur `first` schon liegt.
fn game(name: &str, first: &str, c: &mut Batch) -> Game {
    game_from(grafik(name), first, c)
}

fn game_from(grafik_dir: std::path::PathBuf, first: &str, c: &mut Batch) -> Game {
    game_with(Some(painted(grafik_dir, need(first), c)), Args::default())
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
    let lib = g.parts.art.as_ref().unwrap().borrow();
    lib.packs.as_ref().unwrap().state(level)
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
/// Bild, keine Anzeige), die andere läuft ohne Ladebildschirm weiter. Danach geht seine Hälfte auf.
#[test]
fn nur_die_haelfte_des_wartenden_bleibt_schwarz() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("beside-blende", c, &[60.0, 60.0]);
        let log = Rc::new(RefCell::new(Vec::new()));
        g.parts.drawers = vec![
            Box::new(LogDrawer::new(Layer::ACTORS, "figuren", &log)),
            Box::new(LogDrawer::new(Layer::HUD, "anzeige", &log)),
        ];
        g.frame.stages = stages(&["cave", "forest"]);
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

        wait(&mut g, c, "forest");
        g.sync_levels();
        assert!(!g.held(0) && !g.held(1));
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
        g.frame.stages = stages(&["cave", "forest"]);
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
        g.frame.seats = seats(&[0]);
        g.frame.campaign.run = 1; // vergisst den Wald der Menükulisse
        g.frame.stages = stage(0.0);
        wait(&mut g, c, "cave");
        for (x, want) in [(69.0, Pack::Absent), (71.0, Pack::Loading)] {
            g.frame.stages = stage(x);
            (0..LOOK).for_each(|_| g.sync_levels());
            assert_eq!(state(&g, "forest"), want, "Spieler bei {x}");
        }
        wait(&mut g, c, "forest");
        assert_eq!(state(&g, "cave"), Pack::Ready);
        assert!(!g.loading() && !g.held(0), "der Spieler merkt nichts");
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

/// Ein Spiel, das in der Höhle läuft.
fn cave_game(name: &str, c: &mut Batch, at: &[f64]) -> Game {
    let mut g = cave_from(grafik(name), c, at);
    g.sync_levels();
    assert!(!g.loading() && !g.held(0), "die Höhle liegt schon");
    g
}

/// Ein Spiel in der Höhle mit fertigem Paket, vor seinem ersten Takt.
pub(in crate::game) fn cave_from(dir: std::path::PathBuf, c: &mut Batch, at: &[f64]) -> Game {
    let mut g = game_from(dir, "cave", c);
    g.frame.campaign.run = 1; // vergisst die Menükulisse
    g.load.beside.skip_stairs = true;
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

/// Läuft, bis das Paket der Ebene liegt.
pub(in crate::game) fn wait(g: &mut Game, c: &mut Batch, level: &str) {
    for _ in 0..100_000 {
        run(g, c, 1);
        if state(g, level) == Pack::Ready {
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

/// Ein frisches Spiel direkt aus dem Menü wartet hinter dem Ladebildschirm, bis seine Ebene ganz da ist; danach ist die Hälfte
/// hell und zeigt ihre Ebene, keinen Augenblick früher. Eine neue Insel im selben Spiel verhält sich gleich.
#[test]
fn frisches_spiel_wartet_hinter_dem_ladebildschirm() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = game("beside-frisch", "cave", c);
        run(&mut g, c, 3); // im Menü, ohne Stufen
        assert!(!g.loading());
        for (run, island, level) in [(1, "a", "mine"), (1, "b", "cave"), (2, "b", "forest")] {
            (g.frame.campaign.run, g.frame.campaign.island) = (run, island.to_string());
            g.frame.stages = stages(&[level]);
            g.frame.seats = seats(&[0]);
            g.sync_levels();
            assert!(g.loading() && g.held(0), "{level}: noch nicht da");
            fertige_ebene_wird_hell(&mut g, c, level);
        }
    });
}

/// Lädt weiter: Die Hälfte bleibt dunkel und die Anzeige stehen, solange das Paket fehlt; ab dem Takt danach ist sie hell.
fn fertige_ebene_wird_hell(g: &mut Game, c: &mut Batch, level: &str) {
    for _ in 0..100_000 {
        g.run_pending_load(c);
        let there = state(g, level) == Pack::Ready;
        g.sync_levels();
        assert_eq!((g.loading(), g.held(0)), (!there, !there), "{level}");
        if there {
            return;
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    panic!("{level} wird nie fertig");
}

#[path = "loading_apart_tests.rs"]
mod apart;

/// B-1561: Nach einer Treppe bleibt die Hälfte des Wechselnden mindestens 2 Sekunden beim Ladebild, die andere läuft.
#[test]
fn treppe_haelt_die_haelfte_zwei_sekunden() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut g = cave_game("beside-treppe", c, &[60.0, 60.0]);
        g.load.beside.skip_stairs = false;
        g.frame.stages = stages(&["cave", "cave"]);
        assert_eq!([g.held(0), g.held(1)], [false, false]);
        g.frame.seats = seats(&[0, 1]);
        g.sync_levels();
        assert_eq!([g.held(0), g.held(1)], [false, true]);
        // AC-03: ein Galopp hinab, im Raum der tieferen Ebene
        let rides = |g: &Game| -> Vec<(i64, String)> {
            let e = g.frame.events.iter();
            e.map(|e| (e.stage, e.type_().to_string())).collect()
        };
        assert_eq!(rides(&g), [(1, "stairsDown".to_string())]);
        assert_eq!(g.frame.events[0].data["player"], 1);
        g.frame.clock += STAIR_SECONDS - 0.1;
        g.sync_levels();
        assert!(g.held(1), "vor Ablauf");
        g.frame.clock += 0.2;
        g.sync_levels();
        assert!(!g.held(1), "danach geht sie auf");
        assert_eq!(rides(&g).len(), 1, "genau einmal je Treppe");
        g.frame.seats = seats(&[0, 0]);
        g.sync_levels();
        assert_eq!(rides(&g)[1..], [(1, "stairsUp".to_string())]);
        g.load.beside.skip_stairs = true;
        g.frame.seats = seats(&[0, 1]);
        g.sync_levels();
        assert_eq!(rides(&g).len(), 2, "ohne Treppe kein Galopp");
    });
}
