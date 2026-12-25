//! NW8.3: Feder der Kamera wie `layout.test.ts`; B-1382/AC-03 (folgt dem Zeiger, auch nach links) und AC-04 (jede
//! Bildhälfte für sich).

use super::seachart_camera::*;
use super::seachart_layout::bounds;
use super::seachart_layout_tests::{chart, placed, widths};

#[test]
fn die_feder_gleitet_ohne_ueberschwingen_und_kommt_an() {
    let rule = chart().camera;
    for far in [345.0, 960.0, 9000.0, -960.0] {
        let (mut k, mut ticks, mut most, mut hardest) = (Glide::default(), 0, 0.0_f64, 0.0_f64);
        while k.x != far && ticks < 6000 {
            let n = camera_step(&rule, k, far);
            hardest = hardest.max((n.v - k.v).abs() / rule.step);
            k = n;
            most = most.max(k.x / far);
            ticks += 1;
        }
        assert_eq!(k, Glide { x: far, v: 0.0 });
        assert!(most * far.abs() < far.abs() + 1.0, "{far}: Überschwingen");
        assert!(hardest < rule.accel * 1.05, "{far}: {hardest}");
    }
}

#[test]
fn zwoelf_takte_wie_layout_ts_und_nach_seconds_fast_da() {
    let rule = chart().camera;
    let mut k = Glide::default();
    for _ in 0..12 {
        k = camera_step(&rule, k, 960.0);
    }
    assert!((k.x - 449.54128542450246).abs() < 1e-9, "{}", k.x);
    assert!((k.v - 2480.9493627515485).abs() < 1e-9, "{}", k.v);
    let mut cam = ChartCamera::default();
    let mut t = 0.0;
    while t < rule.seconds {
        cam.advance(&rule, 345.0, rule.step);
        t += rule.step;
    }
    assert!(cam.glide.x > 345.0 * 0.93 && cam.glide.x <= 345.0);
}

#[test]
fn der_takt_haengt_nicht_an_der_bildrate() {
    let rule = chart().camera;
    let (mut slow, mut fast) = (ChartCamera::default(), ChartCamera::default());
    for _ in 0..12 {
        slow.advance(&rule, 960.0, rule.step);
    }
    for _ in 0..24 {
        fast.advance(&rule, 960.0, rule.step / 2.0);
    }
    assert_eq!(slow.glide, fast.glide);
    // ein Hänger holt höchstens `MAX_LAG` nach
    let mut stuck = ChartCamera::default();
    stuck.advance(&rule, 960.0, 1e9);
    assert!(stuck.glide.x <= 960.0);
}

/// B-1382/AC-03: Die Karte folgt dem Zeiger nach rechts und wieder nach links und hält an beiden Enden.
#[test]
fn die_kamera_folgt_dem_zeiger_auch_nach_links() {
    let c = chart();
    let p = placed(&c, &[1; 40]);
    let edges = bounds(&c.layout, &p);
    let width = widths(&c)[1];
    let mut cam = ChartCamera::default();
    cam.snap(camera_target(edges, width, p[0].x));
    assert_eq!(cam.glide, Glide { x: edges[0], v: 0.0 });
    let mut visit = |i: usize| {
        let target = camera_target(edges, width, p[i].x);
        let before = cam.glide.x;
        cam.advance(&c.camera, target, 0.1);
        assert_eq!(cam.glide.x > before, target > before, "Insel {i}");
        for _ in 0..100 {
            cam.advance(&c.camera, target, 0.1);
            assert!(cam.glide.x >= edges[0] - 1.0 && cam.glide.x <= edges[1] - width + 1.0);
        }
        assert_eq!(cam.glide.x, target);
    };
    for i in [20, 39, 5, 0] {
        visit(i);
    }
}

/// B-1382/AC-04: Zwei Kameras teilen keinen Zustand.
#[test]
fn zwei_bildhaelften_scrollen_unabhaengig() {
    let c = chart();
    let p = placed(&c, &[1; 12]);
    let edges = bounds(&c.layout, &p);
    let width = widths(&c)[1];
    let at = |i: usize| camera_target(edges, width, p[i].x);
    let mut halves = [ChartCamera::default(); 2];
    for half in &mut halves {
        half.snap(at(5));
    }
    let mut alone = halves[0];
    for _ in 0..300 {
        halves[0].advance(&c.camera, at(11), c.camera.step);
        halves[1].advance(&c.camera, at(0), c.camera.step);
        alone.advance(&c.camera, at(11), c.camera.step);
    }
    assert_eq!(halves[0], alone);
    assert_eq!([halves[0].glide.x, halves[1].glide.x], [at(11), at(0)]);
}
