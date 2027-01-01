//! B-1333: wer mit welcher Taste dazukommt, und dass die Anzeigen mit Spieler 3 und 4 umgehen können.

use std::rc::Rc;
use std::sync::Arc;

use k3c_platform::NullCanvas;
use k3c_sim::companion::{Companion, FIRST_INDEX};
use k3c_sim::state::{Player, World};
use serde_json::json;

use super::super::layout::cells;
use super::super::packages::{Libs, packages};
use super::super::play_testutil::{play_game, press};
use super::super::testutil::{Probe, keys1, pad};
use super::*;
use crate::view::cell::{Cell, rect};
use crate::view::companion::CompanionSeat;
use crate::view::frame::{Event, Frame, Seat, Stage};
use crate::view::input::Command;

const NONE: Command = Command {
    move_: 0.0,
    sprint: false,
    pay: false,
    attack: false,
    skill: 0,
    swap: false,
};
const HIT: Command = Command { attack: true, ..NONE };

fn devices(all: Vec<DeviceInput>) -> Input {
    Input { devices: all }
}

#[test]
fn der_zweite_controller_wird_mit_a_monarch_und_mit_x_begleiter() {
    let (mut g, probe) = play_game(Vec::new());
    g.frame.seats.truncate(1);
    let a = devices(vec![press(keys1(), NONE, &[]), press(pad(3), NONE, &[Action::Confirm])]);
    g.play(&a);
    assert_eq!(*probe.joins.borrow(), [pad(3)]);
    assert!(probe.helpers.borrow().is_empty());

    let (mut g, probe) = play_game(Vec::new());
    g.frame.seats.truncate(1);
    let x = devices(vec![press(keys1(), NONE, &[]), press(pad(3), HIT, &[])]);
    g.play(&x);
    g.play(&x);
    assert_eq!(*probe.helpers.borrow(), [pad(3)], "gehalten zählt einmal");
    assert!(probe.joins.borrow().is_empty());
}

/// Ein Spiel mit Begleiter an `pad(5)`; der Monarch 2 hängt an `pad(2)`.
fn helped(lost: bool) -> (Game, Probe) {
    let (mut g, probe) = play_game(Vec::new());
    g.frame.companions = vec![CompanionSeat {
        index: 2,
        device: pad(5),
        lost,
    }];
    (g, probe)
}

/// Ein Takt: Geräte vergleichen, dann spielen (`paused`: nur vergleichen).
fn beat(g: &mut Game, input: &Input, paused: bool) {
    g.devs.observe(input, &g.frame.seats, &mut g.cues);
    if !paused {
        g.play(input);
    }
}

#[test]
fn zahlt_ein_begleiter_bekommt_er_nicht_den_verwaisten_monarchen() {
    let (mut g, probe) = helped(false);
    let pay = Command { pay: true, ..NONE };
    let keys = || press(keys1(), NONE, &[]);
    beat(
        &mut g,
        &devices(vec![keys(), press(pad(2), NONE, &[]), press(pad(5), NONE, &[])]),
        false,
    );
    beat(
        &mut g,
        &devices(vec![keys(), press(pad(5), pay, &[Action::Confirm])]),
        false,
    );
    assert!(probe.rebinds.borrow().is_empty(), "ein Gerät steuert nur eine Figur");
    // Das Pad des Monarchen kommt zurück (mit neuer ID) und bekommt seinen Monarchen
    beat(
        &mut g,
        &devices(vec![
            keys(),
            press(pad(5), pay, &[Action::Confirm]),
            press(pad(8), NONE, &[]),
        ]),
        false,
    );
    assert_eq!(*probe.rebinds.borrow(), [(1, pad(8))]);
}

#[test]
fn ein_wartender_begleiter_kommt_nur_auf_tastendruck() {
    let all = |c: Command, a: &[Action]| {
        devices(vec![
            press(keys1(), NONE, &[]),
            press(pad(2), NONE, &[]),
            press(pad(9), c, a),
        ])
    };
    let before = devices(vec![press(keys1(), NONE, &[]), press(pad(2), NONE, &[])]);
    for (name, monarchs, c, a, joins, helpers) in [
        ("X", 2, HIT, &[][..], 0, 1),
        ("A mit zwei Monarchen", 2, NONE, &[Action::Confirm][..], 0, 1),
        ("A ohne zweiten Monarchen", 1, NONE, &[Action::Confirm][..], 1, 0),
        ("X ohne zweiten Monarchen", 1, HIT, &[][..], 0, 1),
    ] {
        let (mut g, probe) = helped(true);
        g.frame.seats.truncate(monarchs);
        beat(&mut g, &before, false);
        beat(&mut g, &all(NONE, &[]), false);
        beat(&mut g, &all(NONE, &[]), false);
        assert!(
            probe.helpers.borrow().is_empty(),
            "{name}: angesteckt allein genügt nicht"
        );
        beat(&mut g, &all(c, a), false);
        let got = |v: &[DeviceID]| v.iter().filter(|d| **d == pad(9)).count();
        assert_eq!(
            (got(&probe.joins.borrow()), got(&probe.helpers.borrow())),
            (joins, helpers),
            "{name}"
        );
    }
}

