//! data/painted.json: Tafeln, Mischung, Bahnen von Sonne und Mond.

use super::*;
use crate::testutil::raw;

fn file() -> Painted {
    load(&raw(FILE)).expect("painted.json")
}

#[test]
fn datei_laedt_und_mischt_weich() {
    let p = file();
    let (day, night) = (p.at(1.5), p.at(3.5));
    assert!(day.above[1] > night.above[1] * 1.5, "Tag heller als Nacht");
    // kein Sprung zwischen zwei nahen Zeiten, auch nicht über Mitternacht
    for i in 0..400 {
        let u = f64::from(i) / 100.0;
        let (a, b) = (p.at(u), p.at(u + 0.01));
        for r in 0..RAMPS {
            for (x, y) in a.ramps[r].iter().flatten().zip(b.ramps[r].iter().flatten()) {
                assert!((x - y).abs() < 0.05, "Reihe {r} springt bei u = {u}");
            }
        }
    }
    assert_eq!(p.at(0.0), p.at(4.0), "Nacht vor dem Morgengrauen gleich Nacht am Ende");
}

#[test]
fn sonne_und_mond_loesen_sich_ab() {
    let p = file();
    let up = |s: Option<(f64, f64)>| s.is_some_and(|(_, y)| y < 520.0);
    assert!(up(p.sun(1.5)) && !up(p.moon(1.5)), "mittags nur die Sonne");
    assert!(up(p.moon(3.5)) && !up(p.sun(3.5)), "nachts nur der Mond");
    assert!(up(p.moon(0.05)), "der Mond steht noch im ersten Morgengrauen");
    let (x, y) = p.sun(2.34).expect("Abend");
    assert!(
        (x - 1250.0).abs() < 1.0 && (y - 238.0).abs() < 1.0,
        "Abend wie im Vorbild: {x} {y}"
    );
    let (x, y) = p.moon(3.55).expect("Nacht");
    assert!(
        (x - 1180.0).abs() < 1.0 && (y - 178.0).abs() < 1.0,
        "Nacht wie im Vorbild: {x} {y}"
    );
}

#[test]
fn farbreihen_verteilen_sich_gleichmaessig() {
    let r = ramp("#000000 #ffffff").expect("Reihe");
    assert_eq!((r[0], r[5]), ([0.0; 3], [1.0; 3]));
    assert!((r[1][0] - 0.2).abs() < 1e-6);
    assert!(ramp("").is_err() && ramp("rot").is_err());
}

#[test]
fn fehlende_tafel_ist_ein_fehler() {
    let raw = raw(FILE).replacen("\"night\"", "\"nacht\"", 1);
    let e = load(&raw).expect_err("Tafel fehlt").to_string();
    assert!(e.contains("nacht"), "{e}");
}
