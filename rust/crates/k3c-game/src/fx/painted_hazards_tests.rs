//! Gemalter Boden: Der Riss deckt den Schadensbereich in jeder Größe, Flammen bleiben darin, Lichter teilen sich das Kontingent.

use k3c_platform::{Canvas, Frame as Sheet, Scene, TexId};
use k3c_sim::state::{Hazard, WarnZone};

use super::super::painted::GLOW;
use super::super::painted_leaves::IDLE;
use super::super::spells_draw::LAMPS;
use super::*;
use crate::art::Painted;
use crate::view::cell::{Cell, new_camera, rect};

/// Blatt, dessen Bildfläche genau `half` Units links und rechts des Fußpunkts reicht.
fn clip(half: f32) -> Clip {
    Clip {
        tex: TexId(0),
        glow: Some(TexId(1)),
        frames: 8,
        fps: 7.0,
        w: half * 2.0 * UNIT,
        h: 40.0,
        columns: 4,
        foot: (half * UNIT, 20.0),
        density: UNIT,
        stride: 0.0,
    }
}

fn art() -> Painted {
    Painted::of([
        (GLOW, IDLE, clip(1.0)),
        ("effekte/bodenring", IDLE, clip(1.0)),
        (CRACK, "schmal", clip(1.5)),
        (CRACK, "breit", clip(3.0)),
        (FLAMES, "a", clip(FLAME)),
        (FLAMES, "b", clip(FLAME)),
    ])
}

fn cell() -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        rect: r,
        camera: new_camera(r, 5.0, f64::from(UNIT)),
        ..Cell::default()
    }
}

/// Zeichnet mit `f` und liefert je gemaltem Stück die linke und rechte Kante als Welt-x, dazu die Zahl der Lichter.
fn drawn(art: &Painted, f: impl FnOnce(&mut Show)) -> (Vec<(f64, f64)>, usize) {
    let c = cell();
    let mut dst = Sheet::new();
    dst.set_scene_support(true);
    dst.begin();
    for _ in 0..2 {
        dst.texture_pair(&[255; 40 * 50 * 4], None, 40, 50);
    }
    dst.clip(Some(c.rect.to_rect()));
    dst.scene(&Scene::default());
    f(&mut Show::new(art, &mut dst, &c, 1.0));
    dst.finish();
    let units = |px: f32| (f64::from(px) - c.camera.center) / c.camera.scale + c.camera.x;
    let edge = |a: f32, b: f32| (units(a.min(b)), units(a.max(b)));
    let list = dst.paint_calls().iter();
    let list = list.map(|p| edge(p.rows[1][0], p.rows[1][0] + p.rows[0][0])).collect();
    (list, dst.lamps().len())
}

fn patch(x: f64, radius: f64) -> Hazard {
    Hazard {
        x,
        radius,
        seconds_left: 3.0,
        ..Hazard::default()
    }
}

fn burning(hazards: Vec<Hazard>) -> World {
    World {
        hazards,
        ..World::default()
    }
}

#[test]
fn riss_deckt_den_schadensbereich() {
    for (x, r) in [(5.0, 1.5), (3.3, 3.0), (6.0, 5.0), (4.0, 2.0), (4.0, 0.8)] {
        let (list, _) = drawn(&art(), |s| s.burning_ground(&burning(vec![patch(x, r)])));
        for (left, right) in &list[..2] {
            let off = (left - (x - r)).abs().max((right - (x + r)).abs());
            assert!(off < 0.01, "Halbmesser {r}: {off} Units daneben");
        }
        assert!(list.len() > 4, "Flammen fehlen");
        for (left, right) in &list[2..] {
            assert!(
                *left > x - r - 0.1 && *right < x + r + 0.1,
                "Flamme außerhalb: {left} … {right}"
            );
        }
    }
}

/// Ohne Paket der Tiefen (Wald) zeigen Ring und Schein die Fläche; ganz unsichtbar bleibt sie nie.
#[test]
fn ohne_blatt_bleibt_ein_glutring() {
    let bare = Painted::of([(GLOW, IDLE, clip(1.0)), ("effekte/bodenring", IDLE, clip(1.0))]);
    let (list, _) = drawn(&bare, |s| s.burning_ground(&burning(vec![patch(5.0, 1.5)])));
    assert_eq!(list.len(), 3, "Glut, Ring, Schein");
}

/// Ein stehender Boss lässt den Boden reißen, unter einem laufenden wandert weiter der Ring.
#[test]
fn flaechenschlag_mit_riss_nur_im_stand() {
    let foe = |kind: &str| Enemy {
        kind: kind.into(),
        boss: true,
        x: 5.0,
        warn: Some(WarnZone {
            x: 5.0,
            r: 5.0,
            r#in: 1.0,
        }),
        ..Enemy::default()
    };
    for (kind, stone) in [("pitLord", 2), ("trollKing", 0)] {
        let w = World {
            enemies: vec![foe(kind)],
            ..World::default()
        };
        let (list, _) = drawn(&art(), |s| s.burning_ground(&w));
        assert_eq!(list.len(), stone, "{kind}");
        assert!(list.iter().all(|(l, r)| l.abs() < 0.01 && (r - 10.0).abs() < 0.01));
        let (front, _) = drawn(&art(), |s| s.warn(&w));
        assert_eq!(front.len(), 3 - stone, "{kind}: Ring nur ohne Riss");
    }
}

#[test]
fn lichter_teilen_sich_das_kontingent() {
    let w = burning((0..12).map(|i| patch(f64::from(i), 1.5)).collect());
    for used in [0, 4, LAMPS] {
        let (_, lamps) = drawn(&art(), |s| {
            s.lamps_left = LAMPS - used;
            s.fire_lamps(&w);
        });
        assert_eq!(lamps, LAMPS - used);
    }
}

/// Zwischen zwei Takten ändert Zeichnen nichts: gleiche Welt, gleiche Zeit, gleiches Bild; Flammen bleiben an ihrem Platz.
#[test]
fn flammen_haengen_nur_an_der_stelle() {
    let see = |left: f64| {
        let mut h = patch(4.7, 1.5);
        h.seconds_left = left;
        drawn(&art(), |s| s.front_flames(&burning(vec![h]))).0
    };
    assert_eq!(see(3.0), see(3.0));
    assert_eq!(see(3.0), see(2.2), "sie springen nicht, solange die Fläche brennt");
}
