//! RU39.1: Die Wiedergabe zeichnet mit den Zeichnern des Spiels (Welt, Bauten, Figuren, Effekte, HUD) und läuft die
//! eingecheckte Aufzeichnung ohne Panik durch.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use k3c_platform::{App, InputState, NullCanvas, STEP};
use k3c_sim::state::World;

use super::app::ReplayApp;
use super::run::run_headless_with;
use super::scene_art::SceneArt;
use super::trace::{load, read_lines};
use crate::art::{Config, asked, complete};

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

fn file() -> PathBuf {
    root().join("testdata/rust/trace/nacht-300.jsonl.gz")
}

/// Die gemalte Grafik des Repos (`K3C_GRAFIK_DIR` gilt vor); ohne sie `None` mit Hinweis, mit `K3C_PAINTED_REQUIRE` (CI) ein
/// Fehler.
pub(crate) fn grafik() -> Option<Config> {
    let cfg = crate::art::repo_config(&root());
    if complete::files(&cfg.grafik_dir).is_ok() {
        return Some(cfg);
    }
    const MISSING: &str = "gemalte Grafik fehlt (task gen:gemalt)";
    assert!(std::env::var_os("K3C_PAINTED_REQUIRE").is_none(), "{MISSING}");
    eprintln!("übersprungen: {MISSING}");
    None
}

/// Alle Zeichenbefehle bis jetzt.
fn all(c: &NullCanvas) -> u64 {
    c.sprites + c.rects + c.texts + c.meshes + c.shapes + c.painted
}

/// Zeichnet ein Bild Drawer für Drawer und zählt je Modul (Bilder, alle Zeichenbefehle).
fn count(app: &ReplayApp) -> BTreeMap<&'static str, (u64, u64)> {
    let mut c = NullCanvas::painting();
    let mut out = BTreeMap::new();
    let (f, cells) = app.frame();
    for cell in cells {
        for (name, d) in &app.scene().unwrap().drawers {
            let (s0, a0) = (c.sprites + c.painted, all(&c));
            d.draw(&mut c, f, cell);
            let e = out.entry(*name).or_insert((0, 0));
            e.0 += c.sprites + c.painted - s0;
            e.1 += all(&c) - a0;
        }
    }
    out
}

#[test]
fn zeichner_des_spiels_in_zwei_zellen() {
    let Some(cfg) = grafik() else { return };
    let mut app = ReplayApp::with_config(load(file()).unwrap(), Some(cfg));
    let mut c = NullCanvas::painting();
    app.draw(&mut c, 0.0);
    for _ in 0..200 {
        app.step(&InputState::default(), STEP);
    }
    app.draw(&mut c, 0.5);
    let (_, cells) = app.frame();
    assert_eq!(cells.len(), 2, "zwei Spieler, zwei Zellen");
    assert!(cells[0].rect.max.y <= cells[1].rect.min.y, "übereinander");
    let n = count(&app);
    eprintln!("je Modul (Bilder, Befehle): {n:?}");
    for m in ["world", "props", "actors", "hud"] {
        assert!(n.get(m).is_some_and(|v| v.0 > 0), "{m} zeichnet keine Bilder: {n:?}");
    }
    assert!(n.contains_key("fx"), "fx angemeldet");
}

#[test]
fn reihenfolge_der_ebenen_wie_go() {
    let mut app = ReplayApp::new(load(file()).unwrap());
    app.draw(&mut NullCanvas::default(), 0.0);
    let s = app.scene().unwrap();
    let layers: Vec<_> = s.drawers.iter().map(|(_, d)| d.layer()).collect();
    assert!(layers.is_sorted(), "{layers:?}");
    let names: Vec<_> = s.drawers.iter().map(|(n, _)| *n).collect();
    for m in ["world", "props", "actors", "fx", "hud"] {
        assert!(names.contains(&m), "{m} fehlt: {names:?}");
    }
}

#[test]
fn wiedergabe_ohne_panik_bis_zum_ende() {
    let lines = read_lines(file()).unwrap();
    let hl = run_headless_with(&lines, u64::MAX - 60, grafik()).unwrap();
    assert_eq!(hl.steps, 299);
    assert!(hl.report.app.playback().finished());
}

/// NW14 AC-02: Die Wiedergabe lädt und zeichnet Gemaltes, kein Blatt fehlt.
#[test]
fn wiedergabe_zeichnet_gemalt() {
    let Some(cfg) = grafik() else { return };
    asked::take();
    let mut app = ReplayApp::with_config(load(file()).unwrap(), Some(cfg));
    let mut c = NullCanvas::painting();
    app.draw(&mut c, 0.0);
    let loaded = c.textures;
    for _ in 0..60 {
        app.step(&InputState::default(), STEP);
        app.draw(&mut c, 0.5);
    }
    assert_eq!(app.scene().unwrap().notes, Vec::<String>::new());
    assert!(c.painted > 0, "nichts Gemaltes");
    assert!(
        c.textures < loaded + 5,
        "das erste Bild lädt alles: {loaded}, jetzt {}",
        c.textures
    );
    let mut old = asked::take();
    // Formen prüft `old_art_tests.rs`.
    // Die Aufzeichnung ist älter als die Verteilung der Gegner: Heute kommen Skelette nur in der Höhle vor
    old.retain(|what, _| !what.starts_with("Form ") && !what.starts_with("gegner/skelett "));
    assert!(old.is_empty(), "es fehlt: {old:#?}");
}

