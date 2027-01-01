//! Tests zum Drawer des Pakets, gezeichnet in Merkflächen ohne Bild.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::{NullCanvas, TexId};
use k3c_sim::state::mount_view::MountGate;
use k3c_sim::state::{Player, ResourceNode, Site, World};

use super::new;
use super::testutil::{FixedSimView, camera, wall_at};
use crate::art::dry::sheets;
use crate::art::record::Record;
use crate::art::{Config, Library};
use crate::view::cell::{Cell, rect};
use crate::view::frame::{Frame, Scenery, Seat, Stage};
use crate::view::layer::{Drawer, Layer, Listener};
use crate::view::simview::CombatSpot;

fn cell(x: f64) -> Cell {
    Cell {
        index: 0,
        player: 0,
        rect: rect(0, 0, 1280, 360),
        camera: camera(x),
    }
}

fn frame(w: World) -> Frame {
    Frame {
        stages: vec![Stage {
            index: 0,
            level: "forest".to_string(),
            world: Some(Rc::new(w)),
            ..Stage::default()
        }],
        seats: vec![Seat {
            player: 0,
            monarch: 0,
            ..Seat::default()
        }],
        ..Frame::default()
    }
}

fn world() -> World {
    World {
        width_units: 400.0,
        hub_x: 100.0,
        hub_level: 1,
        sites: vec![
            wall_at(1, 110.0, 1, "built"),
            wall_at(2, 118.0, 1, "built"),
            Site::default(),
        ],
        nodes: vec![ResourceNode {
            id: 1,
            kind: "tree".to_string(),
            x: 104.0,
            ..Default::default()
        }],
        players: vec![Player::default()],
        ..Default::default()
    }
}

/// Der Drawer steht auf `Layer::BUILDINGS`; ohne gemaltes Paket zeichnet er nichts, mit ihm die Bauten der Stufe.
#[test]
fn draw_braucht_das_gemalte_paket() {
    let drawn = |lib| {
        let mut d = new(lib, Box::new(FixedSimView::default()));
        assert_eq!(d.layer(), Layer::BUILDINGS);
        let f = frame(world());
        d.listen(&f);
        let mut canvas = Record::default();
        d.draw(&mut canvas, &f, &cell(110.0));
        canvas.stamps.len() + canvas.rects.len() + canvas.texts.len()
    };
    let library = || Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    assert_eq!(drawn(None), 0);
    assert_eq!(drawn(Some(Rc::new(RefCell::new(library())))), 0);
    let Some(art) = sheets(&["gebaeude-paper/mauer"]) else {
        return;
    };
    let mut lib = library();
    lib.painted = Some(art);
    assert!(drawn(Some(Rc::new(RefCell::new(lib)))) > 0);
}

/// Ohne Platz oder Stufe zeichnet der Drawer nichts, ohne abzustürzen.
#[test]
fn draw_ohne_platz_oder_welt() {
    let d = new(None, Box::new(FixedSimView::default()));
    let mut canvas = NullCanvas::default();
    d.draw(&mut canvas, &Frame::default(), &cell(0.0));
    let mut f = frame(world());
    f.stages[0].world = None;
    d.draw(&mut canvas, &f, &cell(0.0));
    assert_eq!(
        canvas.rects + canvas.sprites + canvas.shapes + canvas.textures as u64,
        0
    );
}

/// Der zweite König ist allein in der Höhle: Er steht dort an erster Stelle, liest aber sein eigenes Schild.
#[test]
fn jeder_liest_sein_schild_auch_allein_auf_seiner_ebene() {
    use crate::view::board::{Readings, Sign};
    let sign = |id| Sign {
        id,
        x: 0.0,
        at: 0.0,
        top: 1.0,
    };
    let alone = |index| World {
        players: vec![Player {
            index,
            ..Player::default()
        }],
        ..World::default()
    };
    let readings = Readings::default();
    let props = new(None, Box::new(FixedSimView::default())).with_readings(readings.clone());
    let read = |monarch: i64, clock: f64| {
        let seat = Seat {
            player: monarch,
            monarch,
            ..Seat::default()
        };
        let mut st = props.state.borrow_mut();
        let super::State { plan, readers, .. } = &mut *st;
        props.face(plan, readers, (&alone(monarch), seat), clock);
        assert_eq!(plan.viewer, Some(0));
        plan.reading
    };
    readings.set(0, Some(sign(7)));
    assert_eq!((read(0, 1.0), read(1, 1.0)), (Some(7), None), "nur der erste liest");
    readings.set(1, Some(sign(9)));
    assert_eq!((read(0, 1.1), read(1, 1.1)), (Some(7), Some(9)));
}

/// Startfilm, Intros der Welten und Kulisse zeigen weder Info- noch Gatter- noch Abbau-Schilder noch Zahlstellen; das Spiel zeigt sie alle.
#[test]
fn filme_zeigen_keine_schilder() {
    let ids = [
        "objekte/infoschild-wald",
        "objekte/gatterschild-wald",
        "objekte/schild-axt",
        "objekte/horn-pfahl",
        "icons/zahlstelle-banner",
        "gebaeude-paper/mauer",
    ];
    let Some(art) = sheets(&ids) else { return };
    let of = |id: &str| -> Vec<TexId> { art.clips(id).expect(id).values().map(|c| c.tex).collect() };
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    lib.painted = Some(Rc::clone(&art));
    let at = |kind: &str, x| CombatSpot {
        kind: kind.into(),
        side: 1,
        x,
    };
    let view = FixedSimView {
        combat_spots: vec![at("trigger", 112.0), at("banner", 114.0)],
        ..FixedSimView::default()
    };
    let mut d = new(Some(Rc::new(RefCell::new(lib))), Box::new(view));
    let mut w = world();
    w.biome.id = "forest".into();
    w.nodes[0].marked = true;
    w.mount_gate = Some(MountGate {
        x: 104.0,
        price: 20,
        ..MountGate::default()
    });
    let mut f = frame(w);
    for (scenery, shown) in [
        (Scenery::None, true),
        (Scenery::Film, false),
        (Scenery::Menu, false),
        (Scenery::None, true),
    ] {
        f.scenery = scenery;
        d.listen(&f);
        let mut c = Record::default();
        d.draw(&mut c, &f, &cell(110.0));
        let there = ids.map(|id| of(id).iter().any(|tex| c.of(*tex).next().is_some()));
        assert_eq!(
            there,
            [shown, shown, shown, shown, shown, true],
            "{scenery:?}: {ids:?}, die Bauten bleiben"
        );
    }
}
