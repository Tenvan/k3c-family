//! B-1459: Tastatur ohne Platz und Gamepad am selben Cheat-Menü.

use super::{
    Action::{Back, Cheats, Confirm, Down, Right},
    KEYS1, PAD1, frame, input, overlay, press, seat, update,
};
use crate::view::input::Action;

/// B-1459: Die Tastatur ohne Platz bedient das offene Menü neben dem Gamepad, beide zugleich.
#[test]
fn tastatur_und_gamepad_bedienen_zugleich() {
    let f = frame(vec![seat(0, PAD1)]);
    let acts = |keys: &[Action], open| {
        let i = input(vec![press(PAD1, &[Down]), press(KEYS1, keys)]);
        crate::devtools::cheats::actions_of(&i, &f.seats, &f.seats[0], open)
    };
    assert_eq!(acts(&[Right, Confirm], true), vec![Down, Right, Confirm]);
    assert_eq!(acts(&[Right], false), vec![Down], "zu: die Tastatur lenkt nicht mit");
    assert_eq!(acts(&[Cheats], false), vec![Down, Cheats]);
}

/// B-1459: Solange der Ersatz-Spieler im Menü ist, zählt die Tastatur ohne Platz nicht für Beitritt und Pause.
#[test]
fn offenes_menue_verbraucht_die_geraete_ohne_platz() {
    let o = overlay();
    let f = frame(vec![seat(0, PAD1)]);
    let step = |keys: &[Action]| update(&mut o.borrow_mut(), &input(vec![press(KEYS1, keys)]), &f, None);
    assert!(step(&[Cheats]).seatless, "beim Öffnen");
    assert!(step(&[Confirm]).seatless, "offen");
    assert!(step(&[Back]).seatless, "beim Schließen");
    assert!(!step(&[Confirm]).seatless, "zu: Bestätigen tritt wieder bei");
}
