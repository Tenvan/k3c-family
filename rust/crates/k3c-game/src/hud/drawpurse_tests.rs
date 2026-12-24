//! Beutel: Flug höchstens so weit wie erlaubt, der Verlauf hellt auf, ohne überzulaufen.

use super::*;

#[test]
fn flug_bleibt_klein() {
    let (x, y) = origin(Some((960.0, 600.0)), (70.0, 40.0), 1.0);
    assert!((x.hypot(y) - FAR).abs() < 1e-9 && x > 0.0 && y > 0.0, "{x} {y}");
    let near = origin(Some((170.0, 140.0)), (70.0, 40.0), 0.5);
    assert_eq!(near, (200.0, 200.0), "in Pixeln bei 1080 Zeilen");
}

/// Alle zwölf Bilder kommen vor, die Kante (Bild 6) kürzer als das Gesicht (Bild 0).
#[test]
fn drehung_zeigt_das_gesicht() {
    let mut seen = [0; 12];
    for i in 0..1200 {
        seen[face(f64::from(i) / 1200.0) as usize] += 1;
    }
    assert!(seen.iter().all(|n| *n > 0) && seen[0] > 2 * seen[6], "{seen:?}");
}

#[test]
fn verlauf_hellt_auf() {
    assert_eq!(lift(GILT, 0.0), GILT);
    assert_eq!(lift(GILT, 1.0), [0xff_ffff; 6]);
}
