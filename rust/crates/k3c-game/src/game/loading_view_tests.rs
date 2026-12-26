//! Gemalte Ladebilder (B-1383): welches gilt und dass das Bild wieder geht.

use std::cell::RefCell;
use std::path::Path;
use std::rc::Rc;

use k3c_platform::Frame as Batch;

use super::*;
use crate::art::packs::Packs;
use crate::art::packs_testutil::{Shelfmark, grafik, need, png};
use crate::art::{Config, DEFAULT_FONT_PATH, Library};
use crate::game::Args;
use crate::game::levels::levels_tests::{game_with, stages};
use crate::game::loading::beside::loading_beside_tests::wait;
use crate::view::cell::{Cell, rect};
use crate::view::frame::{RouteIsland, Seat};

/// Ein großes Bild mit drei Lagen (verkleinert, Fußpunkt in der Mitte).
fn view_piece(root: &Path, id: &str) {
    let dir = root.join("gemalt").join(id);
    std::fs::create_dir_all(&dir).unwrap();
    let rows: Vec<String> = ["hinten", "mitte", "vorn"]
        .iter()
        .map(|a| {
            png(&dir.join(format!("{a}.png")), 64, 36);
            format!(r#""{a}":{{"datei":"{a}.png","rahmen":[-32,-18,64,36],"frameW":64,"frameH":36}}"#)
        })
        .collect();
    let text = format!(r#"{{"animationen":{{{}}}}}"#, rows.join(","));
    std::fs::write(dir.join("manifest.json"), text).unwrap();
}

/// Ein Spiel auf der Insel der Welt `nil`, mit den gemalten Bildern `pictures`.
fn game(name: &str, pictures: &[&str], c: &mut Batch) -> (Game, Rc<RefCell<Library>>) {
    let root = grafik(name);
    pictures.iter().for_each(|p| view_piece(&root, p));
    let mut lib = Library::new(Config {
        grafik_dir: root.clone(),
        font_path: Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../..")
            .join(DEFAULT_FONT_PATH),
        ..Config::default()
    })
    .unwrap();
    lib.packs = Packs::open(&root, Box::new(Shelfmark::default()), need("forest"), c).unwrap();
    let lib = Rc::new(RefCell::new(lib));
    let mut g = game_with(Some(Rc::clone(&lib)), Args::default());
    g.frame.campaign.island = "insel".to_string();
    g.frame.route = vec![RouteIsland {
        id: "insel".to_string(),
        world: "nil".to_string(),
        ..RouteIsland::default()
    }];
    (g, lib)
}

fn held(lib: &Rc<RefCell<Library>>) -> Vec<String> {
    lib.borrow().stills_held().map(String::from).collect()
}

/// Zeichnet Bilder, bis alles Angefragte liegt, und zählt die Sprites des letzten.
fn frames(g: &mut Game, c: &mut Batch, draw: impl Fn(&mut Game, &mut Batch)) -> usize {
    let mut n = 0;
    let loads = |g: &Game| g.parts.art.as_ref().is_some_and(|a| a.borrow().stills_share() > 0);
    for i in 0..100_000 {
        if i >= 200 && !loads(g) {
            break;
        }
        c.begin();
        g.run_pending_load(c);
        draw(g, c);
        c.finish();
        n = c.instances().count();
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    n
}

#[test]
fn ladebild_ist_gemalt_und_wird_freigegeben() {
    let c = &mut Batch::new();
    let (mut g, lib) = game("ladebild", &["weltbilder/nil", "weltbilder/cave"], c);
    for (level, want) in [("forest", "weltbilder/nil"), ("cave", "weltbilder/cave")] {
        g.frame.stages = stages(&[level]);
        frames(&mut g, c, |g, c| g.draw_loading(c));
        assert_eq!(g.load.screen.view, want);
        assert_eq!(held(&lib), [want], "nur dieses eine Bild");
        assert!(lib.borrow().still_clip(want, "vorn").is_some(), "geladen");
    }
    frames(&mut g, c, |_, _| {});
    assert!(held(&lib).is_empty(), "nach dem Ladebildschirm freigegeben");
}

/// Ohne Weltbild stehen Balken, Zahl und Titel auf dunklem Grund.
#[test]
fn ladebild_ohne_weltbild_fragt_nichts_an() {
    let c = &mut Batch::new();
    let (mut g, lib) = game("ladebild-ohne", &[], c);
    g.frame.stages = stages(&["cave"]);
    let n = frames(&mut g, c, |g, c| g.draw_loading(c));
    assert!(held(&lib).is_empty() && n > 2, "Grund, Balken und Schrift: {n}");
    let ground = c.instances().next().unwrap();
    assert_eq!([ground.m[0], ground.m[3]], [1920.0, 1080.0]);
    assert!(
        ground.c[..3].iter().all(|v| *v < 0.1) && ground.c[3] == 1.0,
        "dunkel und deckend"
    );
}

#[test]
fn abstieg_zeigt_das_bild_der_ebene_ueber_der_wartenden_haelfte() {
    let c = &mut Batch::new();
    let (mut g, lib) = game("ladebild-halb", &["weltbilder/cave"], c);
    g.frame.stages = stages(&["cave"]);
    g.frame.seats = vec![Seat {
        player: 1,
        ..Seat::default()
    }];
    g.frame.cells = vec![Cell {
        player: 1,
        rect: rect(960, 0, 1920, 1080),
        ..Cell::default()
    }];
    let area = g.frame.cells[0].rect.to_rect();
    let area = Rect::new(area.x, area.y, area.w, area.h);
    let n = frames(&mut g, c, |g, c| g.draw_veil_view(c, 1, area, 1.0));
    assert_eq!(held(&lib), ["weltbilder/cave"]);
    assert_eq!(n, 3, "drei Lagen");
}

/// Solange eine Ebene noch kommt, gilt die Welt weiter als gemalt: Sonst blitzten Bildrate und dunkles Menü für die Ladezeit auf.
#[test]
fn ladende_ebene_laesst_die_welt_gemalt() {
    let c = &mut Batch::new();
    let (mut g, lib) = game("ladebild-grund", &["weltbilder/cave"], c);
    g.frame.stages = stages(&["cave"]);
    lib.borrow_mut().packs.as_mut().unwrap().want(&[need("cave")], &[]);
    k3c_data::look::with_profile("k2c", || {
        assert!(lib.borrow().painted_for("cave", c).is_none(), "liegt noch nicht");
        assert!(g.painted_stage(c));
        g.frame.stages = stages(&["gibt-es-nicht"]);
        assert!(!g.painted_stage(c), "ohne gemalte Ebene kein gemaltes Bild");
    });
}

/// Karte und Ladebild liegen nie zugleich: Solange die Karte da ist, bleibt die wartende Hälfte schwarz.
#[test]
fn seekarte_verdraengt_das_ladebild() {
    let c = &mut Batch::new();
    let (mut g, lib) = game("ladebild-karte", &["weltbilder/cave", "seekarte/meer"], c);
    g.frame.stages = stages(&["cave"]);
    g.frame.seats = vec![Seat::default()];
    let area = Rect::new(0.0, 0.0, 960.0, 540.0);
    assert_eq!(frames(&mut g, c, |g, c| g.draw_veil_view(c, 0, area, 1.0)), 3);
    lib.borrow_mut().chart_request(c);
    let n = frames(&mut g, c, |g, c| {
        lib.borrow_mut().chart_request(c);
        g.draw_veil_view(c, 0, area, 1.0);
    });
    assert_eq!(n, 0);
    assert!(held(&lib).is_empty() && lib.borrow().chart_held());
}

/// Stand das Ladebild ganz da, blendet es mit der Hälfte aus. Liegt es erst danach, bleibt es weg: Es blitzte sonst mitten im
/// Aufblenden auf.
#[test]
fn beim_aufblenden_erscheint_kein_neues_ladebild() {
    k3c_data::look::with_profile("k2c", || {
        for stood in [true, false] {
            let c = &mut Batch::new();
            let (mut g, lib) = game("ladebild-aufblenden", &["weltbilder/cave"], c);
            let art = lib.borrow().packs.as_ref().map(Packs::art);
            lib.borrow_mut().painted = art;
            // Der Wald samt Tier der Welt liegt, bevor der zweite Spieler absteigt
            g.frame.stages = stages(&["forest"]);
            wait(&mut g, c, "forest");
            g.frame.stages = stages(&["forest", "cave"]);
            g.frame.seats = [0, 1]
                .map(|n| Seat {
                    player: n,
                    monarch: n,
                    stage: n,
                    ..Seat::default()
                })
                .to_vec();
            g.frame.cells = [0, 1]
                .map(|n| Cell {
                    player: n,
                    index: n,
                    rect: rect(0, 540 * n, 1920, 540 * (n + 1)),
                    ..Cell::default()
                })
                .to_vec();
            g.sync_levels();
            assert_eq!([g.held(0), g.held(1)], [false, true]);
            let dark = frames(&mut g, c, |g, c| {
                if stood {
                    g.draw_veils(c, false);
                }
            });
            assert_eq!(dark, if stood { 4 } else { 0 }, "schwarze Hälfte und drei Lagen");
            wait(&mut g, c, "cave");
            g.sync_levels();
            assert!(!g.held(1), "die Höhle liegt");
            let n = frames(&mut g, c, |g, c| g.draw_veils(c, false));
            assert_eq!(n, if stood { 4 } else { 1 }, "stand schon ganz: {stood}");
        }
    });
}

/// Die Pakete erfahren die Welt der laufenden Insel.
#[test]
fn pakete_kennen_die_welt_der_insel() {
    let (mut g, _lib) = game("ladebild-reittier", &[], &mut Batch::new());
    g.sync_packs();
    assert_eq!(g.load.beside.world.as_deref(), Some("nil"));
    g.frame.route[0].world = "standard".to_string();
    g.sync_packs();
    assert_eq!(g.load.beside.world.as_deref(), Some("standard"));
}
