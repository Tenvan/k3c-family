//! Tests zum Himmels-Effekt des Fests (RU62.13, B-1002): je Welt der Effekt aus `World::festival`, ohne Fest, ohne Eintrag
//! und unter Tage nichts.

use k3c_platform::TexId;
use k3c_sim::state::World;
use k3c_sim::state::festival_view::FestivalState;

use super::*;
use crate::art::brush::UNIT;
use crate::art::record::Record;
use crate::art::{Clip, Painted};
use crate::fx::painted::{GLOW, Show};
use crate::view::cell::{Cell, new_camera, rect};

fn cell() -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        player: 0,
        rect: r,
        camera: new_camera(r, 40.0, 1080.0 * 2.0 / 3.0 / 13.0),
        ..Cell::default()
    }
}

fn world(effect: Option<&str>, depth: i64) -> World {
    let mut w = World {
        hub_x: 40.0,
        width_units: 100.0,
        festival: effect.map(|e| FestivalState { effect: e.to_string() }),
        ..Default::default()
    };
    w.biome.depth = depth;
    w
}

/// So oft stehen Laternen, Fackeln und Blüten im Bild, dazu die Zahl der Lichter.
fn drawn(w: &World) -> ([usize; 3], usize) {
    let clip = |tex: u32| Clip {
        tex: TexId(tex),
        glow: None,
        frames: 8,
        fps: 8.0,
        w: 20.0,
        h: 20.0,
        columns: 4,
        foot: (10.0, 20.0),
        density: UNIT,
        stride: 0.0,
    };
    let art = Painted::of([
        (GLOW, "idle", clip(1)),
        (LANTERN_ASSET, "idle", clip(2)),
        (TORCH_ASSET, "idle", clip(3)),
        (BLOSSOM_ASSET, "idle", clip(4)),
    ]);
    let mut dst = Record::whole();
    Show::new(&art, &mut dst, &cell(), 3.0).festival(w);
    ([2, 3, 4].map(|t| dst.of(TexId(t)).count()), dst.lamps.len())
}

#[test]
fn der_effekt_folgt_dem_zustand_der_welt() {
    assert_eq!(sky_of(&world(Some("lanterns"), 0)), Sky::Lanterns);
    assert_eq!(sky_of(&world(Some("torches"), 0)), Sky::Torches);
    assert_eq!(sky_of(&world(None, 0)), Sky::None, "ohne Fest");
    assert_eq!(sky_of(&world(Some("x"), 0)), Sky::None, "unbekannter Effekt");
    assert_eq!(sky_of(&world(Some("lanterns"), 1)), Sky::None, "unter Tage");
}

#[test]
fn sengoku_laternen_und_nil_fackeln_mit_bluten() {
    let ([lanterns, none, _], _) = drawn(&world(Some("lanterns"), 0));
    assert!(lanterns > LANTERNS / 2 && none == 0, "Laternen: {lanterns}");
    let ([none, torches, petals], lamps) = drawn(&world(Some("torches"), 0));
    assert!(
        none == 0 && torches >= 2 && lamps >= 2,
        "Fackeln am Hub: {torches}, {lamps}"
    );
    assert!(petals > BLOSSOMS / 4, "Blüten: {petals}");
    assert_eq!(drawn(&world(None, 0)).0, [0; 3], "ohne Fest nichts");
    assert_eq!(drawn(&world(Some("lanterns"), 1)).0, [0; 3], "unter Tage nichts");
}

#[test]
fn laternen_steigen_und_blenden_an_den_enden() {
    let (_, h0, a0) = lantern(3, 0.0, 40.0);
    let (_, h1, _) = lantern(3, 4.0, 40.0);
    assert!(h1 != h0, "bewegt sich");
    assert!((0.0..=1.0).contains(&a0));
    for i in 0..LANTERNS {
        let (_, h, a) = lantern(i, 7.7, 40.0);
        assert!((1.5..=9.5).contains(&h) && (0.0..=1.0).contains(&a), "{i}: {h} {a}");
    }
}
