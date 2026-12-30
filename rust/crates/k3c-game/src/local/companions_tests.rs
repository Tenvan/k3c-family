//! B-1333 auf Spiel-Ebene: Session mit echter Insel, gelesen wird nur der Frame, wie ihn die Darstellung sieht.

use super::super::testutil::{TWO_DEVICES, TempDir, test_session};
use super::*;
use crate::game::sim::Sim as _;
use crate::view::cell::Cell;
use crate::view::frame::Frame;
use crate::view::input::DeviceKind;
use crate::view::session::{NewGame, Session as _};

const PAD3: DeviceID = DeviceID::new(DeviceKind::Gamepad, 2);
const PAD4: DeviceID = DeviceID::new(DeviceKind::Gamepad, 3);
const PAD5: DeviceID = DeviceID::new(DeviceKind::Gamepad, 4);

/// Ein Spiel mit `n` Monarchen; der zweite steht 60 Units neben dem ersten.
fn game(dir: &TempDir, n: usize) -> Session {
    let mut s = test_session(dir);
    let g = NewGame {
        name: "begleiter".into(),
        devices: TWO_DEVICES[..n].to_vec(),
        ..NewGame::default()
    };
    s.new_game(g).expect("neues Spiel");
    s.with_room(|r, _| {
        let w = &mut r.isl.stages[0];
        k3c_sim::island::founding::found(w);
        w.enemies.clear();
        let hub = w.hub_x;
        for p in &mut w.players {
            (p.x, p.gold) = (hub + if p.index == 0 { -30.0 } else { 30.0 }, 20);
        }
    });
    s.step();
    s
}

fn run(s: &mut Session, index: i64, c: Command, ticks: usize) -> Frame {
    let mut f = Frame::default();
    for _ in 0..ticks {
        s.command_companion(index, c).expect("Befehl");
        f = s.step();
    }
    f
}

/// Spieler-Indizes der Begleiter in der Bildhälfte von Spieler `player`.
fn half(f: &Frame, player: i64) -> Vec<i64> {
    let c = Cell {
        player,
        ..Cell::default()
    };
    f.own_companions(&c).map(|b| b.index).collect()
}

const SWAP: Command = Command {
    move_: 0.0,
    sprint: false,
    pay: false,
    attack: false,
    skill: 2,
    swap: true,
};

#[test]
fn ac01_nach_dem_wechsel_steht_er_in_der_anderen_haelfte() {
    let dir = TempDir::new();
    let mut s = game(&dir, 2);
    assert_eq!(s.join_companion(PAD3).expect("Beitritt"), 2);
    let f = run(&mut s, 2, Command::default(), 120);
    let from = usize::from(half(&f, 1) == [2]);
    assert_eq!((half(&f, from as i64), half(&f, 1 - from as i64)), (vec![2], vec![]));
    let f = run(&mut s, 2, SWAP, 3);
    assert_eq!((half(&f, from as i64), half(&f, 1 - from as i64)), (vec![], vec![2]));
    // Halten zählt nicht als neuer Druck
    let f = run(&mut s, 2, SWAP, 150);
    assert_eq!(half(&f, 1 - from as i64), [2]);
}

#[test]
fn ac02_drei_und_vier_controller_zwei_plaetze() {
    let dir = TempDir::new();
    let mut s = game(&dir, 2);
    for (d, index) in [(PAD3, 2), (PAD4, 3)] {
        assert_eq!(s.join_companion(d).expect("Beitritt"), index);
        let f = s.step();
        assert_eq!(f.seats.len(), 2, "ein Begleiter bekommt keine Bildhälfte");
        assert_eq!(f.companions.len() as i64, index - 1);
    }
    assert!(s.join_companion(PAD5).is_err(), "ein fünfter Spieler hat keinen Platz");
    assert!(
        s.join_companion(TWO_DEVICES[0]).is_err(),
        "das Gerät führt schon einen Monarchen"
    );
    assert_eq!(s.join_companion(PAD4).expect("schon dabei"), 3);
}

