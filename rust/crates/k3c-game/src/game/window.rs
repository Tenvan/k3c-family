//! Port von `native/k3c-game/game/window.go`: Anzeige-Modus (B-826): Fenster mit Rahmen, rahmenloses Fenster in Größe
//! des Monitors oder Vollbild. Die Optionen und F bzw. der rechte Stick ändern `Settings::window` über die Session;
//! `apply_window` macht daraus im nächsten Schritt den Wunsch an die Plattform (`App::window`).

use super::Game;
use crate::view::input::{Action, DeviceKind, Input};
use crate::view::settings::{WINDOW_BORDERLESS, WINDOW_FRAMED, WINDOW_FULLSCREEN};
use k3c_platform::{WindowMode, log};

/// Startgröße ohne `--size` (wie `k3c_platform::Config::size`).
const START_SIZE: (i64, i64) = (1280, 720);

/// Der Modus nach F bzw. rechtem Stick: Vollbild wird Fenster, alles andere Vollbild (Go: `toggledWindow`).
pub fn toggled_window(cur: &str) -> &'static str {
    if cur == WINDOW_FULLSCREEN {
        WINDOW_FRAMED
    } else {
        WINDOW_FULLSCREEN
    }
}

/// Lage und Größe `(x, y, breite, höhe)` des Fensters auf einem Monitor `mw` × `mh`: rahmenlos füllt den Monitor, das
/// Fenster hat die Startgröße `w` × `h` (höchstens 90 % des Monitors, damit die Titelleiste sichtbar bleibt) und steht
/// mittig (Go: `windowRect`).
pub fn window_rect(mode: &str, mw: i64, mh: i64, w: i64, h: i64) -> (i64, i64, i64, i64) {
    if mode == WINDOW_BORDERLESS {
        return (0, 0, mw, mh);
    }
    let (ww, wh) = (w.min(mw * 9 / 10), h.min(mh * 9 / 10));
    ((mw - ww) / 2, (mh - wh) / 2, ww, wh)
}

impl Game {
    /// Schaltet bei `Action::Fullscreen` eines Geräts (Menü und Spiel) zwischen Vollbild und Fenster um
    /// (`Session::set_settings`). Nicht im Aufnahme-Modus und nicht vor dem ersten Frame (dessen Einstellungen sind
    /// noch leer, sonst gingen Lautstärken und Sprache verloren).
    pub(super) fn toggle_window(&mut self, input: &Input) {
        if !self.args.shots.is_empty() || self.frame.settings.language.is_empty() {
            return;
        }
        let held = self.stack.top().is_some_and(|s| s.holds_pads());
        let asked = input
            .devices
            .iter()
            .any(|d| d.actions.contains(&Action::Fullscreen) && !(held && d.device.kind == DeviceKind::Gamepad));
        if !asked {
            return;
        }
        let mut s = self.frame.settings.clone();
        s.window = toggled_window(&s.window).to_string();
        if let Err(e) = self.sim.set_settings(s) {
            log::warn("💥 Einstellungen nicht gespeichert", &[("err", &e)]);
        }
    }

    /// Wendet den Anzeige-Modus der Einstellungen an, sobald er sich ändert; nicht im Aufnahme-Modus und nicht vor dem
    /// ersten Frame. Fenster und rahmenlos warten, bis die Größe des Monitors bekannt ist.
    pub(super) fn apply_window(&mut self) {
        let s = &self.frame.settings;
        let recording = self.shots.is_some() || !self.args.shots.is_empty();
        if recording || s.language.is_empty() || s.window == self.window {
            return;
        }
        let Some(mode) = self.wanted_mode(&s.window) else {
            return;
        };
        match mode {
            WindowMode::Fullscreen => log::info("🚦 Anzeige", &[("modus", &s.window)]),
            WindowMode::Window { w, h, .. } => {
                let modus = if s.window.is_empty() { "fenster" } else { &s.window };
                log::info("🚦 Anzeige", &[("modus", &modus), ("breite", &w), ("hoehe", &h)]);
            }
        }
        self.window.clone_from(&s.window);
        self.window_mode = Some(mode);
    }

    /// Der Modus `mode` als Wunsch: Vollbild, sonst Größe und Lage nach `window_rect` mit der Startgröße aus `--size`;
    /// `None`, solange dafür der Monitor fehlt.
    fn wanted_mode(&self, mode: &str) -> Option<WindowMode> {
        if mode == WINDOW_FULLSCREEN {
            return Some(WindowMode::Fullscreen);
        }
        let (mw, mh) = self.monitor?;
        let (w, h) = if self.args.w > 0 && self.args.h > 0 {
            (self.args.w, self.args.h)
        } else {
            START_SIZE
        };
        let (x, y, w, h) = window_rect(mode, i64::from(mw), i64::from(mh), w, h);
        Some(WindowMode::Window {
            x: i32::try_from(x).ok()?,
            y: i32::try_from(y).ok()?,
            w: u32::try_from(w).ok()?,
            h: u32::try_from(h).ok()?,
            frame: mode != WINDOW_BORDERLESS,
        })
    }

    /// Wunsch für `App::window`: `None`, solange es beim Startfenster bleibt, und im Aufnahme-Modus.
    pub(super) fn window_wish(&self) -> Option<WindowMode> {
        self.window_mode.filter(|_| self.args.shots.is_empty())
    }
}
