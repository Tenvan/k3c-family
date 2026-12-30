//! B-1333: Begleiter kommen und gehen mitten im Spiel, Eingaben, Spielstand; die Bildhälften bleiben zwei.
use std::collections::BTreeMap;

use k3c_sim::companion::{CompanionCommand, find};

use super::super::save_testutil::{drop_device, saved};
use super::super::testutil::{TestManager, create_room, manager, peer, rm, ticks};
use super::super::{Options, Room};
use crate::fehler::Fehler;

/// Raum mit zwei Monarchen (Slots 0 und 1) an einem Gerät.
fn couch() -> (TestManager, String) {
    let (mut m, _) = manager();
    let (code, _) = create_room(&mut m, "pc", 1, "couch", 0, &[0, 1]);
    (m, code)
}

fn join(m: &mut TestManager, code: &str, slot: i64) -> Result<i64, Fehler> {
    m.with_room(code, |r, env| r.join_companion(env, "pc", 1, slot))
        .expect("Raum")
}

fn input(r: &mut Room, slot: i64, cmd: CompanionCommand) -> Result<(), Fehler> {
    r.companion_input("pc", 1, &BTreeMap::from([(slot, cmd)]))
}

fn swap() -> CompanionCommand {
    CompanionCommand {
        swap: true,
        ..CompanionCommand::default()
    }
}

/// AC-02: Mit drei und vier Controllern bleibt es bei zwei Plätzen, also zwei Bildhälften.
#[test]
fn drei_und_vier_controller_zwei_bildhaelften() {
    let (mut m, code) = couch();
    for (slot, index) in [(2, 2), (3, 3)] {
        assert_eq!(join(&mut m, &code, slot), Ok(index));
        ticks(&mut m, &code, 2);
        let r = rm(&mut m, &code);
        assert_eq!((r.seats("pc").len(), r.monarchs.len(), r.isl.player_count()), (2, 2, 2));
    }
    let r = rm(&mut m, &code);
    assert_eq!(
        r.add_slot("pc", 1, 2),
        Err(Fehler::BadRequest),
        "der Slot spielt schon als Begleiter"
    );
    assert_eq!(
        join(&mut m, &code, 0),
        Err(Fehler::BadRequest),
        "der Slot ist ein Monarch"
    );
}

/// AC-01 im Raum: Die Eingabe des dritten Controllers wechselt den Monarchen; pausiert zählt sie nicht.
#[test]
fn eigene_eingabe_wechselt_den_monarchen() {
    let (mut m, code) = couch();
    join(&mut m, &code, 2).expect("Begleiter");
    let r = rm(&mut m, &code);
    let lord = find(&r.isl, 2).expect("da").1.lord;
    assert_eq!(input(r, 3, swap()), Err(Fehler::BadRequest), "fremder Slot");
    input(r, 2, swap()).expect("Eingabe");
    ticks(&mut m, &code, 1);
    let r = rm(&mut m, &code);
    assert_eq!(find(&r.isl, 2).expect("da").1.lord, 1 - lord);
}

#[test]
fn gehen_macht_den_platz_frei() {
    let (mut m, code) = couch();
    join(&mut m, &code, 2).expect("Begleiter");
    let left = m.with_room(&code, |r, env| r.leave_companion(env, "pc", 1, 2));
    assert_eq!(left, Some(Ok(())));
    let r = rm(&mut m, &code);
    assert!(r.companions.is_empty() && find(&r.isl, 2).is_none());
    assert_eq!(join(&mut m, &code, 3), Ok(2), "der Platz ist wieder frei");
}

/// Abbruch und Laden: Der Beutel bleibt, der Begleiter wartet auf seinen Spieler.
#[test]
fn beutel_uebersteht_abbruch_und_laden() {
    let (mut m, code) = couch();
    join(&mut m, &code, 2).expect("Begleiter");
    let r = rm(&mut m, &code);
    for w in &mut r.isl.stages {
        w.companions.list.iter_mut().for_each(|c| c.gold = 6);
    }
    drop_device(&mut m, &code, "pc", 1);
    let r = rm(&mut m, &code);
    assert!(r.companions.is_empty() && find(&r.isl, 2).is_some_and(|(_, c)| c.free));
    assert_eq!(saved(&m, "couch").companions[0].gold, 6);
    m.rooms.clear();
    let (p, _i) = peer(1);
    let code = m
        .create("pc", p, "couch", false, 0, &[0, 1], Options::default())
        .expect("laden");
    assert_eq!(join(&mut m, &code, 2), Ok(2));
    let r = rm(&mut m, &code);
    assert_eq!(find(&r.isl, 2).map(|(_, c)| (c.gold, c.free)), Some((6, false)));
}

