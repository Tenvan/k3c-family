//! B-1322: Ein Boss ohne ladbares Sheet hält das Spiel nicht an, er erscheint als Platzhalter; genau ein Log.

use std::cell::RefCell;
use std::path::Path;
use std::process::Command;
use std::rc::Rc;

use k3c_data::{Source, biome, load_all};
use k3c_platform::NullCanvas;
use k3c_sim::state::{Enemy, World as SimWorld};

use crate::actors::figures::{Class, Key};
use crate::actors::{Actors, new};
use crate::art::{Config, Levels, Library};
use crate::view::cell::{Cell, new_camera, rect};
use crate::view::frame::{Frame, Stage};
use crate::view::roles::AssetSource;

const BOSS: &str = "crystalHeartWarden";
const SHEET: &str = "bosse/kristallherz-waechter";

/// Drawer mit einem Grafik-Ordner, den es nicht gibt: kein Sheet ist ladbar, die Rigs kommen aus dem Repo.
fn drawer_without_sheets() -> (Actors, NullCanvas) {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let mut lib = Library::new(Config {
        grafik_dir: root.join(".work/gibt-es-nicht"),
        rig_dir: root.join("public/rig"),
        ..Config::default()
    })
    .unwrap();
    let mut canvas = NullCanvas::default();
    lib.load_rigs(&mut canvas).unwrap();
    (new(Some(Rc::new(RefCell::new(lib)))), canvas)
}

/// Wald (ohne eigene Sheets) mit dem Kristallherz-Wächter als Endboss der Insel, der schon dasteht.
fn boss_world() -> SimWorld {
    let raw = Source::Embedded.read("biomes/forest.json").unwrap();
    let bosses = load_all(&Source::Embedded).unwrap().bosses;
    SimWorld {
        biome: biome::load("forest", &raw).unwrap(),
        lair_boss: bosses.end_bosses.iter().find(|b| b.id == BOSS).cloned(),
        enemies: vec![Enemy {
            id: 7,
            kind: BOSS.to_string(),
            boss: true,
            x: 10.0,
            ..Enemy::default()
        }],
        ..SimWorld::default()
    }
}

fn frame_of(w: &SimWorld, clock: f64) -> Frame {
    Frame {
        stages: vec![Stage {
            index: 0,
            level: "forest".to_string(),
            world: Some(Rc::new(w.clone())),
            ..Stage::default()
        }],
        clock,
        ..Frame::default()
    }
}

fn cell(player: i64) -> Cell {
    let r = rect(0, player * 540, 1920, (player + 1) * 540);
    Cell {
        index: player,
        player,
        rect: r,
        camera: new_camera(r, 10.0, 30.0),
    }
}

#[test]
fn boss_ohne_sheet_wird_platzhalter() {
    let (mut d, mut canvas) = drawer_without_sheets();
    let w = boss_world();
    assert!(w.lair_boss.is_some(), "{BOSS} in bosses.json");
    // Zwei Ladevorgänge (Stufenwechsel hin und zurück): das Boss-Sheet bleibt beide Male draußen.
    for _ in 0..2 {
        let assets = d.assets("forest", &w);
        assert!(!assets.iter().any(|a| a == SHEET), "{assets:?}");
        // Die übrige Grafik bleibt hart gefordert.
        assert!(assets.iter().any(|a| !a.starts_with("bosse/")), "{assets:?}");
    }
    // Das Laden hängt nicht mehr am Boss-Sheet (in diesem leeren Ordner fehlt auch die übrige Grafik).
    let lib = d.lib.clone().unwrap();
    let want = Levels::from([("forest".to_string(), d.assets("forest", &w))]);
    let missing = lib.borrow().begin_levels(&want).map(|_| ()).unwrap_err().to_string();
    assert!(!missing.contains(SHEET), "{missing}");

    for clock in [0.0, 0.1, 0.2] {
        d.listen(&frame_of(&w, clock));
    }
    let k = Key {
        stage: 0,
        class: Class::Enemy,
        id: 7,
    };
    // Beide Spieler-Ansichten zeichnen den Platzhalter, auch wiederholt.
    for (n, player) in [(1, 0), (2, 1), (3, 0)] {
        assert!(d.draw_figure(&mut canvas, &cell(player), k, 10.0));
        assert_eq!(canvas.rects, n, "Platzhalter je Bild und Zelle");
    }
}

/// Die Meldungen gehen direkt nach stderr: Der Test startet das Szenario oben als eigenen Prozess und zählt sie.
#[test]
fn boss_ohne_sheet_meldet_genau_einmal() {
    let module = module_path!().split_once("::").map_or("", |(_, m)| m);
    let out = Command::new(std::env::current_exe().unwrap())
        .args([
            &format!("{module}::boss_ohne_sheet_wird_platzhalter"),
            "--exact",
            "--nocapture",
        ])
        .output()
        .unwrap();
    let err = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{err}");
    let about_boss: Vec<&str> = err.lines().filter(|l| l.contains(SHEET)).collect();
    assert_eq!(about_boss.len(), 1, "{err}");
    assert!(about_boss[0].contains("Platzhalter"), "{err}");
}

/// B-1325/AC-01: Jedes Reittier aus `data/mounts.json` hat ein Rig, ein Monarch mit `camel` bekommt einen Akteur.
#[test]
fn kamel_hat_ein_rig_und_einen_akteur() {
    let (d, mut canvas) = drawer_without_sheets();
    let lib = d.lib.expect("Bibliothek");
    let mut lib = lib.borrow_mut();
    let actor = lib.new_actor(&mut canvas, "figuren/monarch", "reittiere/kamel", "");
    assert!(actor.is_ok(), "Kamel ohne Rig: {:?}", actor.err());
}
