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
    assert!(f.x <= c.seat.v.left && f.dense.iter().any(|d| *d < 0.01) && f.dense.iter().any(|d| *d > 0.7));
    let even = Shade {
        from: ShadeFrom::Even,
        ..shade
    };
    let c = Cover { shade: &even, ..c };
    assert!(c.fields(&c.seat.v).dense.iter().all(|d| *d == 0.75));
}
