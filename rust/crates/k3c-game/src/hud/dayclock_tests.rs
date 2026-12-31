//! Der Edelstein steht zu jeder Tageszeit im richtigen Viertel, die Uhr bleibt in ihrer Bildhälfte (B-1576).

use super::{draw, place, turn};
use crate::art::dry;
use crate::art::record::Record;
use crate::hud::fonts::scale_of;
use crate::view::cell::{Cell, Rectangle, new_camera, rect};

fn cell(i: i64, r: Rectangle) -> Cell {
    Cell {
        index: i,
        player: i,
        rect: r,
        camera: new_camera(r, 300.0, 40.0),
    }
}

#[test]
fn jede_tageszeit_ist_ein_viertel_der_uhr() {
    assert_eq!(turn("day", 0.0), 0.0);
    assert_eq!(turn("dusk", 0.0), 0.25);
    assert_eq!(turn("night", 0.5), 0.625);
    assert_eq!(turn("dawn", 1.0), 1.0);
}

/// Mittag oben, Abend rechts, Mitternacht unten, Morgen links; dazwischen wandert der Stein stetig.
#[test]
fn der_edelstein_wandert_im_uhrzeigersinn() {
    let r = rect(0, 0, 1920, 1080);
    let c = cell(0, r);
    let way = |phase, share| {
        let (x, y) = place(&c, 1.0, turn(phase, share))[1].turn.sin_cos();
        [x, -y]
    };
    for (phase, want) in [
        ("day", [0.0, -1.0]),
        ("dusk", [1.0, 0.0]),
        ("night", [0.0, 1.0]),
        ("dawn", [-1.0, 0.0]),
    ] {
        let got = way(phase, 0.5);
        assert!((0..2).all(|i| (got[i] - want[i]).abs() < 1e-9), "{phase}: {got:?}");
    }
    for (a, b) in [("day", "dusk"), ("dusk", "night"), ("night", "dawn"), ("dawn", "day")] {
        let (end, start) = (way(a, 1.0), way(b, 0.0));
        assert!(
            (0..2).all(|i| (end[i] - start[i]).abs() < 1e-9),
            "Sprung von {a} zu {b}"
        );
    }
}

/// Allein, zu zweit und auf kleinem Bild ragt nichts aus der eigenen Hälfte, wie auch immer der Stein steht.
#[test]
fn die_uhr_bleibt_in_ihrer_haelfte() {
    let Some(p) = dry::sheets(&["anzeige/uhr"]) else { return };
    let art = Some(["himmel", "spitze"].map(|n| *p.clip("anzeige/uhr", n).expect("gemalt")));
    for (w, h, n) in [(1920, 1080, 1), (1920, 1080, 2), (1280, 720, 2)] {
        for i in 0..n {
            let r = rect(0, h * i / n, w, h * (i + 1) / n);
            let c = cell(i, r);
            let k = scale_of(&c, n);
            let mut rec = Record::default();
            draw(&mut rec, &c, k, 0.3, &art);
            assert_eq!(rec.stamps.len(), 2, "Himmel und Stein");
            let at = place(&c, k, 0.3)[0];
            // so weit reicht die Spitze des Steins von der Mitte (`tools/paint/assets/hud/dial.ts`)
            let reach = 57.0 * k;
            let fits = at.x + reach <= r.max.x as f64 && at.y - reach >= r.min.y as f64;
            assert!(fits, "{w}x{h} Hälfte {i}: Mitte {}, {} mit {reach}", at.x, at.y);
        }
    }
}
