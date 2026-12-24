//! Brennender Boden: Verlöschen erst nach dem letzten Schaden, und die Fläche im Papierschnitt deckt den Schadensbereich.

use k3c_platform::Frame as Sheet;

use super::super::paint::Painter;
use super::*;
use crate::view::cell::{new_camera, rect};

fn boss(kind: &str, x: f64, aoe_in: f64, phase: i64) -> Enemy {
    Enemy {
        kind: kind.into(),
        boss: true,
        x,
        aoe_in,
        phase,
        ..Enemy::default()
    }
}

fn patch(x: f64, seconds_left: f64) -> Hazard {
    Hazard {
        x,
        radius: 1.5,
        damage_per_second: 10.0,
        seconds_left,
        cause: "lavaGolem".into(),
        ..Hazard::default()
    }
}

fn world(e: Enemy, hazards: Vec<Hazard>) -> World {
    World {
        enemies: vec![e],
        hazards,
        ..World::default()
    }
}

/// Schaden fällt sofort und dann jede Sekunde, zuletzt eine Sekunde vor dem Ende: So lange brennt die Fläche ganz.
#[test]
fn brennt_solange_sie_schadet_und_verloescht_dann() {
    let at = |left: f64| blaze(&patch(0.0, left));
    let first = at(5.0 - 1.0 / 30.0);
    assert!(
        first.ground == 1.0 && first.glow >= 0.7 && first.fire >= 0.35,
        "{first:?}"
    );
    for left in [4.5, 2.0, 1.0] {
        assert_eq!(
            at(left),
            Blaze {
                glow: 1.0,
                fire: 1.0,
                ground: 1.0
            },
            "{left}"
        );
    }
    let (late, last) = (at(0.4), at(0.02));
    assert!(
        late.fire < 0.6 && late.ground > late.fire,
        "Flammen vergehen vor der Kruste"
    );
    assert!(last.fire < 0.01 && last.ground < 0.01, "{last:?}");
    let unknown = Hazard {
        cause: String::new(),
        ..patch(0.0, 4.9)
    };
    assert_eq!(blaze(&unknown).fire, 1.0, "geladener Spielstand");
}

#[test]
fn papier_deckt_den_schadensbereich() {
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 5.0, 60.0),
        ..Cell::default()
    };
    for (x, radius) in [(5.0, 1.5), (3.2, 3.0)] {
        let h = Hazard {
            radius,
            ..patch(x, 3.0)
        };
        let w = world(boss("lavaGolem", x, 0.0, 0), vec![h]);
        let mut dst = Sheet::new();
        dst.begin();
        let st = Painter::default().stencils(&mut dst);
        st.hazards(&mut dst, &w, &c, 1.0);
        dst.finish();
        let edges = dst.instances().map(|i| (f64::from(i.t[0]), f64::from(i.t[0] + i.m[0])));
        let (left, right) = edges.fold((f64::MAX, f64::MIN), |a, b| (a.0.min(b.0), a.1.max(b.1)));
        for (edge, want) in [(left, x - radius), (right, x + radius)] {
            let off = (edge - c.camera.screen_x(want)).abs() / c.camera.scale;
            assert!(off < 0.1, "Kante {off} Units daneben");
        }
    }
}
