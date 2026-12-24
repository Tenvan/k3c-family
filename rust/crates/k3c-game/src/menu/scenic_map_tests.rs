//! Inselkarte: Zeichen stehen an ihrem Ort und bleiben auf der Karte, beide Könige sind zu unterscheiden.

use k3c_platform::NullCanvas;

use super::*;

const fn king(index: i64, own: bool) -> IsleSign {
    IsleSign::King {
        index,
        own,
        down: false,
    }
}

#[test]
fn lage_ueber_die_breite() {
    let at = |p| map_x(p, 170.0, 1580.0, 1.0);
    assert_eq!([at(0.0), at(0.5), at(1.0)], [210.0, 960.0, 1710.0]);
    assert_eq!((at(-1.0), at(2.0)), (at(0.0), at(1.0)), "nichts steht neben der Karte");
}

#[test]
fn koenige_blau_und_weinrot() {
    assert_eq!(
        (look(king(0, true)).0, look(king(1, false)).0),
        ("koenig-blau", "koenig-rot")
    );
    assert!(look(king(0, true)).1 > look(king(0, false)).1, "der eigene ist größer");
}

/// Ohne gemalte Blätter stehen Krone und Rauten für die Zeichen.
#[test]
fn ohne_blaetter_gilt_die_form() {
    let mut c = NullCanvas::default();
    let marks = [IsleSign::Castle, IsleSign::Enemy, king(0, true)].map(|sign| IsleMark { sign, pos: 0.5 });
    let p = Painter::new(None, None);
    p.isle_map(&mut c, &marks, (170.0, 200.0, 1580.0), 1.0, 1.0);
    assert!(c.shapes >= 3 && c.sprites == 0);
}
