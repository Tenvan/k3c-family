//! B-993/AC-02: Der Bau wird für jede Tiefe 0 bis 4 gezeichnet, wenn der Zustand ihn meldet.

use std::collections::BTreeSet;
use std::rc::Rc;

use k3c_data::{Source, biome};
use k3c_level::types::Entity;
use k3c_sim::state::World;

use super::plan::{Item, Planner, Shape, Sheets};
use super::testutil::{FixedSimView, camera};

const LAIR_X: f64 = 200.0;

struct AllSheets;

impl Sheets for AllSheets {
    fn size_of(&self, _asset: &str, _anim: &str) -> Option<(f64, f64)> {
        Some((2.0, 4.0))
    }
}

fn world(id: &str, lair: bool) -> World {
    let raw = Source::Embedded.read(&format!("biomes/{id}.json")).unwrap();
    let mut w = World {
        biome: biome::load(id, &raw).unwrap(),
        ..World::default()
    };
    if lair {
        w.level.entities = vec![Entity {
            kind: "lair".to_string(),
            x: LAIR_X,
            ..Default::default()
        }];
    }
    w
}

fn planned(w: &World, sheets: Option<Rc<dyn Sheets>>, cam_x: f64) -> Vec<Item> {
    let mut p = Planner::new(sheets);
    p.plan(Some(w), None, &camera(cam_x), 0.0, &FixedSimView::default());
    p.body.clone()
}

/// Teile des Baus: Items am Ort des Baus und die beiden Findlinge daneben.
fn at_lair(items: &[Item]) -> Vec<&Item> {
    items.iter().filter(|it| (it.x - LAIR_X).abs() < 6.0).collect()
}

#[test]
fn bau_in_jeder_tiefe_fuer_beide_ansichten() {
    let mut depths = BTreeSet::new();
    for id in ["forest", "cave", "mine", "ironhold", "crystal"] {
        let w = world(id, true);
        depths.insert(w.biome.depth);
        // zwei Ansichten: je ein Monarch links und rechts vom Bau
        for cam_x in [LAIR_X - 15.0, LAIR_X + 15.0] {
            let items = planned(&w, Some(Rc::new(AllSheets)), cam_x);
            let lair = at_lair(&items);
            assert_eq!(
                lair.iter().filter(|it| it.shape == Shape::Tri).count(),
                0,
                "{id}: keine Form"
            );
            let sprites: Vec<&str> = lair
                .iter()
                .filter(|it| it.shape == Shape::Sprite)
                .map(|it| it.look.asset)
                .collect();
            // B-1323/AC-03: das Asset „bau“ steht hinter den beiden Findlingen
            assert_eq!(
                sprites,
                ["objekte/bau", "objekte/felsen-b", "objekte/felsen-c"],
                "{id}: Bau und Findlinge"
            );
        }
    }
    assert_eq!(depths, BTreeSet::from([0, 1, 2, 3, 4]));
}

#[test]
fn bau_nur_wenn_der_zustand_ihn_meldet_und_er_sichtbar_ist() {
    assert!(
        at_lair(&planned(&world("forest", false), None, LAIR_X)).is_empty(),
        "ohne Bau"
    );
    assert!(
        at_lair(&planned(&world("forest", true), None, LAIR_X - 100.0)).is_empty(),
        "außerhalb der Ansicht"
    );
}

#[test]
fn bau_bleibt_ohne_grafik_als_form() {
    let items = planned(&world("cave", true), None, LAIR_X);
    let shapes: Vec<Shape> = at_lair(&items).iter().map(|it| it.shape).collect();
    assert_eq!(shapes, [Shape::Tri, Shape::Rect, Shape::Tri]);
}
