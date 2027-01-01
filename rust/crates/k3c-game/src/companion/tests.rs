//! Bewegungen, Zeilen und Hinweise der Begleiter.

use std::rc::Rc;
use std::sync::Arc;

use k3c_sim::companion::{Companion, FIRST_INDEX};
use k3c_sim::state::{Player, World};
use serde_json::{Value, json};

use super::figure::{BUILD, DAZED, HEAL, IDLE, Mime, RUN, SHOT, STRIKE, STROLL, TROT};
use super::notes::invites;
use super::panel::lines;
use super::texts::Text;
use super::*;
use crate::view::companion::CompanionSeat;
use crate::view::frame::{Event, Seat, Stage};
use crate::view::input::{DeviceID, DeviceKind};

const PAD: DeviceID = DeviceID::new(DeviceKind::Gamepad, 3);

fn event(data: Value) -> Event {
    Event {
        stage: 0,
        tick: 1,
        data: data.as_object().expect("Objekt").clone().into_iter().collect(),
    }
}

fn helper() -> Companion {
    Companion {
        id: 9,
        index: FIRST_INDEX,
        x: 20.0,
        ..Companion::default()
    }
}

/// Bewegung nach einem Takt mit dem Ereignis `e` (falls eines) aus dem Stand.
fn after(c: &Companion, e: Option<Value>) -> Mime {
    let mut m = Mime::default();
    let mut f = Frame::default();
    m.listen(None, &helper(), (0, &f));
    f.clock = 1.0;
    f.events = e.map(event).into_iter().collect();
    m.listen(None, c, (0, &f));
    m
}

#[test]
fn tempo_waehlt_die_gangart() {
    for (vx, want) in [(0.0, IDLE), (-1.5, STROLL), (5.5, TROT), (-9.9, RUN)] {
        assert_eq!(after(&Companion { vx, ..helper() }, None).anim, want, "{vx}");
    }
}

#[test]
fn ereignisse_und_zustand_waehlen_die_tat() {
    let own = helper();
    let of = |e: Value| after(&own, Some(e)).anim;
    assert_eq!(of(json!({"type": "strike", "from": 9, "x": 21.0})), STRIKE);
    assert_eq!(of(json!({"type": "arrow", "from": 9, "x": 20.0})), SHOT);
    assert_eq!(of(json!({"type": "companionHeal", "companion": 2, "x": 20.0})), HEAL);
    assert_eq!(
        of(json!({"type": "strike", "from": 8, "x": 21.0})),
        IDLE,
        "ein anderer schlägt"
    );
    assert_eq!(of(json!({"type": "companionHeal", "companion": 3, "x": 20.0})), IDLE);
    let builds = Companion {
        building: Some(4),
        ..helper()
    };
    assert_eq!(after(&builds, None).anim, BUILD);
    let dazed = Companion {
        dazed_for: 1.0,
        vx: 5.5,
        ..builds
    };
    assert_eq!(after(&dazed, Some(json!({"type": "strike", "from": 9}))).anim, DAZED);
}

#[test]
fn der_schlag_endet_und_im_laufen_frueher() {
    let blow = json!({"type": "strike", "from": 9, "x": 21.0});
    for (vx, clock, want) in [(0.0, 1.3, STRIKE), (0.0, 2.0, IDLE), (5.5, 1.35, TROT)] {
        let c = Companion { vx, ..helper() };
        let mut m = after(&c, Some(blow.clone()));
        let f = Frame {
            clock,
            ..Frame::default()
        };
        m.listen(None, &c, (0, &f));
        assert_eq!(m.anim, want, "Tempo {vx} bei {clock}");
    }
}

/// Zwei Monarchen; beide Begleiter beim ersten.
fn frame(seats: i64) -> Frame {
    let raw = include_str!("../../../../../data/companion.json");
    let mut w = World {
        players: (0..2)
            .map(|index| Player {
                index,
                ..Player::default()
            })
            .collect(),
        ..World::default()
    };
    w.companions.cfg = Some(Arc::new(k3c_data::companion::load(raw).expect("Werte")));
    let first = Companion {
        gold: 20,
        heal_cooldown: 4.0,
        can_swap: seats > 1,
        ..helper()
    };
    let second = Companion {
        index: FIRST_INDEX + 1,
        swap_wait: 3.0,
        can_swap: seats > 1,
        ..helper()
    };
    w.companions.list = vec![first, second];
    let seat = |player| Seat {
        player,
        monarch: player,
        ..Seat::default()
    };
    Frame {
        seats: (0..seats).map(seat).collect(),
        stages: vec![Stage {
            world: Some(Rc::new(w)),
            ..Stage::default()
        }],
        ..Frame::default()
    }
}

fn cell(player: i64) -> Cell {
    Cell {
        player,
        ..Cell::default()
    }
}

#[test]
fn die_anzeige_steht_in_der_haelfte_des_monarchen() {
    let f = frame(2);
    let mine = lines(&f, &cell(0));
    assert_eq!(
        mine.iter().map(|l| (l.index, l.gold)).collect::<Vec<_>>(),
        [(2, 20), (3, 0)]
    );
    assert!((mine[0].full - 1.0).abs() < 1e-9 && (mine[0].heal - 0.5).abs() < 1e-9);
    assert_eq!((mine[0].swap, mine[1].swap), (Some(0.0), Some(1.0)));
    assert!(lines(&f, &cell(1)).is_empty());
    assert_eq!(
        lines(&frame(1), &cell(0))[0].swap,
        None,
        "ohne zweiten Monarchen kein Wechsel"
    );
}

#[test]
fn der_hinweis_nennt_was_noch_geht() {
    let mut f = frame(1);
    assert!(invites(&f).is_empty(), "kein freier Controller");
    f.unseated = vec![DeviceID::default()];
    assert!(invites(&f).is_empty(), "die Tastatur lädt nicht ein");
    f.unseated.push(PAD);
    assert_eq!(invites(&f), [("a", Text::AsMonarch), ("x", Text::AsCompanion)]);
    f.seats = frame(2).seats;
    assert_eq!(invites(&f), [("a", Text::AsCompanion)]);
    let seat = |index| CompanionSeat {
        index,
        device: PAD,
        lost: false,
    };
    f.companions = vec![seat(2), seat(3)];
    assert!(invites(&f).is_empty());
}
