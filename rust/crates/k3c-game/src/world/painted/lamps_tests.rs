//! Die Portale leuchten violett, der Steinkreis Britanniens blau.

use k3c_platform::{Canvas, Frame as Batch, Scene};
use k3c_sim::state::World as SimWorld;

use super::*;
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