#[test]
fn in_der_pause_angesteckt_bekommt_das_pad_danach_seinen_monarchen() {
    let (mut g, probe) = play_game(Vec::new());
    let keys = || press(keys1(), NONE, &[]);
    let with = || devices(vec![keys(), press(pad(9), NONE, &[])]);
    beat(&mut g, &devices(vec![keys(), press(pad(2), NONE, &[])]), false);
    for paused in [true, true, true, false] {
        assert!(probe.rebinds.borrow().is_empty());
        beat(&mut g, &with(), paused);
    }
    assert_eq!(*probe.rebinds.borrow(), [(1, pad(9))]);
    beat(&mut g, &with(), false);
    assert_eq!(
        probe.rebinds.borrow().len(),
        1,
        "gemerkt nur bis zum ersten Takt im Spiel"
    );
}

#[test]
fn zwei_begleiter_sind_genug() {
    let (mut g, probe) = play_game(Vec::new());
    let seat = |index: i64, n: i64| CompanionSeat {
        index,
        device: pad(n),
        lost: false,
    };
    g.frame.companions = vec![seat(2, 5), seat(3, 6)];
    let all = |d: DeviceID| {
        devices(vec![
            press(keys1(), NONE, &[]),
            press(pad(2), NONE, &[]),
            press(pad(5), NONE, &[]),
            press(pad(6), NONE, &[]),
            press(d, HIT, &[]),
        ])
    };
    g.play(&all(pad(7)));
    assert!(probe.helpers.borrow().is_empty() && probe.joins.borrow().is_empty());
}

fn world() -> World {
    let raw = include_str!("../../../../../data/companion.json");
    let mut w = World {
        width_units: 200.0,
        ..World::default()
    };
    w.players = [40.0, 120.0]
        .into_iter()
        .zip(0..)
        .map(|(x, index)| Player {
            id: index + 1,
            index,
            x,
            ..Player::default()
        })
        .collect();
    w.companions.cfg = Some(Arc::new(k3c_data::companion::load(raw).expect("Werte")));
    let of = |i: i64| Companion {
        id: 70 + i,
        index: FIRST_INDEX + i,
        lord: i,
        x: 44.0 + 80.0 * i as f64,
        gold: 9,
        toss_x: Some(46.0),
        ..Companion::default()
    };
    w.companions.list = vec![of(0), of(1)];
    w
}

/// Alle Ereignisse, in denen Spieler 3 oder 4 vorkommt.
fn events() -> Vec<Event> {
    let mut all = Vec::new();
    for (p, id) in [(2, 70), (3, 71)] {
        for data in [
            json!({"type": "coinGive", "player": p, "x": 44.0, "to": "site"}),
            json!({"type": "coinGive", "player": p, "x": 44.0, "to": "recruit"}),
            json!({"type": "coinPickup", "player": p, "x": 44.0}),
            json!({"type": "coinPickup", "player": p}),
            json!({"type": "coinDrop", "player": p, "x": 44.0}),
            json!({"type": "crownFallen", "player": p}),
            json!({"type": "traded", "player": p, "resource": "wood", "amount": -2, "gold": 4}),
            json!({"type": "hit", "target": "companion", "index": p, "x": 44.0, "damage": 2.0}),
            json!({"type": "strike", "from": id, "x": 45.0, "hit": true}),
            json!({"type": "arrow", "from": id, "x": 44.0, "to": 50.0}),
            json!({"type": "companionArrived", "companion": p, "monarch": 0, "by": "key", "x": 44.0}),
            json!({"type": "companionLeft", "companion": p, "monarch": 1, "x": 90.0}),
            json!({"type": "companionSwapDenied", "companion": p, "reason": "wait", "x": 44.0}),
            json!({"type": "companionHeal", "companion": p, "count": 2, "x": 44.0}),
            json!({"type": "companionDazed", "companion": p, "lost": 3, "x": 44.0}),
        ] {
            all.push(Event {
                stage: 0,
                tick: 1,
                data: data.as_object().expect("Objekt").clone().into_iter().collect(),
            });
        }
    }
    all
}

/// Anzeige, Klang, Chronik und Cheats hören und zeichnen Ereignisse von Spieler 3 und 4 ohne Absturz.
#[test]
fn kein_modul_stuerzt_mit_spieler_drei_und_vier_ab() {
    let mut f = Frame {
        recording: true,
        stages: vec![Stage {
            world: Some(Rc::new(world())),
            ..Stage::default()
        }],
        seats: (0..2)
            .map(|p| Seat {
                player: p,
                monarch: p,
                device: pad(p),
                ..Seat::default()
            })
            .collect(),
        companions: (2..4)
            .map(|index| CompanionSeat {
                index,
                device: pad(index),
                lost: false,
            })
            .collect(),
        unseated: vec![pad(9)],
        ..Frame::default()
    };
    for kind in [CueKind::CompanionJoined, CueKind::CompanionLeft] {
        f.cues.extend((2..4).map(|player| Cue {
            kind,
            player,
            device: pad(player),
            ..Cue::default()
        }));
    }
    let mut all: Vec<Cell> = Vec::new();
    cells(&mut all, rect(0, 0, 1920, 1080), &f);
    f.cells.clone_from(&all);
    let mut parts = packages(&Libs::default(), None);
    let mut dst = NullCanvas::default();
    for t in 1..=3_u32 {
        (f.tick, f.clock) = (u64::from(t), f64::from(t) / 30.0);
        f.events = if t == 1 { events() } else { Vec::new() };
        for p in &mut parts {
            p.drawer_listeners.iter_mut().for_each(|l| l.listen(&f));
            p.listener.iter_mut().for_each(|l| l.listen(&f));
            for c in &all {
                p.drawers.iter().for_each(|d| d.draw(&mut dst, &f, c));
            }
        }
    }
}
