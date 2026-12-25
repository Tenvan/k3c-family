//! Die Portale leuchten violett, der Steinkreis Britanniens blau; ein fehlendes Fackelblatt meldet sich.

use k3c_platform::{Canvas, Frame as Batch, Scene};
use k3c_sim::state::{Site, World as SimWorld};

use super::*;
use crate::art::asked;
use crate::view::cell::{Cell, new_camera, rect};

fn portal_colors(wid: &str) -> Vec<Rgb> {
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 20.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let wd = SimWorld {
        portals: vec![20.0],
        ..SimWorld::default()
    };
    let light = crate::world::light::load_light();
    let mut dst = Batch::new();
    dst.set_scene_support(true);
    dst.begin();
    dst.scene(&Scene::default());
    draw(&mut dst, &View::new(&c), &wd, &light, 1.0, (1.0, 1.0), wid);
    dst.finish();
    let colors = dst.lamps().iter().map(|l| l.color);
    colors.filter(|c| *c != FIRE).collect()
}

#[test]
fn steinkreis_leuchtet_blau_portale_sonst_violett() {
    let henge = portal_colors("britannien");
    assert_eq!(henge.len(), 2);
    assert!(henge.iter().all(|c| c[2] > 2.0 * c[0] - 0.01), "{henge:?}");
    let other = portal_colors("");
    assert!(other.iter().all(|c| c[0] >= c[2]), "{other:?}");
}

/// Ohne ihr Blatt bleibt die Stelle der Fackel leer, und der Merker nennt genau dieses Blatt.
#[test]
fn fehlendes_fackelblatt_meldet_sich() {
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 20.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let wd = SimWorld {
        sites: vec![Site {
            kind: "wall".into(),
            x: 20.0,
            state: "built".into(),
            ..Site::default()
        }],
        ..SimWorld::default()
    };
    let light = crate::world::light::load_light();
    let mut dst = Batch::new();
    dst.begin();
    let v = View::new(&c);
    asked::take();
    torches(
        &mut Brush { dst: &mut dst, v },
        &Painted::default(),
        &wd,
        &light,
        (1.0, ""),
    );
    dst.finish();
    let want = format!("{} › idle fehlt", light_asset("", "wall"));
    assert_eq!(asked::take().into_keys().collect::<Vec<_>>(), [want]);
    assert!(dst.runs().is_empty(), "nichts an ihrer Stelle");
}
