//! Seitenverhältnis: 16:9 ändert keinen Wert, 1920x1200 zeichnet 1728 breit und landet vollständig im Fenster.

use super::*;
use crate::{Canvas, MirrorUniforms, RiverUniforms};

/// Ein Bild mit Rechteck, Form, Fluss und Spiegel bis an den rechten Rand der Fläche.
fn draw(window: Option<(u32, u32)>) -> Frame {
    let mut f = Frame::new();
    if let Some((w, h)) = window {
        f.set_window(w, h);
    }
    f.begin();
    let (w, h) = f.size();
    let all = Rect::new(0.0, 0.0, w, h);
    f.clip(Some(all));
    f.rect(Rect::new(w - 100.0, 10.0, 100.0, 20.0), [1.0; 4]);
    f.fill_path(&[[0.0, 0.0], [w, 0.0], [w, h]], [1.0; 4]);
    let mut u = RiverUniforms::default();
    u.rows[2] = 96.0;
    u.rows[6] = 48.0;
    f.river(Rect::new(0.0, 700.0, w, 380.0), &u);
    let m = MirrorUniforms {
        wobble: 4.0,
        ..MirrorUniforms::default()
    };
    f.mirror(Rect::new(0.0, 700.0, w, 380.0), &m);
    assert_eq!(f.clip_area(), Some(all), "gezeichnet wird in der Breite des Fensters");
    f.finish();
    f
}

/// Alles, was die Shader lesen, als Zahlen.
fn seen(f: &Frame) -> (Vec<f32>, Vec<Option<Rect>>) {
    let mut v: Vec<f32> = f.instances().flat_map(|i| i.m.into_iter().chain(i.t)).collect();
    v.extend(f.vertices().iter().flat_map(|p| p.pos));
    v.extend(
        f.river_calls()
            .iter()
            .flat_map(|r| [r.dst.x, r.dst.w].into_iter().chain(r.u.rows)),
    );
    v.extend(f.mirror_calls().iter().flat_map(|m| [m.dst.x, m.dst.w, m.u.wobble]));
    (v, f.runs().iter().map(|r| r.clip).collect())
}

#[test]
fn breite_nach_dem_fenster() {
    for (w, h) in [
        (1920, 1080),
        (1280, 720),
        (2560, 1440),
        (3840, 2160),
        (1366, 768),
        (1360, 768),
    ] {
        assert_eq!(width_of(w, h), 1920.0, "{w}x{h} ist 16:9");
    }
    assert_eq!(
        [width_of(1920, 1200), width_of(1280, 960), width_of(2560, 1080)],
        [1728.0, 1440.0, 2560.0]
    );
    assert_eq!(
        (width_of(100, 900), width_of(9000, 100), width_of(0, 0)),
        (NARROW, WIDE, NARROW)
    );
}

#[test]
fn bei_16_zu_9_bleibt_jeder_wert() {
    let plain = seen(&draw(None));
    assert_eq!(seen(&draw(Some((1920, 1080)))), plain);
    assert_eq!(seen(&draw(Some((1280, 720)))), plain);
}

#[test]
fn bei_16_zu_10_schmaler_gezeichnet_und_ganz_im_fenster() {
    let f = draw(Some((1920, 1200)));
    assert_eq!(f.size(), (1728.0, 1080.0));
    let q = 1920.0 / 1728.0;
    let near = |a: f32, b: f32| assert!((a - b).abs() < 0.01, "{a} statt {b}");
    let i = f.instances().next().expect("Rechteck");
    near(i.t[0] + i.m[0], 1920.0);
    near(i.m[0], 100.0 * q);
    near(i.m[3], 20.0);
    near(f.vertices().iter().map(|v| v.pos[0]).fold(0.0, f32::max), 1920.0);
    let (r, m) = (&f.river_calls()[0], &f.mirror_calls()[0]);
    near(r.dst.w, 1920.0);
    near(r.u.rows[2], 96.0 * q);
    near(r.u.rows[6], 48.0 * q);
    near(m.dst.w, 1920.0);
    near(m.u.wobble, 4.0 * q);
    for run in f.runs() {
        near(run.clip.expect("Ausschnitt").w, 1920.0);
    }
}

/// Nach einer Größenänderung im Lauf gilt die neue Breite für das ganze nächste Bild.
#[test]
fn groessenaenderung_im_lauf() {
    let mut f = Frame::new();
    for (w, h, wide) in [
        (1920, 1080, 1920.0),
        (1920, 1200, 1728.0),
        (2560, 1080, 2560.0),
        (1280, 720, 1920.0),
    ] {
        f.set_window(w, h);
        f.begin();
        let (x, y) = f.size();
        assert_eq!((x, y), (wide, 1080.0));
        f.rect(Rect::new(0.0, 0.0, x, y), [1.0; 4]);
        f.finish();
        let i = f.instances().next().expect("Rechteck");
        assert!((i.m[0] - 1920.0).abs() < 0.01);
    }
}
