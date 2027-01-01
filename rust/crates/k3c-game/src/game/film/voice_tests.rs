//! B-1520, B-1522: Jeder gesprochene Satz passt in seine Einstellung.

use super::shots::SHOTS;
use crate::audio::testutil::public_dir;
use crate::audio::voice::{all, slot_of};

/// Takte je Sekunde des Films.
const TPS: f64 = 30.0;
/// Takt, in dem die Zeile und mit ihr die Stimme beginnt.
const START: f64 = 25.0;

/// Länge einer Ogg-Datei in Sekunden: die letzte Seite nennt die Zahl der Abtastwerte (44,1 kHz).
fn seconds(file: &str) -> f64 {
    let b = std::fs::read(public_dir().join(file)).expect(file);
    let last = b.windows(4).rposition(|w| w == b"OggS").expect("Ogg-Seite");
    let samples = u64::from_le_bytes(b[last + 6..last + 14].try_into().expect("acht Bytes"));
    samples as f64 / 44_100.0
}

/// Takt, in dem die Aufnahme `file` zu Ende ist, wenn sie im Takt `start` beginnt.
pub fn end_tick(start: f64, file: &str) -> f64 {
    start + seconds(file) * TPS
}

/// Deutsch spricht deutsch, Englisch englisch; der Satz ist zu Ende, bevor die Einstellung endet.
#[test]
fn jeder_satz_klingt_in_seiner_sprache_und_passt() {
    for shot in SHOTS.iter().filter(|s| !s.line[0].is_empty()) {
        for (lang, line) in shot.line.iter().enumerate() {
            let slot = slot_of(line).unwrap_or_else(|| panic!("ohne Aufnahme: {line}"));
            assert_eq!(slot.ends_with("en"), lang == 1, "{line}: {slot}");
            let file = all().find(|v| v.1 == slot).expect("Datei").2;
            let end = end_tick(START, file);
            assert!(
                end <= shot.ticks as f64,
                "{file} endet bei Takt {end:.0} von {}",
                shot.ticks
            );
        }
    }
}
