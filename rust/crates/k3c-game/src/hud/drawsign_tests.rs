//! Zeile des Tages und Medaillons: Metall je Tageszeit, die Zeile geht ohne Sprung auf, der Zeiger zeichnet nur bei Restzeit.

use k3c_platform::NullCanvas;

use super::*;

#[test]
fn metall_je_tageszeit() {
    assert_eq!(look_of(Sign::Day).0, GILT);
    assert_eq!((look_of(Sign::Dusk).0, look_of(Sign::Wave).0), (EMBER, EMBER));
    assert_eq!(look_of(Sign::Night).0, SILVER);
    let levels = [
        Sign::Forest,
        Sign::Cave,
        Sign::Mine,
        Sign::Iron,
        Sign::Crystal,
        Sign::Eyes,
    ]
    .map(|s| look_of(s).0);
    for (i, a) in levels.iter().enumerate() {
        assert!(
            *a != GILT && levels.iter().skip(i + 1).all(|b| a != b),
            "jede Ebene hat ihren Ton"
        );
    }
}

#[test]
fn aufgehen_endet_genau_bei_eins() {
    assert!(overshoot(0.0).abs() < 1e-9 && (overshoot(1.0) - 1.0).abs() < 1e-9);
    let mut last = overshoot(0.0);
    for i in 1..=100 {
        let v = overshoot(f64::from(i) / 100.0);
        assert!((v - last).abs() < 0.06 && v < 1.12, "{last} auf {v}");
        last = v;
    }
}

#[test]
fn abdunklung_nur_bei_restzeit() {
    let shapes = |share: f64| {
        let mut c = NullCanvas::default();
        dim(&mut c, (50.0, 50.0), 25.0, share, 1.0);
        c.shapes
    };
    assert_eq!([0.0, 0.5, 1.0].map(shapes), [0, 6, 6], "bereit ohne Schatten");
}
