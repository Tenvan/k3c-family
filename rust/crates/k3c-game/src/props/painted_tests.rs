//! Fensterlicht nach Tageszeit, fehlende Blätter, bündige Mauerkacheln.

use k3c_platform::{Frame, Scene};

use super::*;
use crate::props::buildings::Look;
use crate::view::cell::{new_camera, rect};

fn sky(height: f32, night: f32) -> Option<Sky> {
    Some(Sky {
        x: 0.0,
        strength: 1.0,
        height,
        side: 1.0,
        night,
    })
}

#[test]
fn fenster_leuchten_abends_und_nachts() {
    let k = |s| windows("gebaeude-paper/burg", s);
    assert!(k(sky(1.0, 0.0)) < 0.15, "am Tag fast aus");
    assert!(k(sky(0.05, 0.0)) > 0.5, "abends früh an");
    assert!(k(sky(1.0, 1.0)) >= 1.0, "nachts voll, auch bei hohem Mond");
    assert!(windows(FIRE.0, sky(1.0, 0.0)) >= 1.0, "Feuer brennt immer");
}

#[test]
fn mauer_endet_buendig() {
    let mut f = Frame::new();
    f.begin();
    let tex = f.texture_pair(&[255; 100 * 10 * 4], None, 100, 10);
    let clip = Clip {
        tex,
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 100.0,
        h: 10.0,
        columns: 1,
        foot: (50.0, 10.0),
        density: 25.0,
        stride: 0.0,
    };
    let art = Painted::of([("gebaeude-paper/hintergrundmauer", "stand", clip)]);
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 10.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let it = Item {
        look: Look::new("gebaeude-paper/hintergrundmauer", "stand"),
        x: 5.0,
        x2: 15.0,
        ..Item::default()
    };
    let works = Works {
        art: &art,
        clock: 0.0,
        lit: true,
    };
    f.scene(&Scene::default());
    works.tiles(&mut f, &c, &it);
    crate::art::asked::take();
    let missing = Item {
        look: Look::new("objekte/gibt-es-nicht", "idle"),
        ..Item::default()
    };
    works.sprite(&mut f, &c, &missing);
    assert!(crate::art::asked::take().contains_key("objekte/gibt-es-nicht › idle fehlt"));
    f.finish();
    let v = View::new(&c);
    let parts: Vec<(f32, f32)> = f.paint_calls().iter().map(|p| (p.rows[1][0], p.rows[0][0])).collect();
    assert_eq!(parts.len(), 3, "zwei ganze Kacheln zu 4 Units und eine halbe");
    let (end, _) = v.at(v.x(15.0), 0.0);
    let last = parts[2].0 + parts[2].1;
    assert!((last - end).abs() < 0.1, "endet bei {last} statt {end}");
}

/// Zeichen über den Bauten bekommen einen dunklen Saum, die beleuchteten Bauten selbst nicht.
#[test]
fn saum_nur_um_zeichen() {
    let clip = Clip {
        tex: k3c_platform::TexId(0),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 40.0,
        h: 40.0,
        columns: 1,
        foot: (20.0, 40.0),
        density: 50.0,
        stride: 0.0,
    };
    let art = Painted::of([("icons/muenze-platz", "idle", clip)]);
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 0.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let it = Item {
        look: Look::new("icons/muenze-platz", "idle"),
        ..Item::default()
    };
    for (lit, some) in [(true, false), (false, true)] {
        let works = Works {
            art: &art,
            clock: 0.0,
            lit,
        };
        let mut dst = k3c_platform::NullCanvas::default();
        works.rim(&mut dst, &c, &it);
        assert_eq!(dst.sprites > 0, some, "beleuchtet: {lit}");
    }
}

#[test]
fn steinkreis_hat_seinen_wirbel_hinter_den_steinen() {
    assert_eq!(whirl_of(HENGE), Some((HENGE_WHIRL, true)));
    assert_eq!(whirl_of(PORTAL), Some((WHIRL, false)));
    assert_eq!(whirl_of("objekte/obelisk"), None);
}
