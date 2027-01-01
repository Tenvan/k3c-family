//! Port von `Packages` (`native/k3c-game/game/parts.go`): ein Eintrag je Fachmodul.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::InputState;

use super::isletable::isle_rows;
use super::parts::Part;
use super::shared::{HudEnd, HudOverlay, HudVoyage, Shared};
use crate::actors::{self, draw::ActorsDrawer};
use crate::art::Library;
use crate::art::flashes::Flashes;
use crate::audio::Sound;
use crate::devtools::chronicle::{ChronicleHandle, new_chronicle};
use crate::menu::padinfo::InputPads;
use crate::view::board::Readings;
use crate::view::input::{Input, Source};
use crate::view::keys::KeyTable;
use crate::view::roles::REPORTS_DIR;
use crate::view::screen::Menus;
use crate::{companion, fx, hud, input, menu, props, world};

/// Grafik-Bibliotheken der Module. Go reicht eine `*art.Library` an alle; in Rust liest `world` sie nur (`Rc`), die
/// übrigen Module schreiben hinein (`Rc<RefCell>`). `Libs::default()` (ohne Grafik) gilt für Tests.
#[derive(Default)]
pub struct Libs {
    pub world: Option<Rc<Library>>,
    pub shared: Option<Rc<RefCell<Library>>>,
}

/// Liefert die Beiträge aller Fachmodule in der Reihenfolge von Go: world, props, actors, fx, devtools, hud, input,
/// menu, audio (devtools vor hud: das Cheat-Menü nimmt die Eingabe vor dem Skill-Menü). `keys` ist die Tastenbelegung
/// für das Menü (Go: `KeyRows`).
pub fn packages(libs: &Libs, keys: Option<KeyTable>) -> Vec<Part> {
    let lib = || libs.shared.clone();
    let (flashes, readings) = (Flashes::default(), Readings::default());
    let pads = InputPads::default();
    vec![
        world_part(libs),
        props_part(lib(), &readings),
        actors_part(lib(), &flashes),
        companion_part(lib()),
        fx_part(lib(), &flashes),
        devtools_part(lib()),
        hud_part(lib(), &readings),
        input_part(pads.clone()),
        menu_part(lib(), keys, pads),
        Part {
            listener: Some(Box::new(Sound::new())),
            ..Part::named("audio")
        },
    ]
}

/// Die Eingabe-Quelle samt Kopie der Pads für die Controller-Info.
struct Watched<S> {
    inner: S,
    pads: InputPads,
}

impl<S: Source> Source for Watched<S> {
    fn poll(&mut self, raw: &InputState) -> Input {
        self.pads.snapshot(raw);
        self.inner.poll(raw)
    }
}

/// Das Menü hinter zwei Rollen: `Menus` (Hauptmenü, Pause) und `MenuPages` (Untermenüs für `--menu`).
fn menu_part(lib: SharedLib, keys: Option<KeyTable>, pads: InputPads) -> Part {
    let mut set = menu::new_set(lib, keys);
    set.set_pad_source(Box::new(pads));
    Menus::set_isle(&mut set, Box::new(isle_rows));
    let m = Shared(Rc::new(RefCell::new(set)));
    Part {
        menus: Some(Box::new(m.share())),
        menu_pages: Some(Box::new(m)),
        ..Part::named("menu")
    }
}

/// Die Eingabe-Quelle hinter zwei Rollen: `Source` (Poll) und `KeyboardSource` (Belegung der Tastatur, `game` stellt
/// sie vor jedem Poll).
fn input_part(pads: InputPads) -> Part {
    let i = Shared(Rc::new(RefCell::new(input::new())));
    Part {
        source: Some(Box::new(Watched { inner: i.share(), pads })),
        keyboard: Some(Box::new(i)),
        ..Part::named("input")
    }
}

fn world_part(libs: &Libs) -> Part {
    let w = world::new(libs.world.clone());
    Part {
        drawers: w.drawers,
        camera: w.camera_rule,
        ..Part::named("world")
    }
}

type SharedLib = Option<Rc<RefCell<Library>>>;

fn props_part(lib: SharedLib, readings: &Readings) -> Part {
    let p = props::new_pending(lib).with_readings(readings.clone());
    let p = Shared(Rc::new(RefCell::new(p)));
    Part {
        // Das Vordere der Boss-Gebiete über den Figuren (NW8.4)
        drawers: vec![Box::new(p.share()), Box::new(props::front(&p.0))],
        drawer_listeners: vec![Box::new(p)],
        ..Part::named("props")
    }
}

fn actors_part(lib: SharedLib, flashes: &Flashes) -> Part {
    let a = Rc::new(RefCell::new(actors::new(lib)));
    a.borrow_mut().flashes = flashes.clone();
    let drawer = || ActorsDrawer { a: Rc::clone(&a) };
    Part {
        drawers: vec![Box::new(drawer())],
        drawer_listeners: vec![Box::new(drawer())],
        ..Part::named("actors")
    }
}

/// Die Begleiter der Spieler 3 und 4 (B-1333): nach den übrigen Figuren, also davor.
fn companion_part(lib: SharedLib) -> Part {
    let (drawers, ear) = companion::new(lib);
    Part {
        drawers,
        listener: Some(ear),
        ..Part::named("companion")
    }
}

fn fx_part(lib: SharedLib, flashes: &Flashes) -> Part {
    let x = Shared(Rc::new(RefCell::new(fx::new(lib, fx::default_aura_source()))));
    x.0.borrow_mut().flashes = flashes.clone();
    Part {
        // Das Letzte Gefecht brennt hinter dem König, alles andere davor
        drawers: vec![Box::new(fx::Behind::new(&x.0)), Box::new(x.share())],
        drawer_listeners: vec![Box::new(x)],
        ..Part::named("fx")
    }
}

/// Go: `devtools.New` mit `devtools.NewChronicle` (Cheat-Menü, Debug-Overlay, Hilfe; Chronik hört mit und schreibt den
/// Sitzungsbericht beim Programmende). Die Chronik ist zugleich Listener und Finisher.
fn devtools_part(lib: SharedLib) -> Part {
    let chronicle = {
        let guard = lib.as_ref().map(|l| l.borrow());
        new_chronicle(guard.as_deref(), REPORTS_DIR)
    };
    let c = ChronicleHandle(Rc::new(RefCell::new(chronicle)));
    let d = crate::devtools::new(lib);
    Part {
        drawers: d.drawers,
        listener: Some(Box::new(c.clone())),
        overlays: vec![d.overlay],
        finishers: vec![Box::new(c)],
        ..Part::named("devtools")
    }
}

fn hud_part(lib: SharedLib, readings: &Readings) -> Part {
    let readings = readings.clone();
    let h = Shared(Rc::new(RefCell::new(
        hud::new_pending(lib).with_boards(Box::new(props::board::SiteBoards { readings })),
    )));
    Part {
        drawers: vec![Box::new(h.share())],
        drawer_listeners: vec![Box::new(h.share())],
        overlays: vec![Box::new(HudOverlay(h.share()))],
        end_holders: vec![Box::new(HudEnd(h.share()))],
        voyage: Some(Box::new(HudVoyage(h))),
        ..Part::named("hud")
    }
}

#[cfg(test)]
#[path = "packages_tests.rs"]
mod packages_tests;
