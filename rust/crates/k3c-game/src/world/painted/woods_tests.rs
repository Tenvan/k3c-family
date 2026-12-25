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

/// Wälder mit einem Baum je 1,25 Units, durch Lichtungen dieser Breite getrennt (Stamm zu Stamm); dazu die Mitte der ersten.
fn gap(wide: f64) -> (SimWorld, f64) {
    let mut wd = world();
    wd.nodes.retain(|n| n.x < 60.5);
    let last = wd.nodes.last().map_or(0.0, |n| n.x);
    let second = wd.nodes.to_vec();
    wd.nodes.extend(second.into_iter().map(|n| ResourceNode {
        id: n.id + 200,
        x: n.x - 40.0 + last + wide,
        ..n
    }));
    (wd, last + wide / 2.0)
}

fn fresh(wd: &SimWorld, sun: f32) -> Woods {
    let mut w = Woods::default();
    w.update(wd, 0.0, &view(70.0), sun);
    w
}

/// B-1390, AC-01: Der Waldgrund läuft an beiden Rändern über mehrere Units aus, ohne Sprung und ohne Knick.
#[test]
fn schleier_laeuft_am_waldrand_stetig_aus() {
    let w = fresh(&world(), 1250.0);
    let v: Vec<f32> = (300..=950).map(|i| w.veil(f64::from(i) / 10.0)).collect();
    let at = |u: f64| w.veil(u);
    for (i, p) in v.windows(3).enumerate() {
        let u = 30.0 + i as f64 / 10.0;
        assert!((p[1] - p[0]).abs() <= 0.03, "Sprung bei {u}: {p:?}");
        assert!((p[2] - 2.0 * p[1] + p[0]).abs() <= 0.002, "Knick bei {u}: {p:?}");
    }
    assert!(at(60.0) > 0.99, "innen zu: {}", at(60.0));
    assert!(
        at(34.0) < 0.01 && at(85.0) < 0.01,
        "draußen frei: {} {}",
        at(34.0),
        at(85.0)
    );
    // Links steigt er nur, rechts fällt er nur
    assert!(v[..200].windows(2).all(|p| p[1] >= p[0]));
    assert!(v[300..600].windows(2).all(|p| p[1] <= p[0]));
    let wide = |part: &[f32]| part.iter().filter(|x| (0.1..0.9).contains(*x)).count();
    assert!(
        wide(&v[..200]) >= 40 && wide(&v[300..600]) >= 40,
        "mindestens 4 Units Übergang: {} {}",
        wide(&v[..200]),
        wide(&v[300..600])
    );
}

#[test]
fn schleier_deckt_schmale_lichtungen_und_einzelne_baeume_nicht_zu() {
    for (wide, most) in [(12.0, 0.10), (16.0, 0.01), (24.0, 0.001)] {
        let (wd, mid) = gap(wide);
        let w = fresh(&wd, 1250.0);
        assert!(w.veil(mid) <= most, "Lichtung {wide}: {}", w.veil(mid));
        assert!(
            w.veil(50.0) > 0.99 && w.veil(mid + wide / 2.0 + 10.0) > 0.99,
            "daneben Wald"
        );
    }
    let lone = fresh(&world(), 1250.0).veil(100.0);
    assert!(lone <= 0.15, "einzelner Baum: {lone}");
}

/// Die Tageszeit verschiebt nur die Quelle: Am Schleier ändert sie nichts.
#[test]
fn schleier_haengt_nicht_an_der_tageszeit() {
    let wd = world();
    let [a, b, c] = [420.0, 960.0, 1490.0].map(|sun| fresh(&wd, sun));
    for u in 30..95 {
        let u = f64::from(u);
        assert!(a.veil(u) == b.veil(u) && b.veil(u) == c.veil(u), "bei {u}");
    }
}

#[test]
fn schleier_oeffnet_sich_beim_faellen_ohne_sprung() {
    let mut w = Woods::default();
    let (mut wd, v) = (world(), view(60.0));
    w.update(&wd, 0.0, &v, 1250.0);
    wd.nodes.retain(|n| (n.x - 60.0).abs() > 9.0);
    let mut before = w.veil(60.0);
    for i in 1..=600 {
        w.update(&wd, f64::from(i) / 60.0, &v, 1250.0);
        let now = w.veil(60.0);
        assert!((now - before).abs() <= 0.03, "Bild {i}: {before} → {now}");
        before = now;
    }
    assert!(before < 0.05, "danach ist die Lichtung frei: {before}");
}
