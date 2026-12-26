//! Zwischenbilder der Wiedergabe: `draw` schiebt Welt, Uhr und Kameras und stellt sie danach wieder her.

use std::path::Path;

use k3c_platform::{NullCanvas, STEP};

use super::*;
use crate::replay::trace::load;

/// Die Wiedergabe von `nacht-300` nach `takte` Takten, vor jedem Takt ein Bild wie im Fenster.
fn wiedergabe(takte: usize) -> ReplayApp {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let mut app = ReplayApp::new(load(root.join("testdata/rust/trace/nacht-300.jsonl.gz")).unwrap());
    let mut canvas = NullCanvas::default();
    for _ in 0..takte {
        app.draw(&mut canvas, 0.0);
        app.step(&InputState::default(), STEP);
    }
    app
}

/// Welt, Uhr, Kameras der Zellen und Kameras der Kopie im Frame.
fn stand(app: &ReplayApp) -> (World, f64, Vec<f64>, Vec<f64>) {
    let cams = |cells: &[Cell]| cells.iter().map(|c| c.camera.x).collect();
    let w = app.world().unwrap().clone();
    (w, app.frame.clock, cams(&app.cells), cams(&app.frame.cells))
}

/// B-1090/AC-01: Nach dem Zwischenbild gilt wieder genau der Stand des Takts, über mehrere Takte und für beide Spieler.
#[test]
fn draw_stellt_welt_uhr_und_kameras_wieder_her() {
    let mut app = wiedergabe(1);
    let mut canvas = NullCanvas::default();
    for takt in 0..60 {
        let vor = stand(&app);
        assert_eq!(vor.2.len(), 2, "zwei Zellen");
        app.draw(&mut canvas, 0.5);
        assert!(stand(&app) == vor, "Takt {takt}: Stand nach dem Bild anders");
        app.step(&InputState::default(), STEP);
    }
}

/// B-1090/AC-01: Das Zwischenbild verschiebt wirklich etwas (sonst bewiese der Test oben nichts).
#[test]
fn zwischenbild_schiebt_einheiten_und_uhr() {
    let mut app = wiedergabe(30);
    let vor = stand(&app);
    app.blend.apply(&mut app.frame, &mut app.cells, 0.5);
    let mitte = stand(&app);
    assert!(mitte.0 != vor.0, "keine Einheit verschoben");
    assert!(
        (vor.1 - mitte.1 - STEP / 2.0).abs() < 1e-9,
        "Uhr {} vor {}",
        mitte.1,
        vor.1
    );
    assert_eq!(mitte.0.time, vor.0.time, "die Zeit der Welt bleibt, wie im Spiel");
    app.blend.restore(&mut app.frame, &mut app.cells);
    app.frame.cells.clone_from(&app.cells);
    assert!(stand(&app) == vor, "restore stellt alles her");
}