#[test]
fn ac04_ueber_der_grenze_landet_er_beim_anderen_monarchen() {
    let dir = TempDir::new();
    let mut s = game(&dir, 2);
    s.join_companion(PAD3).expect("Beitritt");
    let f = run(&mut s, 2, Command::default(), 120);
    let lord = f.stages[0].world.as_ref().expect("Welt").companions.list[0].lord;
    // Weg vom anderen Monarchen: Monarch 0 steht links, 1 rechts
    let go = Command {
        move_: if lord == 0 { -1.0 } else { 1.0 },
        sprint: true,
        ..Command::default()
    };
    let mut ids = Vec::new();
    for _ in 0..450 {
        let f = run(&mut s, 2, go, 1);
        let b = f.stages[0].world.as_ref().expect("Welt").companions.list[0].clone();
        ids.push(b.id);
        if b.lord != lord {
            assert_eq!(half(&f, 1 - lord), [2], "in der anderen Hälfte");
            assert!(
                ids.first() != ids.last(),
                "neue ID: Die Anzeige gleitet nicht über die Karte"
            );
            return;
        }
    }
    panic!("kein Sprung an der Grenze");
}

#[test]
fn ohne_controller_wartet_er_unsichtbar_und_behaelt_den_beutel() {
    let dir = TempDir::new();
    let mut s = game(&dir, 2);
    s.join_companion(PAD3).expect("Beitritt");
    s.with_room(|r, _| {
        for w in &mut r.isl.stages {
            w.companions.list.iter_mut().for_each(|c| c.gold = 7);
        }
    });
    s.rest_companion(2);
    let f = s.step();
    assert!(half(&f, 0).is_empty() && half(&f, 1).is_empty(), "unsichtbar");
    assert!(f.companions[0].lost && s.command_companion(2, SWAP).is_err());
    assert_eq!(s.join_companion(PAD5).expect("neuer Controller"), 2);
    let f = s.step();
    let world = f.stages[0].world.as_ref().expect("Welt");
    assert_eq!(world.companions.list[0].gold, 7);
    assert!(!f.companions[0].lost && f.companions[0].device == PAD5);
}

#[test]
fn das_geraet_eines_begleiters_wird_nie_ein_monarch() {
    let dir = TempDir::new();
    let mut s = game(&dir, 2);
    s.join_companion(PAD3).expect("Beitritt");
    let err = s.rebind(1, PAD3).expect_err("steuert schon einen Begleiter");
    assert_eq!(err.to_string(), "pad3 steuert schon Spieler 3");
    assert_eq!(s.step().seat(1).expect("Platz 2").device, TWO_DEVICES[1]);
    s.leave(1).expect("Platz 2 frei");
    assert!(s.join(PAD3).is_err(), "auch nicht als neuer Monarch");
    s.join(TWO_DEVICES[1]).expect("wieder da");
    // wartet der Begleiter, ist sein altes Gerät frei
    s.rest_companion(2);
    s.rebind(1, PAD3).expect("freies Gerät");
}

#[test]
fn ruht_einer_bleibt_der_andere() {
    let dir = TempDir::new();
    let mut s = game(&dir, 1);
    s.join_companion(PAD3).expect("Beitritt");
    s.join_companion(PAD4).expect("Beitritt");
    s.rest_companion(2);
    let f = run(&mut s, 3, Command::default(), 2);
    assert_eq!(half(&f, 0), [3]);
    s.leave_companion(3).expect("Abmelden");
    let f = s.step();
    assert!(half(&f, 0).is_empty());
    assert_eq!(f.companions.len(), 1, "nur der Wartende hat noch einen Platz");
    assert_eq!(f.companions[0].index, 2);
}

#[test]
fn mit_einem_monarchen_meldet_der_wechsel_dass_keiner_da_ist() {
    let dir = TempDir::new();
    let mut s = game(&dir, 1);
    s.join_companion(PAD3).expect("Beitritt");
    let f = run(&mut s, 2, SWAP, 1);
    let e = f.events.iter().find(|e| e.type_() == "companionSwapDenied");
    assert_eq!(e.expect("Meldung").data["reason"], "alone");
    assert_eq!(half(&f, 0), [2]);
}
