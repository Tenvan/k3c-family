//! Wer auf welchem Blatt sitzt.

use super::*;

/// B-1589: Der zweite Spieler ist die Königin, mit der Einstellung der erste.
#[test]
fn der_zweite_spieler_ist_die_koenigin() {
    use Monarch::{King, Queen};
    assert_eq!([0, 1].map(|i| Monarch::of(i, false)), [King, Queen]);
    assert_eq!([0, 1].map(|i| Monarch::of(i, true)), [Queen, King]);
    assert_eq!(Queen.sheet("camel"), Some("figuren/monarchin-kamel"));
    assert_eq!(King.sheet("camel"), Some("figuren/monarch-kamel"));
    assert_eq!(Queen.sheet("besen"), None);
    for s in rider_sheets() {
        assert_eq!(Monarch::on(s) == Queen, s.contains("monarchin"), "{s}");
    }
}

/// Der Arm der Gesten kommt mit seinem Monarchen, die Glut mit dem Höllenhund.
#[test]
fn was_mit_einem_reiter_laedt() {
    let of = |s: &str| trail_of(s).collect::<Vec<_>>();
    assert_eq!(of(HORSE), ["figuren/gesten"]);
    assert_eq!(of("figuren/monarchin-wolf"), ["figuren/gesten-monarchin"]);
    assert_eq!(of("figuren/monarchin-hoellenhund").len(), 3);
}

#[test]
fn monarchen_jeder_welt_kommen_mit_ihrem_spieler() {
    for id in [
        "figuren/monarch",
        "figuren/nil-monarchin-elefant",
        "figuren/sengoku-gesten",
    ] {
        assert!(of_monarch(id) && on_demand(id), "{id}");
    }
    for id in ["figuren/priesterin", "gegner/monarch", "objekte/gesten"] {
        assert!(!of_monarch(id), "{id}");
    }
}
