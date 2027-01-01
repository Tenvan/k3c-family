//! Die gemalte Welt gegen den Sammler der Plattform: Reihenfolge der Züge, und ohne Bilder bleibt die Zelle leer.

use std::rc::Rc;

use k3c_platform::{Art, Frame as Batch, Kind, NullCanvas};

use super::*;
use crate::art::{Library, default_config};
use crate::view::cell::{new_camera, rect};
use crate::view::frame::{Seat, Stage};
use crate::world::testutil::cycle;

/// Bibliothek auf die Grafik des Repos, unabhängig vom Arbeitsordner.
pub(super) fn library() -> Library {
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let mut c = default_config();
    c.grafik_dir = root.join("public/grafik");
    c.font_path = root.join(&c.font_path);
    c.title_path = root.join(&c.title_path);
    c.strict_font = false;
    Library::new(c).expect("Bibliothek")
}

const PARTS: [Part; 6] = [
    Part::Far,
    Part::Mid,
    Part::Near,
    Part::Ground,
    Part::Torches,
    Part::Front,
];

fn frame() -> (Frame, Cell) {
    let mut wd = SimWorld {
        width_units: 100.0,
        cycle: cycle("day", 0.5),
        ..SimWorld::default()
    };
    wd.biome.id = "forest".into();
    let f = Frame {
        clock: 1.0,
        stages: vec![Stage {
            level: "forest".into(),
            world: Some(Rc::new(wd)),
            ..Stage::default()
        }],
        seats: vec![Seat::default()],
        ..Frame::default()
    };
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 50.0, 45.3),
        ..Cell::default()
    };
    (f, c)
}

/// Ohne Bilder und auf einer Fläche ohne Szene bleibt die Zelle leer, und der Merker hört es.
#[test]
fn ohne_gemalte_grafik_bleibt_die_zelle_leer() {
    use crate::art::asked;
    let (f, c) = frame();
    let mut w = World::new(Some(Rc::new(library())));
    k3c_data::look::with_profile("k2c", || {
        for part in PARTS {
            asked::take();
            let (mut batch, mut null) = (Batch::new(), NullCanvas::default());
            batch.begin();
            w.draw_painted(part, &mut batch, &f, &c);
            batch.finish();
            assert!(batch.runs().is_empty(), "{part:?}: keine Stücke geladen");
            w.draw_painted(part, &mut null, &f, &c);
            assert_eq!((null.rects, null.sprites), (0, 0), "{part:?}: Zeichenfläche ohne Szene");
            assert!(asked::take().contains_key("forest › Ebene fehlt"), "{part:?}");
        }
    });
}

/// Künstliche Stücke: ein weißes Bild unter jedem Namen, den die Ebene verlangt (der Fehler nennt den nächsten).
pub(super) fn stand_ins(level: &str, batch: &mut Batch) -> Painted {
    stand_ins_in(level, "", batch)
}

/// Wie [`stand_ins`] für die Tabelle der Ebene in der Welt `world`.
pub(super) fn stand_ins_in(level: &str, world: &str, batch: &mut Batch) -> Painted {
    let clip = crate::art::Clip {
        tex: batch.texture(&[255; 16], 2, 2),
        glow: None,
        frames: 1,
        fps: 0.0,
        w: 400.0,
        h: 300.0,
        columns: 1,
        foot: (200.0, 300.0),
        density: 45.3,
        stride: 0.0,
    };
    let mut art = Painted::of([]);
    while let Err(e) = painted_ready(level, world, &art) {
        let id = e
            .strip_suffix(" fehlt")
            .unwrap_or_else(|| panic!("kein fehlendes Stück: {e}"));
        art.add_still(id, clip);
    }
    art
}

/// Bibliothek mit künstlichen Stücken, dazu der Sammler, in dem sie liegen.
fn painted_library() -> (Library, Batch) {
    let mut batch = Batch::new();
    batch.begin();
    let mut lib = library();
    lib.painted = Some(Rc::new(stand_ins("forest", &mut batch)));
    (lib, batch)
}

#[test]
fn fehlendes_stueck_nennt_seinen_namen() {
    let e = painted_ready("forest", "", &Painted::of([])).expect_err("nichts gemalt");
    assert!(e.starts_with("landschaft/"), "{e}");
    assert_eq!(
        painted_ready("forest", "", &stand_ins("forest", &mut Batch::new())),
        Ok(())
    );
}

#[test]
fn zuege_in_der_reihenfolge_des_vorbilds() {
    let (lib, mut batch) = painted_library();
    let (f, c) = frame();
    let mut w = World::new(Some(Rc::new(lib)));
    k3c_data::look::with_profile("k2c", || {
        for p in PARTS {
            w.draw_painted(p, &mut batch, &f, &c);
        }
    });
    batch.finish();
    let kinds: Vec<Kind> = batch.runs().iter().map(|r| r.kind).collect();
    let at = |k: Kind| {
        kinds
            .iter()
            .position(|q| *q == k)
            .unwrap_or_else(|| panic!("{k:?} fehlt"))
    };
    let order = [
        Kind::Scene,
        Kind::Paint(Art::Sky),
        Kind::Paint(Art::Far),
        Kind::Paint(Art::Depths),
    ];
    assert!(order.map(at).is_sorted(), "{kinds:?}");
    assert!(
        at(Kind::Paint(Art::Grass)) < at(Kind::Water),
        "erst der Boden, dann sein Spiegelbild"
    );
    assert_eq!(kinds.last(), Some(&Kind::Paint(Art::Front)), "Vordergrund zuletzt");
}