/// Fehlt die Grafik, nennt es eine Meldung, und die Wiedergabe läuft weiter.
#[test]
fn ohne_grafik_eine_meldung_und_kein_abbruch() {
    let cfg = Config {
        grafik_dir: root().join("gibt-es-nicht"),
        ..crate::art::repo_config(&root())
    };
    let mut app = ReplayApp::with_config(load(file()).unwrap(), Some(cfg));
    let mut c = NullCanvas::painting();
    for _ in 0..5 {
        app.draw(&mut c, 0.0);
        app.step(&InputState::default(), STEP);
    }
    let notes = &app.scene().unwrap().notes;
    assert!(notes.len() == 1 && notes[0].contains("task gen:gemalt"), "{notes:?}");
    assert!(all(&c) > 0);
}

/// Eine andere Ebene und ein neues Reittier laden nach; wer dieselben wieder braucht, lädt nichts, und mehr als zwei Ebenen
/// liegen nie.
#[test]
fn grafik_folgt_ebene_und_reittier() {
    let Some(cfg) = grafik() else { return };
    let mut w = load(file()).unwrap().rows.swap_remove(0).zustand;
    let mut c = NullCanvas::painting();
    let mut notes = Vec::new();
    let mut art = SceneArt::open(&cfg, "forest", &w, &mut c, &mut notes).unwrap();
    let mut go = |level: &str, w: &World, c: &mut NullCanvas| {
        assert_eq!(art.follow(level, w, c), None, "{level}");
        assert!(art.shared.borrow().painted_level(level).is_some(), "{level}");
        assert!(art.world.painted_level(level).is_some(), "{level}: die Welt liest mit");
        let lib = art.shared.borrow();
        let camel = lib.painted.as_ref().unwrap().has("figuren/monarch-kamel");
        (c.textures, c.textures - c.freed, camel)
    };
    let first = go("forest", &w, &mut c);
    assert_eq!(go("forest", &w, &mut c), first, "nichts Neues");
    let cave = go("cave", &w, &mut c);
    assert!(cave.0 > first.0, "die Höhle lädt");
    assert_eq!(go("forest", &w, &mut c), cave, "der Wald liegt noch");
    go("mine", &w, &mut c);
    go("cave", &w, &mut c);
    let live = go("forest", &w, &mut c).1;
    for level in ["mine", "cave", "forest"] {
        go(level, &w, &mut c);
    }
    assert_eq!(go("forest", &w, &mut c).1, live, "der Speicher wächst nicht");
    assert!(!first.2);
    w.players[0].mount = "camel".to_string();
    assert!(go("forest", &w, &mut c).2, "das Kamel lädt");
    assert!(notes.is_empty(), "{notes:?}");
}

/// Eine Fläche ohne gemalte Szenen meldet das, statt still leer zu bleiben.
#[test]
fn flaeche_ohne_szenen_ist_eine_meldung() {
    let Some(cfg) = grafik() else { return };
    let mut app = ReplayApp::with_config(load(file()).unwrap(), Some(cfg));
    app.draw(&mut NullCanvas::default(), 0.0);
    let notes = &app.scene().unwrap().notes;
    assert!(notes.len() == 1 && notes[0].contains("Zeichenfläche"), "{notes:?}");
}

/// Gelernte Zauber und der Begleiter laden auch in der Wiedergabe.
#[test]
fn grafik_folgt_zaubern_und_begleiter() {
    let Some(cfg) = grafik() else { return };
    let mut w = load(file()).unwrap().rows.swap_remove(0).zustand;
    w.players[0].skills.clear();
    let mut c = NullCanvas::painting();
    let mut art = SceneArt::open(&cfg, "forest", &w, &mut c, &mut Vec::new()).unwrap();
    let mut has = |w: &World, sheet: &str| {
        assert_eq!(art.follow("forest", w, &mut c), None);
        art.shared.borrow().painted.as_ref().unwrap().has(sheet)
    };
    assert!(!has(&w, "zauber/meteor") && !has(&w, "figuren/begleiter"));
    w.players[0].skills.push("meteor".to_string());
    assert!(has(&w, "zauber/meteor"), "der Meteor lädt");
    w.companions.list.push(k3c_sim::companion::Companion::default());
    assert!(has(&w, "figuren/begleiter"), "der Begleiter lädt");
}
