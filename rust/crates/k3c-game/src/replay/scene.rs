//! Die Zeichner des Spiels in der Wiedergabe (RU39.1): Welt, Bauten, Figuren, Effekte und HUD in der Anmeldereihenfolge
//! von `native/k3c-game/game/parts.go` (world, props, actors, fx, hud; Werkzeuge, Menü und Ton fehlen), je Zelle nach
//! Ebene stabil sortiert wie `drawGame` in `game.go`. Gelesen, nicht portiert: die Spielschleife portiert RU26.
//!
//! Die Grafik ist nur die gemalte (`scene_art.rs`), geteilt wie im Spiel (`game::packages`). Fehlt sie, laufen die Zeichner
//! ohne Bilder weiter (Meldung, kein Abbruch), damit die Wiedergabe auch ohne `task gen:gemalt` läuft.
//!
//! Sim-Naht: Bauten und HUD bekommen `NeutralSimView` (neutrale Werte, kein Sim-Aufruf); die Effekte die Standard-Quelle
//! der Auren (`fx::default_aura_source`, leer bis RU18). Ton bleibt aus.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::Canvas;
use k3c_sim::state::World as SimWorld;

use super::neutral::NeutralSimView;
use super::scene_art::SceneArt;
use crate::actors::{self, draw::ActorsDrawer};
use crate::art::Config;
use crate::art::flashes::Flashes;
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::layer::{Drawer, Layer, Listener};
use crate::view::roles::CameraRule;
use crate::{fx, hud, props, world};

/// Teilt den Zustand eines Moduls zwischen Drawer und Listener (Go: dieselbe Instanz in beiden Rollen).
struct Shared<T>(Rc<RefCell<T>>);

impl<T: Drawer> Drawer for Shared<T> {
    fn layer(&self) -> Layer {
        self.0.borrow().layer()
    }
    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        self.0.borrow().draw(dst, f, c);
    }
}

impl<T: Listener> Listener for Shared<T> {
    fn listen(&mut self, f: &Frame) {
        self.0.borrow_mut().listen(f);
    }
}

/// Die Zeichner der Wiedergabe: Drawer nach Ebene sortiert, Listener in Anmeldereihenfolge, die Kamera-Regel der Welt.
pub struct Scene {
    /// Name des Moduls und Drawer, stabil nach Ebene sortiert
    pub drawers: Vec<(&'static str, Box<dyn Drawer>)>,
    pub listeners: Vec<Box<dyn Listener>>,
    pub camera_rule: Option<Box<dyn CameraRule>>,
    /// Meldungen beim Aufbau (fehlende Grafik)
    pub notes: Vec<String>,
    /// So viele davon sind gemeldet (`report`)
    told: usize,
    art: Option<SceneArt>,
}

impl Scene {
    /// Baut die Zeichner und lädt die gemalte Grafik für die Ebene `level` der Welt `w` auf `c`; `cfg` `None`: ohne Grafik.
    pub fn build(cfg: Option<&Config>, level: &str, w: &SimWorld, c: &mut dyn Canvas) -> Scene {
        let mut notes = Vec::new();
        let art = cfg.and_then(|cfg| SceneArt::open(cfg, level, w, c, &mut notes));
        let lib = || art.as_ref().map(|a| Rc::clone(&a.shared));
        let parts = world::new(art.as_ref().map(|a| Rc::clone(&a.world)));
        let flashes = Flashes::default();
        let p = Rc::new(RefCell::new(props::new(lib(), Box::new(NeutralSimView))));
        let a = Rc::new(RefCell::new(actors::new(lib())));
        a.borrow_mut().flashes = flashes.clone();
        let x = Rc::new(RefCell::new(fx::new(lib(), fx::default_aura_source())));
        x.borrow_mut().flashes = flashes;
        let h = Rc::new(RefCell::new(hud::new(lib(), Box::new(NeutralSimView))));
        let mut drawers: Vec<(&'static str, Box<dyn Drawer>)> =
            parts.drawers.into_iter().map(|d| ("world", d)).collect();
        drawers.push(("props", Box::new(Shared(Rc::clone(&p)))));
        drawers.push(("props", Box::new(props::front(&p))));
        drawers.push(("actors", Box::new(ActorsDrawer { a: Rc::clone(&a) })));
        drawers.push(("fx", Box::new(fx::Behind::new(&x))));
        drawers.push(("fx", Box::new(Shared(Rc::clone(&x)))));
        drawers.push(("hud", Box::new(Shared(Rc::clone(&h)))));
        drawers.sort_by_key(|(_, d)| d.layer());
        drawers.retain(|(_, d)| d.layer().per_cell());
        let mut scene = Scene {
            drawers,
            listeners: vec![
                Box::new(Shared(p)),
                Box::new(ActorsDrawer { a }),
                Box::new(Shared(x)),
                Box::new(Shared(h)),
            ],
            camera_rule: parts.camera_rule,
            notes,
            told: 0,
            art,
        };
        scene.follow(level, w, c);
        scene
    }

    /// Vor jedem Bild: lädt nach, was die Ebene `level` und die Reiter von `w` neu brauchen.
    pub fn follow(&mut self, level: &str, w: &SimWorld, c: &mut dyn Canvas) {
        let note = self.art.as_mut().and_then(|a| a.follow(level, w, c));
        self.notes.extend(note.filter(|n| !self.notes.contains(n)));
    }

    /// Schreibt neue Meldungen auf stderr; `who` ist der Unterbefehl.
    pub fn report(&mut self, who: &str) {
        for n in &self.notes[self.told..] {
            eprintln!("⚠ {who}: {n}");
        }
        self.told = self.notes.len();
    }

    /// Vergisst Figuren, Effekte und Anzeigen des vorigen Laufs, wie im Spiel das Menü zwischen zwei Spielen.
    pub fn clear(&mut self) {
        self.listen(&Frame::default());
    }

    /// Gibt den Frame einmal je Takt an alle Listener.
    pub fn listen(&mut self, f: &Frame) {
        for l in &mut self.listeners {
            l.listen(f);
        }
    }

    /// Zeichnet je Zelle (beschnitten auf die Zelle, wie `SubImage` in Go) alle Drawer nach Ebene, hebt den Ausschnitt am
    /// Ende auf; liefert die Zahl der Drawer-Aufrufe.
    pub fn draw(&self, c: &mut dyn Canvas, f: &Frame, cells: &[Cell]) -> u32 {
        let mut n = 0;
        for cell in cells {
            c.clip(Some(cell.rect.to_rect()));
            for (_, d) in &self.drawers {
                d.draw(c, f, cell);
                n += 1;
            }
        }
        c.clip(None);
        n
    }
}
