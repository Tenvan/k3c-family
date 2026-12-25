//! Fassungen eines Klangs am Gerät: reihum, je Grund-Klang gezählt, mit dem Grund-Klang als Ersatz (B-1386).

use std::cell::{Cell, RefCell};
use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_platform::SoundId;

use super::mix::{Mix, Request};
use super::output::{Device, MAX_VOICES, Output};
use super::register::Register;
use super::takes::Takes;
use super::testutil::{FakeState, fake_device, real_register};

const POINTER: &str = "sfx:uiSelect";

fn slots(names: &[&str]) -> BTreeMap<String, String> {
    names
        .iter()
        .map(|s| ((*s).to_string(), "fehlt.ogg".to_string()))
        .collect()
}

/// Gerät mit den Slots `names`; geladen sind die aus `there`, ihr Klang ist die Nummer der Stelle.
fn device(name: &str, names: &[&str], there: &[&str]) -> (Device, Rc<RefCell<FakeState>>) {
    let reg = Register {
        effects: slots(names),
        ..Register::default()
    };
    let st = Rc::new(RefCell::new(FakeState::default()));
    let mut d = fake_device(name, reg, &st, &Rc::new(Cell::new(0)));
    d.apply(&play("sfx:leer"));
    let bank = d.bank.as_mut().expect("Bank geladen");
    for (i, slot) in names.iter().enumerate().filter(|(_, s)| there.contains(s)) {
        bank.singles
            .insert((*slot).to_string(), SoundId(u32::try_from(i).expect("klein")));
    }
    (d, st)
}

fn play(slot: &'static str) -> Mix {
    Mix {
        effect_bus: 1.0,
        effects: vec![Request {
            slot: slot.into(),
            gain: 1.0,
            ..Request::default()
        }],
        ..Mix::default()
    }
}

/// Spielt `slot` `n`-mal nacheinander, jedes Mal zu Ende; liefert die Klänge.
fn in_turn(d: &mut Device, st: &Rc<RefCell<FakeState>>, slot: &'static str, n: usize) -> Vec<u32> {
    let from = st.borrow().players.len();
    for _ in 0..n {
        d.apply(&play(slot));
        for p in &mut st.borrow_mut().players {
            p.err = true; // zu Ende gespielt
        }
    }
    st.borrow().players[from..].iter().map(|p| p.sound).collect()
}

// Reihum ohne Zufall, jeder Klang für sich; ein Name mit Doppelpunkt ohne Nummer ist keine Fassung.
#[test]
fn versions_take_turns() {
    let all = [
        POINTER,
        "sfx:uiSelect:2",
        "sfx:uiSelect:3",
        "sfx:coin",
        "sfx:coin:2",
        "sfx:coin:tief",
    ];
    let (mut d, st) = device("reihum", &all, &all);
    assert_eq!(in_turn(&mut d, &st, POINTER, 4), [0, 1, 2, 0]);
    assert_eq!(in_turn(&mut d, &st, "sfx:coin", 3), [3, 4, 3]);
    assert_eq!(
        in_turn(&mut d, &st, POINTER, 2),
        [1, 2],
        "Münzen verstellen den Zeiger nicht"
    );
}

// Fehlt die Datei oder der Slot einer Fassung, spielt an ihrer Stelle der Grund-Klang; ohne Fassungen immer er.
#[test]
fn a_missing_version_plays_the_base_sound() {
    let gap = [POINTER, "sfx:uiSelect:2", "sfx:uiSelect:4", "sfx:kill"];
    let (mut d, st) = device("luecke", &gap, &[POINTER, "sfx:uiSelect:4", "sfx:kill"]);
    assert_eq!(in_turn(&mut d, &st, POINTER, 5), [0, 0, 0, 2, 0]);
    assert_eq!(in_turn(&mut d, &st, "sfx:kill", 2), [3, 3]);
}

// Die Stimmenzahl zählt je Grund-Klang: Fünf Fassungen klingen nicht fünfmal so oft. Wer abgewiesen ist, bleibt an der Reihe.
#[test]
fn voices_are_counted_per_base_sound() {
    let all = [
        POINTER,
        "sfx:uiSelect:2",
        "sfx:uiSelect:3",
        "sfx:uiSelect:4",
        "sfx:uiSelect:5",
    ];
    let (mut d, st) = device("stimmen", &all, &all);
    for _ in 0..12 {
        d.apply(&play(POINTER));
    }
    let sounds: Vec<u32> = st.borrow().players.iter().map(|p| p.sound).collect();
    assert_eq!(sounds, [0, 1, 2, 3]);
    assert_eq!(sounds.len(), MAX_VOICES);
    st.borrow_mut().players[0].err = true;
    d.apply(&play(POINTER));
    assert_eq!(st.borrow().players[4].sound, 4);
}

// Die Fassungen im echten Register: Zeiger fünf, Münze drei, sonst keine. Die Ankunft je Ebene ist keine Fassung.
#[test]
fn the_register_names_five_pointers_and_three_coins() {
    let mut takes = Takes::new(&real_register().effects);
    let mut round = |slot: &str, n: usize| {
        let mut out = Vec::new();
        for _ in 0..n {
            out.push(takes.due(slot).to_string());
            takes.played(slot);
        }
        out
    };
    assert_eq!(
        round(POINTER, 6),
        [
            POINTER,
            "sfx:uiSelect:2",
            "sfx:uiSelect:3",
            "sfx:uiSelect:4",
            "sfx:uiSelect:5",
            POINTER
        ]
    );
    assert_eq!(
        round("sfx:coin", 4),
        ["sfx:coin", "sfx:coin:2", "sfx:coin:3", "sfx:coin"]
    );
    assert_eq!(round("sfx:arrived", 2), ["sfx:arrived"; 2]);
}

// Wer kurz nach „Weiter“ wieder pausiert, hört den Klang zu Ende; er steht nicht mit dem Spiel und klingt später nach.
#[test]
fn menu_sounds_do_not_wait_for_the_end_of_the_pause() {
    let all = ["sfx:uiResume", "sfx:strike"];
    let (mut d, st) = device("pausenklang", &all, &all);
    for slot in all {
        d.apply(&play(slot));
    }
    let mut m = play("sfx:leer");
    m.paused = true;
    d.apply(&m);
    let held: Vec<bool> = st.borrow().players.iter().map(|p| p.held).collect();
    assert_eq!(held, [false, true], "nur der Schlag hält an");
}
