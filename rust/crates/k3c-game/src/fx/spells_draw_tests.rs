//! Zeichnen der Zauber: Obergrenze der Lichter, Flammen hinter dem König, nichts hängt an der Zahl der Bilder je Takt.

use k3c_platform::{Canvas, Frame as Sheet, Scene, TexId};
use k3c_sim::state::{Event, Player};
use serde_json::json;

use super::super::spells_recipes::RECIPES;
use super::*;
use crate::art::Painted;
use crate::view::cell::{Cell, new_camera, rect};

/// Alle Bewegungen; im Test hat jedes Zauberblatt jede.
const EVERY: [&str; 17] = [
    "kugel",
    "brocken",
    "einschlag",
    "auf",
    "stand",
    "ab",
    "wolke",
    "blitz-1",
    "blitz-2",
    "blitz-3",
    "krone",
    "licht",
    "ruf",
    "stoss",
    "welle",
    "stich",
    "rauch",
];
const SHEETS: usize = RECIPES.len() * EVERY.len();

fn art() -> Painted {
    let clip = Clip {
        tex: TexId(0),
        glow: Some(TexId(1)),
        frames: 20,
        fps: 20.0,
        w: 10.0,
        h: 10.0,
        columns: 4,
        foot: (5.0, 5.0),
        density: UNIT,
        stride: 0.0,
    };
    Painted::of(std::array::from_fn::<_, { SHEETS + 1 }, _>(|i| match i {
        SHEETS => ("effekte/schein", "idle", clip),
        _ => (RECIPES[i / EVERY.len()].sheet, EVERY[i % EVERY.len()], clip),
    }))
}

fn cell() -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        rect: r,
        camera: new_camera(r, 5.0, f64::from(UNIT)),
        ..Cell::default()
    }
}

fn world() -> World {
    let mut w = World::default();
    w.players.push(Player {
        id: 3,
        x: 4.0,
        facing: 1,
        last_stand_for: 9.0,
        shield: 100.0,
        shield_for: 9.0,
        ..Player::default()
    });
    w
}

/// Wirkt `skills` gleichzeitig und zeichnet sie zur Zeit `t` danach.
fn drawn(skills: &[&str], t: f64, behind: bool) -> [(usize, usize); 2] {
    let (art, w) = (art(), world());
    let mut s = Spells::default();
    for skill in skills {
        let d: Event =
            serde_json::from_value(json!({"type": "skillCast", "from": 3, "skill": skill, "x": 7.0, "radius": 3.0}))
                .expect("Ereignis");
        assert!(s.cast(&d, &w, &art, 1.0, None), "{skill}");
    }
    s.flash(1.0 + t, false, &|| true);
    [false, true].map(|hind| {
        let mut dst = Sheet::new();
        dst.set_scene_support(true);
        dst.begin();
        for _ in 0..2 {
            dst.texture_pair(&[255; 40 * 50 * 4], None, 40, 50);
        }
        dst.scene(&Scene::default());
        let mut show = Show::new(&art, &mut dst, &cell(), 1.0 + t);
        if hind {
            show.spells_behind(&s, &w);
        } else {
            show.spells(&s, &w, behind);
        }
        dst.finish();
        (dst.paint_calls().len(), dst.lamps().len())
    })
}

#[test]
fn hoechstens_sechs_lichter_je_bildhaelfte() {
    let all: Vec<&str> = RECIPES.iter().map(|r| r.skill).take(12).collect();
    for t in [0.1, 0.3, 0.5, 0.8, 1.4] {
        let [(paints, lamps), _] = drawn(&all, t, true);
        assert!(paints > 0 && lamps <= LAMPS, "{t}: {lamps} Lichter");
    }
}

#[test]
fn letztes_gefecht_brennt_hinter_dem_koenig() {
    let [(front, _), (hind, lamps)] = drawn(&["lastStand"], 1.5, true);
    assert_eq!(front, 0, "vorn nichts");
    assert!(hind > 0 && lamps > 0);
    let [(front, _), _] = drawn(&["lastStand"], 1.5, false);
    assert!(front > 0, "ohne zweiten Zeichner vorn, durchscheinend");
}
