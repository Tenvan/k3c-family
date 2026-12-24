//! Abbildung des Vorbilds auf die Zelle, Lage der Stücke, fester Zufall.

use super::*;
use crate::view::cell::{Cell, new_camera, rect};
use k3c_platform::{Art, Frame};

fn cell(y0: i64, y1: i64, scale: f64) -> Cell {
    let r = rect(0, y0, 1920, y1);
    Cell {
        index: 0,
        player: 0,
        rect: r,
        camera: new_camera(r, 50.0, scale),
    }
}

#[test]
fn hin_und_zurueck_stimmt() {
    let v = View::new(&cell(0, 1080, f64::from(UNIT) * 0.7));
    assert!((v.units(v.x(53.25)) - 53.25).abs() < 1e-3);
    assert!((v.x(50.0) - MID).abs() < 1e-3, "die Kamera steht in der Bildmitte");
    let (x, y) = v.at(v.left, v.bottom);
    assert!(x.abs() < 0.1 && (y - 1080.0).abs() < 0.1, "Ecke der Zelle: {x} {y}");
}

#[test]
fn panorama_deckt_die_ganze_breite() {
    let mut f = Frame::new();
    f.begin();
    let tex = f.texture_pair(&[255; 40 * 4], None, 10, 4);
    let c = Clip {
        tex,
        glow: None,
        frames: 1,
        fps: 0.0,
        w: 1000.0,
        h: 100.0,
        columns: 1,
        foot: (0.0, 50.0),
        density: UNIT,
        stride: 0.0,
    };
    f.scene(&k3c_platform::Scene::default());
    let v = View::new(&cell(0, 1080, f64::from(UNIT)));
    Brush { dst: &mut f, v }.strip(&c, (0.4, 17.0), (WALK, 1.0), &Paint::new(Art::Far));
    f.finish();
    let l: Vec<(f32, f32)> = f.paint_calls().iter().map(|p| (p.rows[1][0], p.rows[0][0])).collect();
    assert!(l[0].0 <= 0.0, "beginnt links vom Rand: {l:?}");
    assert!(
        l.last().is_some_and(|(x, w)| x + w >= 1920.0),
        "endet rechts vom Rand: {l:?}"
    );
    assert!(
        l.windows(2).all(|p| (p[0].0 + p[0].1 - p[1].0).abs() < 0.01),
        "ohne Lücke: {l:?}"
    );
}

#[test]
fn glueck_haengt_nur_an_der_stelle() {
    let (mut a, mut b, mut c) = (Luck::of(3, 9), Luck::of(3, 9), Luck::of(3, 10));
    let (x, y, z) = (a.roll(), b.roll(), c.roll());
    assert!(x.to_bits() == y.to_bits() && x.to_bits() != z.to_bits());
    let mean = (0..2000).map(|k| Luck::of(5, k).roll()).sum::<f32>() / 2000.0;
    assert!((mean - 0.5).abs() < 0.03, "gleich verteilt: {mean}");
    assert!(Luck::of(1, 1).pick::<u8>(&[]).is_none());
}

/// Unter einem Lichtloch wechselt der Schatten die Seite: beim Durchreiten ohne Sprung, abseits liegt er ganz auf einer.
#[test]
fn schatten_wandert_unter_der_quelle_ohne_sprung() {
    let left = |dx: f32| shadow_sides(dx)[1].1;
    assert_eq!((left(-SHADOW_TURN), left(0.0), left(SHADOW_TURN)), (0.0, 0.5, 1.0));
    for i in -200_i16..200 {
        let dx = f32::from(i);
        let [(_, a), (_, b)] = shadow_sides(dx);
        assert!((a + b - 1.0).abs() < 1e-6, "zusammen immer ein ganzer Schatten");
        assert!((left(dx + 1.0) - b).abs() < 0.01, "Sprung bei {dx}");
    }
}
