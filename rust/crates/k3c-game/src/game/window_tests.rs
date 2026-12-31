//! Tests von `window.rs`: `TestWindowRect` und `TestFullscreenToggles` aus `play_test.go`, dazu der Wunsch an die
//! Plattform.

use super::Game;
use super::play_testutil::{play_game, press};
use super::testutil::{keys1, pad};
use super::window::{toggled_window, window_rect};
use crate::view::input::{Action, Command, Input};
use crate::view::settings::{LANGUAGE_ENGLISH, Settings, WINDOW_BORDERLESS, WINDOW_FRAMED, WINDOW_FULLSCREEN};
use k3c_platform::{App, WindowMode};

/// `ActionFullscreen` schaltet zwischen Vollbild und Fenster (aus rahmenlos: Vollbild) und lässt den Rest stehen; nicht
/// im Aufnahme-Modus und nicht ohne Frame (leere Einstellungen). B-826 AC-03.
#[test]
fn fullscreen_toggles() {
    let (mut g, probe) = play_game(Vec::new());
    let input = Input {
        devices: vec![press(pad(2), Command::default(), &[Action::Fullscreen])],
    };
    g.toggle_window(&input);
    assert!(probe.set.borrow().is_empty(), "ohne Frame umgeschaltet");
    g.frame.settings = Settings {
        music: 0.5,
        effects: 1.0,
        language: LANGUAGE_ENGLISH.to_string(),
        ..Settings::default()
    };
    let down = Input {
        devices: vec![press(pad(2), Command::default(), &[Action::Down])],
    };
    g.toggle_window(&down);
    g.toggle_window(&input);
    let mut want = g.frame.settings.clone();
    want.window = WINDOW_FULLSCREEN.to_string();
    assert_eq!(*probe.set.borrow(), [want], "Vollbild an");
    for (from, to) in [
        (WINDOW_FULLSCREEN, WINDOW_FRAMED),
        (WINDOW_BORDERLESS, WINDOW_FULLSCREEN),
    ] {
        assert_eq!(toggled_window(from), to, "F aus {from:?}");
    }
    g.args.shots = "reports/x".to_string();
    g.toggle_window(&input);
    assert_eq!(probe.set.borrow().len(), 1, "im Aufnahme-Modus umgeschaltet");
}

/// B-1583: Auf der Controller-Info zeigt der Stick-Klick nur sich selbst; F11 an der Tastatur schaltet weiter um.
#[test]
fn controller_info_schaltet_kein_vollbild() {
    let (mut g, probe) = play_game(Vec::new());
    g.frame.settings.language = LANGUAGE_ENGLISH.to_string();
    g.stack.push(Box::new(crate::menu::padinfo::new_pad_info(
        &crate::menu::testutil::new_menus(),
    )));
    for (device, changes) in [(pad(1), 0), (keys1(), 1)] {
        let input = Input {
            devices: vec![press(device, Command::default(), &[Action::Fullscreen])],
        };
        g.toggle_window(&input);
        assert_eq!(probe.set.borrow().len(), changes, "{device:?}");
    }
}

/// Rahmenlos füllt den Monitor; das Fenster behält die Startgröße (höchstens 90 % Monitorgröße) und steht mittig.
#[test]
fn window_rect_cases() {
    let cases = [
        (WINDOW_BORDERLESS, 1280, 720, (0, 0, 1920, 1080)),
        (WINDOW_FRAMED, 1280, 720, (320, 180, 1280, 720)),
        (WINDOW_FRAMED, 2560, 1440, (96, 54, 1728, 972)),
    ];
    for (mode, w, h, want) in cases {
        assert_eq!(window_rect(mode, 1920, 1080, w, h), want, "{mode:?} {w}x{h}");
    }
}

/// Ein Spiel nach dem ersten Frame, gestartet mit `--size` 1600x900.
fn game_with_frame() -> Game {
    let (mut g, _) = play_game(Vec::new());
    (g.args.w, g.args.h) = (1600, 900);
    g.frame.settings.language = LANGUAGE_ENGLISH.to_string();
    g
}

/// Stellt die Einstellungen auf `mode` und liefert den Wunsch nach dem nächsten Takt.
fn switch(g: &mut Game, mode: &str) -> Option<WindowMode> {
    g.frame.settings.window = mode.to_string();
    g.apply_window();
    g.window_wish()
}

fn window(x: i32, y: i32, w: u32, h: u32, frame: bool) -> Option<WindowMode> {
    Some(WindowMode::Window { x, y, w, h, frame })
}

/// Der Wunsch folgt `Settings::window` in allen drei Modi; vor dem ersten Frame und im Startfenster gibt es keinen.
#[test]
fn window_wish_follows_settings() {
    let mut g = game_with_frame();
    g.monitor(1920, 1080);
    g.frame.settings.language.clear();
    assert_eq!(switch(&mut g, WINDOW_FULLSCREEN), None, "vor dem ersten Frame");
    g.frame.settings.language = LANGUAGE_ENGLISH.to_string();
    assert_eq!(switch(&mut g, WINDOW_FRAMED), None, "Start im Fenster");
    assert_eq!(switch(&mut g, WINDOW_FULLSCREEN), Some(WindowMode::Fullscreen));
    assert_eq!(switch(&mut g, WINDOW_FRAMED), window(160, 90, 1600, 900, true));
    assert_eq!(switch(&mut g, WINDOW_BORDERLESS), window(0, 0, 1920, 1080, false));
    assert_eq!(g.window, WINDOW_BORDERLESS);
}

/// Die Startgröße endet bei 90 % des Monitors; ohne `--size` gilt 1280x720.
#[test]
fn window_start_size_is_limited() {
    let mut g = game_with_frame();
    g.monitor(1600, 900);
    switch(&mut g, WINDOW_FULLSCREEN);
    assert_eq!(switch(&mut g, WINDOW_FRAMED), window(80, 45, 1440, 810, true));
    (g.args.w, g.args.h) = (0, 0);
    switch(&mut g, WINDOW_FULLSCREEN);
    assert_eq!(switch(&mut g, WINDOW_FRAMED), window(160, 90, 1280, 720, true));
}

/// Ohne bekannten Monitor bleibt der Modus offen und kommt nach dessen Meldung; Vollbild braucht ihn nicht.
#[test]
fn window_waits_for_monitor() {
    let mut g = game_with_frame();
    assert_eq!(switch(&mut g, WINDOW_BORDERLESS), None);
    assert_eq!(g.window, "", "Modus trotzdem gemerkt");
    let full = Some(WindowMode::Fullscreen);
    assert_eq!(switch(&mut g, WINDOW_FULLSCREEN), full);
    assert_eq!(switch(&mut g, WINDOW_FRAMED), full, "bleibt vorerst");
    g.monitor(1920, 1080);
    g.apply_window();
    assert_eq!(g.window_wish(), window(160, 90, 1600, 900, true));
}

/// Im Aufnahme-Modus gibt es keinen Wunsch und nichts wird gemerkt.
#[test]
fn window_wish_not_while_recording() {
    let mut g = game_with_frame();
    g.monitor(1920, 1080);
    g.args.shots = "reports/x".to_string();
    for mode in [WINDOW_BORDERLESS, WINDOW_FULLSCREEN] {
        assert_eq!(switch(&mut g, mode), None, "{mode}");
        assert_eq!(g.window, "");
    }
}