/// Fehlt nur ein Controller, wartet nur sein Begleiter; der andere spielt weiter, der Wartende kommt mit Beutel zurück.
#[test]
fn einer_wartet_auf_seinen_controller() {
    let (mut m, code) = couch();
    for slot in [2, 3] {
        assert_eq!(join(&mut m, &code, slot), Ok(slot));
    }
    for w in &mut rm(&mut m, &code).isl.stages {
        w.companions.list.iter_mut().for_each(|c| c.gold = 6);
    }
    let rest = |m: &mut TestManager, conn: u64| {
        m.with_room(&code, |r, env| r.rest_companion(env, "pc", conn, 2))
            .expect("Raum")
    };
    assert_eq!(rest(&mut m, 9), Err(Fehler::BadRequest), "fremde Verbindung");
    assert_eq!(rest(&mut m, 1), Ok(()));
    assert_eq!(rest(&mut m, 1), Err(Fehler::BadRequest), "wartet schon");
    let r = rm(&mut m, &code);
    let state = |r: &Room, i: i64| find(&r.isl, i).map(|(_, c)| (c.gold, c.free));
    assert_eq!((state(r, 2), state(r, 3)), (Some((6, true)), Some((6, false))));
    assert_eq!(input(r, 2, swap()), Err(Fehler::BadRequest));
    assert_eq!(input(r, 3, swap()), Ok(()));
    assert_eq!(join(&mut m, &code, 2), Ok(2));
    assert_eq!(state(rm(&mut m, &code), 2), Some((6, false)));
}

/// Lädt den Raum „couch“ neu; ein Begleiter mit 6 Münzen ruht darin.
fn loaded(slots: &[i64]) -> (TestManager, String) {
    let (mut m, code) = couch();
    join(&mut m, &code, 2).expect("Begleiter");
    for w in &mut rm(&mut m, &code).isl.stages {
        w.companions.list.iter_mut().for_each(|c| c.gold = 6);
    }
    drop_device(&mut m, &code, "pc", 1);
    m.rooms.clear();
    let (p, _i) = peer(1);
    let code = m
        .create("pc", p, "couch", false, 0, slots, Options::default())
        .expect("laden");
    (m, code)
}

/// Ein ruhender Begleiter behält seinen Index: Kein Monarch bekommt ihn, weder dazugeholt noch über ein zweites Gerät.
#[test]
fn ruhender_begleiter_behaelt_seinen_index() {
    let (mut m, code) = loaded(&[0, 1]);
    let r = rm(&mut m, &code);
    assert_eq!(r.add_slot("pc", 1, 2), Err(Fehler::RoomFull));
    let (p, _i) = peer(2);
    let second = m
        .with_room(&code, |r, env| r.join(env, "handy", p, &[0]))
        .expect("Raum");
    assert_eq!(second, Err(Fehler::RoomFull));
    assert_eq!(rm(&mut m, &code).monarchs.len(), 2);
    assert_eq!(join(&mut m, &code, 2), Ok(2));
    let r = rm(&mut m, &code);
    assert_eq!(find(&r.isl, 2).map(|(_, c)| c.gold), Some(6));
}

/// Der freie zweite Monarch bleibt trotz ruhendem Begleiter spielbar.
#[test]
fn der_zweite_monarch_kommt_trotzdem() {
    let (mut m, code) = loaded(&[0]);
    assert_eq!(rm(&mut m, &code).add_slot("pc", 1, 1), Ok(()));
}

/// Verbindet sich das Gerät neu, bekommt kein Monarch den Slot eines Begleiters.
#[test]
fn der_slot_eines_begleiters_wird_kein_monarch() {
    let (mut m, code) = couch();
    join(&mut m, &code, 2).expect("Begleiter");
    let (p, _i) = peer(2);
    let again = m
        .with_room(&code, |r, env| r.join(env, "pc", p, &[0, 2]))
        .expect("Raum");
    assert_eq!(again, Err(Fehler::BadRequest));
    let r = rm(&mut m, &code);
    assert!(r.own("pc", 1) && r.companion_of("pc", 2) == Some(2));
}

/// Index 2 gehört schon einem Monarchen: Der Begleiter nimmt 3.
#[test]
fn ist_index_zwei_belegt_nimmt_er_drei() {
    let (mut m, code) = couch();
    assert_eq!(rm(&mut m, &code).add_slot("pc", 1, 2), Ok(()));
    assert_eq!(join(&mut m, &code, 3), Ok(3));
}
