//! Gemalter Flächenschlag: Der Riss reicht genau bis zum Halbmesser, Staub und Brocken bleiben darin, nach `LIFE` ist nichts mehr zu
//! sehen, und „Blitze aus“ nimmt das Licht.

use k3c_platform::{Canvas, Frame as Sheet, Scene, TexId};

use super::super::painted::GLOW;
use super::super::spells_draw::LAMPS;
use super::*;
use crate::view::cell::{Cell, new_camera, rect};

/// Blatt, das genau `half` Units links und rechts des Fußpunkts reicht.
fn clip(half: f32, frames: i64) -> Clip {
    Clip {
        tex: TexId(0),
        glow: Some(TexId(1)),
        frames,
        fps: 20.0,
        w: half * 2.0 * UNIT,
        h: 30.0,
        columns: 6,
        foot: (half * UNIT, 15.0),
        density: UNIT,
        stride: 0.0,
    }
}

/// Was jede Stufe hat.
fn shared() -> [(&'static str, &'static str, Clip); 4] {
    [
        (GLOW, IDLE, clip(1.0, 1)),
        ("effekte/bodenring", IDLE, clip(90.0 / UNIT, 1)),
        (GRASS, IDLE, clip(0.83, 12)),
        (STONE, IDLE, clip(0.48, 1)),
    ]
}

/// Dazu die Blätter der Tiefen.
fn depths() -> Painted {
    let [a, b, c, d] = shared();
    let chunk = |anim| (CHUNKS, anim, clip(0.33, 6));
    Painted::of([
        a,
        b,
        c,
        d,
        (CRACK, "schmal", clip(3.0, 6)),
        (CRACK, "breit", clip(5.0, 6)),
        chunk("fels"),
        chunk("eisen"),
        chunk("kristall"),
    ])
}

fn slam(r: f64, stuff: Stuff) -> Running {
    let slam = Slam {
        from: 1,
        x: 5.0,
        r,
        stuff,
        boss: r > 2.5,
    };
    Running { slam, at: 1.0 }
}

/// Kanten aller Stücke `t` Sekunden nach dem Schlag, in Units von seiner Mitte, dazu die Zahl der Lichter.
fn drawn(art: &Painted, o: Running, t: f64, calm: bool) -> (Vec<(f64, f64)>, usize) {
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 5.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let mut dst = Sheet::new();
    dst.set_scene_support(true);
    dst.begin();
    for _ in 0..2 {
        dst.texture_pair(&[255; 40 * 50 * 4], None, 40, 50);
    }
    dst.clip(Some(c.rect.to_rect()));
    dst.scene(&Scene::default());
    let mut s = Show::new(art, &mut dst, &c, o.at + t);
    s.lamps_left = LAMPS;
    s.slams_behind(&[o], calm);
    s.slams_front(&[o], calm);
    dst.finish();
    let units = |px: f32| (f64::from(px) - c.camera.center) / c.camera.scale;
    let list = dst.paint_calls().iter().filter(|p| p.rows[4][3] > 0.0).map(|p| {
        // Äußerste Ecken des gedrehten Rechtecks
        let ([a, b, ..], x) = (p.rows[0], p.rows[1][0]);
        (units(x + a.min(0.0) + b.min(0.0)), units(x + a.max(0.0) + b.max(0.0)))
    });
    (list.collect(), dst.lamps().len())
}

#[test]
fn riss_reicht_genau_bis_zum_rand() {
    let art = depths();
    for r in [3.0, 5.0, 4.0] {
        let (list, _) = drawn(&art, slam(r, Stuff::Rock), 0.5, false);
        let (l, e) = list[0];
        assert!((l + r).abs() < 0.1 && (e - r).abs() < 0.1, "{r}: {l} {e}");
    }
}

#[test]
fn staub_und_brocken_bleiben_im_bereich() {
    for (art, stuff) in [
        (depths(), Stuff::Rock),
        (depths(), Stuff::Crystal),
        (Painted::of(shared()), Stuff::Moss),
    ] {
        for r in [2.0, 3.0, 5.0] {
            let mut most = 0;
            for i in 0..66 {
                let (list, _) = drawn(&art, slam(r, stuff), f64::from(i) / 30.0, false);
                most = most.max(list.len());
                for (l, e) in list {
                    assert!(l > -r - 0.45 && e < r + 0.45, "{stuff:?} {r} Bild {i}: {l} {e}");
                }
            }
            assert!((6..=70).contains(&most), "{stuff:?} {r}: {most} Stücke");
        }
    }
}

#[test]
fn danach_ist_der_boden_heil() {
    assert!(drawn(&depths(), slam(5.0, Stuff::Rock), LIFE, false).0.is_empty());
}

#[test]
fn nur_kristall_leuchtet_und_nicht_bei_blitze_aus() {
    let lamps = |s, calm| drawn(&depths(), slam(5.0, s), 0.25, calm).1;
    assert_eq!(
        [
            lamps(Stuff::Crystal, false),
            lamps(Stuff::Crystal, true),
            lamps(Stuff::Rock, false)
        ],
        [1, 0, 0]
    );
}

/// Dasselbe Bild zweimal gezeichnet sieht gleich aus: Zwischenbilder dürfen nicht flackern.
#[test]
fn zeichnen_merkt_sich_nichts() {
    let (art, o) = (depths(), slam(5.0, Stuff::Iron));
    assert_eq!(drawn(&art, o, 0.4, false), drawn(&art, o, 0.4, false));
}
