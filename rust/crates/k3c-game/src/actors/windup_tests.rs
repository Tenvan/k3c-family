//! Gestrecktes Ausholen: bei `until` steht die Bewegung im Treffermoment, danach läuft sie im eigenen Takt.

use super::Wind;

#[test]
fn zeit_im_blatt() {
    let slow = Wind {
        start: 0.0,
        until: 0.7,
        hit: 0.4,
    };
    assert!(slow.at(0.0).abs() < 1e-12 && (slow.at(0.35) - 0.2).abs() < 1e-12);
    assert!((slow.at(0.7) - 0.4).abs() < 1e-12 && (slow.at(0.9) - 0.6).abs() < 1e-12);
    // Kurze Ausholzeit: Das Blatt beginnt weiter hinten, im eigenen Takt
    let short = Wind {
        start: 0.0,
        until: 0.2,
        hit: 0.5,
    };
    assert!((short.at(0.0) - 0.3).abs() < 1e-12 && (short.at(0.2) - 0.5).abs() < 1e-12);
    let now = Wind {
        start: 0.0,
        until: 0.0,
        hit: 0.5,
    };
    assert!((now.at(0.0) - 0.5).abs() < 1e-12);
}
