//! Tests von `window.rs` gegen eine Attrappe des Fensters: Reihenfolge der Schritte, zwei Bilder aus dem Vollbild,
//! keine Wiederholung; dazu die Umrechnung der Lage.

use std::cell::{Cell, RefCell};

use super::*;

/// Schreibt jeden Aufruf mit.
#[derive(Default)]
struct Fake {
    full: Cell<bool>,
    calls: RefCell<Vec<String>>,
}

impl Fake {
    fn note(&self, s: String) {
        self.calls.borrow_mut().push(s);
    }

    /// Ein Bild mit dem Wunsch `want`; liefert die Aufrufe dieses Bilds.
    fn frame(&self, want: Option<WindowMode>, last: &mut Option<WindowMode>) -> Vec<String> {
        sync(self, want, last);
        self.calls.take()
    }
}

impl Port for Fake {
    fn is_fullscreen(&self) -> bool {
        self.full.get()
    }

    fn set_fullscreen(&self, on: bool) {
        self.full.set(on);
        self.note(format!("vollbild {on}"));
    }

    fn restore(&self) {
        self.note("wiederherstellen".into());
    }

    fn set_frame(&self, on: bool) {
        self.note(format!("rahmen {on}"));
    }

    fn place(&self, at: (i32, i32), size: (u32, u32)) {
        self.note(format!("{size:?} an {at:?}"));
    }
}

const FRAMED: Option<WindowMode> = Some(WindowMode::Window {
    x: 320,
    y: 180,
    w: 1280,
    h: 720,
    frame: true,
});
const BORDERLESS: Option<WindowMode> = Some(WindowMode::Window {
    x: 0,
    y: 0,
    w: 1920,
    h: 1080,
    frame: false,
});
const FULL: Option<WindowMode> = Some(WindowMode::Fullscreen);

#[test]
fn window_setzt_rahmen_groesse_und_lage() {
    let (port, mut last) = (Fake::default(), None);
    assert!(port.frame(None, &mut last).is_empty(), "ohne Wunsch");
    let framed = ["wiederherstellen", "rahmen true", "(1280, 720) an (320, 180)"];
    assert_eq!(port.frame(FRAMED, &mut last), framed);
    assert!(port.frame(FRAMED, &mut last).is_empty(), "gleicher Wunsch");
    let borderless = ["wiederherstellen", "rahmen false", "(1920, 1080) an (0, 0)"];
    assert_eq!(port.frame(BORDERLESS, &mut last), borderless);
    assert!(port.frame(None, &mut last).is_empty(), "Wunsch weg: alles bleibt");
}

#[test]
fn window_nach_vollbild_ueber_zwei_bilder() {
    let (port, mut last) = (Fake::default(), None);
    assert_eq!(port.frame(FULL, &mut last), ["vollbild true"]);
    assert!(port.frame(FULL, &mut last).is_empty(), "gleicher Wunsch");
    assert_eq!(port.frame(FRAMED, &mut last), ["vollbild false"], "erst nur heraus");
    let framed = ["wiederherstellen", "rahmen true", "(1280, 720) an (320, 180)"];
    assert_eq!(port.frame(FRAMED, &mut last), framed);
    assert!(port.frame(FRAMED, &mut last).is_empty());
}

/// Zwischen den zwei Bildern entscheidet sich der Spieler um: Es bleibt nicht beim Fenster.
#[test]
fn window_zurueck_zum_vollbild_zwischen_den_bildern() {
    let (port, mut last) = (Fake::default(), None);
    port.frame(FULL, &mut last);
    port.frame(FRAMED, &mut last);
    assert_eq!(port.frame(FULL, &mut last), ["vollbild true"]);
}

/// Schaltet das System selbst um, holt die Schleife es nicht zurück.
#[test]
fn window_laesst_dem_system_den_vortritt() {
    let (port, mut last) = (Fake::default(), None);
    port.frame(FULL, &mut last);
    port.full.set(false);
    assert!(port.frame(FULL, &mut last).is_empty());
}

#[test]
fn window_lage_auf_dem_monitor() {
    assert_eq!(outer_at((0, 0), (320, 180), 1.0, (0, 0)), (320, 180));
    assert_eq!(
        outer_at((1920, 0), (320, 180), 1.0, (8, 31)),
        (2232, 149),
        "zweiter Monitor"
    );
    assert_eq!(
        outer_at((-2560, 200), (100, 50), 1.5, (0, 0)),
        (-2410, 275),
        "links, 150 %"
    );
    assert_eq!(
        outer_at((0, -1080), (0, 10), 1.0, (8, 31)),
        (-8, -1080),
        "Titelleiste bleibt sichtbar"
    );
}
