//! Walddichte, Licht am Rand, fallende Bäume, Vorhänge.

use super::*;
use crate::view::cell::{Cell, new_camera, rect};

fn view(x: f64) -> View {
    let r = rect(0, 0, 1920, 1080);
    View::new(&Cell {
        index: 0,
        player: 0,
        rect: r,
        camera: new_camera(r, x, f64::from(UNIT)),
    })
}

/// Wald von 40 bis 80, dahinter eine Lichtung mit einem einzelnen Baum bei 100.
#[allow(clippy::cast_precision_loss)]
fn world() -> SimWorld {
    let tree = |id: i64, x: f64| ResourceNode {
        id,
        kind: "tree".into(),
        x,
        ..ResourceNode::default()
    };
    let mut nodes: Vec<ResourceNode> = (0..32).map(|i| tree(i + 1, 40.0 + i as f64 * 1.25)).collect();
    nodes.push(tree(99, 100.0));
    SimWorld {
        width_units: 160.0,
        nodes,
        ..SimWorld::default()
    }
}

#[test]
fn dichte_innen_voll_und_draussen_leer() {
    let mut w = Woods::default();
    w.update(&world(), 0.0, &view(70.0), 1250.0);
    assert!(w.at(60.0) > 0.95 && w.at(90.0) < 0.05, "{} {}", w.at(60.0), w.at(90.0));
    assert!(w.light(79.0) > w.light(60.0) + 0.2, "am Rand heller als innen");
}

#[test]
fn reihen_und_einzelner_baum() {
    let mut w = Woods::default();
    let (wd, v) = (world(), view(80.0));
    w.update(&wd, 0.0, &v, 1250.0);
    let mut rows = Vec::new();
    w.each_tree(&wd, &v, |t| rows.push((t.units, t.row)));
    assert!(rows.contains(&(100.0, Stand::Lone)));
    for r in [Stand::Deep, Stand::Mid, Stand::Front] {
        assert!(rows.iter().any(|t| t.1 == r), "{r:?} fehlt");
    }
}

#[test]
fn gefaellter_baum_kippt_und_der_wald_oeffnet_sich_langsam() {
    let mut w = Woods::default();
    let (mut wd, v) = (world(), view(60.0));
    w.update(&wd, 0.0, &v, 1250.0);
    let before = w.at(60.0);
    wd.nodes.retain(|n| (n.x - 60.0).abs() > 4.0);
    w.update(&wd, 0.1, &v, 1250.0);
    assert!(w.at(60.0) > before * 0.85, "kein Sprung im ersten Bild");
    w.update(&wd, 0.9, &v, 1250.0);
    let mut tilted = 0;
    w.each_tree(&wd, &v, |t| tilted += i32::from(t.lean.abs() > 0.05));
    assert!(tilted > 3, "gefällte Bäume fallen sichtbar");
    w.update(&wd, 9.0, &v, 1250.0);
    let mut late = 0;
    w.each_tree(&wd, &v, |t| late += i32::from(t.lean.abs() > 0.05));
    assert!(late == 0 && w.at(60.0) < 0.1, "danach ist die Lücke offen");
}

#[test]
fn staerkster_vorhang_haengt_am_waldrand() {
    let mut w = Woods::default();
    let v = view(75.0);
    w.update(&world(), 0.0, &v, 1900.0);
    let best = w
        .curtains
        .iter()
        .max_by(|a, b| a.strength.total_cmp(&b.strength))
        .unwrap();
    assert!(
        (v.units(best.x) - 80.0).abs() < 4.0,
        "am Rand bei 80, nicht bei {}",
        v.units(best.x)
    );
    assert!(w.curtains.iter().all(|c| (0.0..=0.95).contains(&c.strength)));
}
