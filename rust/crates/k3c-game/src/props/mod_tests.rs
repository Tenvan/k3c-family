//! Tests zum Drawer des Pakets, gezeichnet in Merkflächen ohne Bild.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_platform::NullCanvas;
use k3c_sim::state::{Player, ResourceNode, Site, World};

use super::new;
use super::testutil::{FixedSimView, camera, wall_at};
use crate::art::dry::sheets;
use crate::art::record::Record;
use crate::art::{Config, Library};
use crate::view::cell::{Cell, rect};
use crate::view::frame::{Frame, Seat, Stage};
use crate::view::layer::{Drawer, Layer, Listener};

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
