//! Port von `native/k3c-game/world/world.go` (Paketkopf): führt die Kamera (B-795) und zeichnet je Zelle die gemalte Welt
//! ([`painted`]), dazu Himmel des Taifuns und Schleier der Nacht. Rechnung (Kamera, Fackeln, Tönung) liegt in reinen
//! Funktionen ohne Zeichenfläche; die Drawer sind dünn.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::Canvas;

use crate::art::Library;
use crate::view::cell::{Camera, Cell};
use crate::view::frame::{Frame, Stage};
use crate::view::layer::{Drawer, Layer};
use crate::view::roles::{AssetSource, CameraRule};

pub mod camera;
pub mod event_veil;
pub mod fx;
pub mod light;
pub mod painted;
pub use painted::{painted_pieces, painted_ready, painted_river};
pub mod tint;
pub mod water_weather;

use camera::Cameras;
use light::{LightData, load_light};

#[cfg(test)]
mod testutil;

/// World hält den gemeinsamen Zustand der Drawer: Grafik, Fackelplätze, Kamera-Zustand je Spieler und die offenen Ebenen.
pub struct World {
    pub lib: Option<Rc<Library>>,
    pub light: LightData,
    pub cams: Cameras,
    /// Gemalte Welt (Entscheidung 015), je Ebene beim ersten gemalten Bild geöffnet.
    pub painted: painted::Levels,
}

/// Parts sind die Beiträge der Welt für game: die Drawer in Anmeldereihenfolge und genau eine Kamera-Regel. Papierblätter
/// braucht die Welt keine (`asset_source` ist `None`, das Feld fällt mit `still/`).
pub struct Parts {
    pub drawers: Vec<Box<dyn Drawer>>,
    pub camera_rule: Option<Box<dyn CameraRule>>,
    pub asset_source: Option<Box<dyn AssetSource>>,
}

/// New liefert die Drawer der Welt: fern (mit Himmel), mitte, nah, Boden, Fackeln und Vordergrund. Ohne lib (Grafik) bleibt
/// die Zelle leer.
pub fn new(lib: Option<Rc<Library>>) -> Parts {
    register_look();
    let w = Rc::new(RefCell::new(World::new(lib)));
    let part = |layer, part| -> Box<dyn Drawer> {
        Box::new(LayerDrawer {
            w: Rc::clone(&w),
            layer,
            part,
        })
    };
    Parts {
        drawers: vec![
            part(Layer::FAR, Part::Far),
            part(Layer::MID, Part::Mid),
            part(Layer::NEAR, Part::Near),
            part(Layer::GROUND, Part::Ground),
            part(Layer::ACTORS, Part::Torches),
            // Vor den Anzeigen, damit sich auch Effekte im gemalten Wasser spiegeln
            part(Layer::HUD, Part::Front),
        ],
        camera_rule: Some(Box::new(Far { w })),
        asset_source: None,
    }
}

/// Meldet `view` den Welt-Anteil des Look-Profils (RU55.1; Quelle `data/look.json`, Profil `K3C_LOOK`). Die Welt ist in
/// jedem Aufbau (Spiel, Wiedergabe, Standbild) das erste Modul, das den Look braucht; mehrfach aufrufen ist harmlos.
pub fn register_look() {
    crate::view::cell::set_world_share_source(|| k3c_data::look::current().world_share);
}

/// StageOf ist die Stufe mit Welt, die die Zelle zeigt (`None`: Platz ohne Stufe oder Stufe ohne Welt).
pub fn stage_of<'a>(f: &'a Frame, c: &Cell) -> Option<&'a Stage> {
    let seat = f.seat(c.player)?;
    let st = f.stage(seat.stage)?;
    st.world.as_ref()?;
    Some(st)
}

/// Part wählt, welchen Teil der Welt ein Drawer zeichnet.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Part {
    Far,
    Mid,
    Near,
    Ground,
    /// Fackeln der Gebäude: über den Gebäuden, unter den Figuren (LA1.5)
    Torches,
    /// Strahlen, Ufer, Wasser und Vordergrund vor allen Figuren und Effekten
    Front,
}

/// LayerDrawer zeichnet einen Teil der Welt auf seiner Ebene.
pub struct LayerDrawer {
    pub w: Rc<RefCell<World>>,
    pub layer: Layer,
    pub part: Part,
}

impl Drawer for LayerDrawer {
    fn layer(&self) -> Layer {
        self.layer
    }

    fn draw(&self, dst: &mut dyn Canvas, f: &Frame, c: &Cell) {
        self.w.borrow_mut().draw_painted(self.part, dst, f, c);
    }
}

/// Far trägt die Kamera-Regel der Welt.
pub struct Far {
    pub w: Rc<RefCell<World>>,
}

impl CameraRule for Far {
    /// Follow ist die Kamera-Regel (Totzone, Grenzen der Stufe, Sprung beim Stufenwechsel; camera.rs).
    fn follow(&mut self, f: &Frame, c: &Cell, prev: Camera) -> Camera {
        self.w.borrow_mut().cams.follow(f, c, prev)
    }
}

impl World {
    /// Baut die Welt aus den Daten (Fackelplätze); die Ebenen öffnen beim ersten Bild.
    pub fn new(lib: Option<Rc<Library>>) -> World {
        World {
            lib,
            light: load_light(),
            cams: Cameras::default(),
            painted: painted::Levels::default(),
        }
    }
}

#[cfg(test)]
#[path = "mod_tests.rs"]
mod mod_tests;
