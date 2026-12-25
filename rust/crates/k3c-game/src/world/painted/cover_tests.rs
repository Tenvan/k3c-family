//! Verschattung aus den Stellen im Licht: frei am Auftreffpunkt, zu dazwischen, fest in der Welt.

use k3c_data::painted::{LightKind, Span};

use super::*;
use crate::view::cell::{Cell, new_camera, rect};
use crate::world::painted::heaven::hub_points;

fn seat(x: f64) -> Seat {
    let r = rect(0, 0, 1920, 1080);
    Seat {
        v: View::new(&Cell {
            rect: r,
            camera: new_camera(r, x, f64::from(UNIT)),
            ..Cell::default()
        }),
        hub: hub_points(50.0),
        clock: 0.0,
    }
}

#[test]
fn offen_im_licht_und_zu_daneben() {
    let light = Light {
        kind: LightKind::Hole,
        x: 1192.0,
        every: 3000.0,
        ..Light::default()
    };
    let shade = Shade {
        from: ShadeFrom::Openings,
        base: 0.75,
        dx: -322.0,
        radius: Span(450.0, 900.0),
        glow: Span(1.0, 0.3),
    };
    let c = Cover {
        woods: &Woods::default(),
        shade: &shade,
        light: &light,
        seat: seat(50.0),
    };
    let u = |x: f32| c.seat.v.units(x);
    assert_eq!((c.at(u(870.0)), c.light(u(870.0))), (0.0, 1.0));
    assert!((c.at(u(1900.0)) - 0.75).abs() < 1e-5 && (c.light(u(1900.0)) - 0.3).abs() < 1e-5);
    assert!(c.at(u(3870.0)) < 0.01, "am nächsten Loch wieder offen");
    let f = c.fields(&c.seat.v);
    assert!(f.veil.iter().all(|v| *v == 1.0), "unter Tage steht kein Waldrand");
    assert!(f.x <= c.seat.v.left && f.dense.iter().any(|d| *d < 0.01) && f.dense.iter().any(|d| *d > 0.7));
    let even = Shade {
        from: ShadeFrom::Even,
        ..shade
    };
    let c = Cover { shade: &even, ..c };
    let f = c.fields(&c.seat.v);
    assert!(f.dense.iter().all(|d| *d == 0.75) && f.veil.iter().all(|v| *v == 1.0));
}

/// Schleier an der Stelle `x` des Bilds, zwischen den Stützstellen gerade verbunden wie in `scene.wgsl` (`saum`).
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_precision_loss,
    clippy::cast_sign_loss
)]
fn drawn(f: &Fields, v: &View, x: f32) -> f32 {
    let s = (x - f.x) / (v.right - v.left) * (FIELD - 2) as f32;
    let i = s.floor();
    let get = |i: f32| f.veil[i.clamp(0.0, (FIELD - 1) as f32) as usize];
    get(i) + (get(i + 1.0) - get(i)) * (s - i)
}

/// B-1390, AC-01: Auch zwischen den Stützstellen des Shaders bleibt der Rand weich und steht beim Reiten fest in der Welt.
#[test]
fn schleier_kommt_weich_und_ortsfest_im_shader_an() {
    use k3c_sim::state::{ResourceNode, World as SimWorld};
    let tree = |i: i64| ResourceNode {
        id: i + 1,
        kind: "tree".into(),
        x: 40.0 + i as f64 * 1.25,
        ..ResourceNode::default()
    };
    let wd = SimWorld {
        width_units: 160.0,
        nodes: (0..32).map(tree).collect(),
        ..SimWorld::default()
    };
    let light = Light::default();
    let shade = Shade {
        from: ShadeFrom::Trees,
        ..Shade::default()
    };
    let mut woods = Woods::default();
    woods.update(&wd, 0.0, &seat(70.0).v, 1250.0);
    let cover = |x: f64| Cover {
        woods: &woods,
        shade: &shade,
        light: &light,
        seat: seat(x),
    };
    let half = 960.0;
    for (a, ride) in [40.0, 58.0, 76.0, 97.0]
        .into_iter()
        .flat_map(|a| [0.3, 0.9, 1.4].map(|r| (a, r)))
    {
        let (a, b) = (cover(a), cover(a + ride));
        let (fa, fb) = (a.fields(&a.seat.v), b.fields(&b.seat.v));
        let mut last = None;
        for i in 0..470 {
            let u = b.seat.v.units(960.0 - half) + f64::from(i) / 10.0;
            let (xa, xb) = (a.seat.v.x(u), b.seat.v.x(u));
            if xa > 960.0 + half {
                break;
            }
            let (now, then) = (drawn(&fa, &a.seat.v, xa), drawn(&fb, &b.seat.v, xb));
            assert!((now - then).abs() < 2e-3, "wandert bei {u}: {now} {then}");
            assert!((now - woods.veil(u)).abs() < 0.02, "genau genug bei {u}");
            let step = last.map_or(0.0, |l: f32| (now - l).abs());
            assert!(step <= 0.03, "Sprung bei {u}: {step}");
            last = Some(now);
        }
    }
}
