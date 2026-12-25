//! Tests der Fahrzeit gegen das echte `data/`.

use super::datafile::read_in;
use super::testutil::real_data;
use super::voyage::{SECONDS, parse_voyage, voyage_seconds};

/// GS2.4: Die Fahrzeit steht in data/native.json › voyage; Datei und Standard im Code sind gleich.
#[test]
fn voyage_wie_daten() {
    let raw = read_in(&real_data(), "native.json").unwrap();
    assert_eq!(parse_voyage(&raw), Ok(SECONDS));
    assert_eq!(voyage_seconds(), SECONDS);
}

/// Ohne Wert gilt der Standard; ein unzulässiger Wert und kaputtes JSON sind ein Fehler.
#[test]
fn parse_voyage_faelle() {
    assert_eq!(parse_voyage(br#"{"stepBudgetMs": 4}"#), Ok(SECONDS));
    assert_eq!(parse_voyage(br#"{"voyage": {"arcPx": 1}}"#), Ok(SECONDS));
    assert_eq!(parse_voyage(br#"{"voyage": {"seconds": 5}}"#), Ok(5.0));
    let e = parse_voyage(br#"{"voyage": {"seconds": 0}}"#).unwrap_err();
    assert!(e.contains("voyage.seconds"), "{e}");
    assert!(parse_voyage(br#"{"voyage": 3"#).is_err());
}
