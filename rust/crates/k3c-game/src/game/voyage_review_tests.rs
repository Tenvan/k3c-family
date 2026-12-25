//! Port von `native/k3c-game/game/voyage_review_test.go`: Fahrt aus tieferer Stufe, Ladefehler und verlorenes Pad.

use k3c_platform::{Frame as Batch, InputState};

use super::*;
use crate::art::packs_testutil::grafik;
use crate::game::testutil::{keys1, pad};
use crate::game::voyage_testutil::{VoyDrawer, deep_harbor, harbor, switched, voy_game, voy_game_painted};
use crate::view::frame::{Cue, CueKind, Frame, Seat};
use crate::view::input::{Action, DeviceID, DeviceInput, Input};

fn advance(g: &mut Game, n: usize) {
    let r = InputState::new();
    for _ in 0..n {
        g.advance(&r);
    }
}

fn travel_ticks() -> usize {
    (voyage_seconds() * TPS as f64) as usize
}

/// GS2.4: Liegt der Hafen nicht in Stufe 0, trägt der Frame des Wechsels neben der neuen Insel (Spieler in Stufe 0) noch
/// den letzten Zustand der verlassenen Stufe 2 der alten Insel samt Wechselpunkt (der Raum schickt erst die alte, dann
/// die neue Insel). Die Fahrt beginnt trotzdem; nur ein Spieler, der weiter am Wechselpunkt steht, heißt „nicht
/// getauscht“.
#[test]
fn voyage_starts_from_deeper_stage() {
    let mut sw = switched("b");
    sw.stages.push(deep_harbor().stages[1].clone()); // veraltete Stufe 2 der alten Insel
    let d = VoyDrawer::new(true);
    let (mut g, _, _) = voy_game(Some(&d), vec![deep_harbor(), sw]);
    advance(&mut g, 2);
    let v = d.last();
    assert!(
        g.voy.on && v.from == "a" && v.to == "b",
        "Wechsel aus Stufe 2: Fahrt {} von {:?} nach {:?}",
        g.voy.on,
        v.from,
        v.to
    );
    let stay = Frame {
        events: switched("b").events,
        ..deep_harbor() // Fehler im Raum: der Spieler steht weiter in Stufe 2 am Wechselpunkt
    };
    let (mut g, _, _) = voy_game(Some(&VoyDrawer::new(true)), vec![deep_harbor(), stay]);
    advance(&mut g, 2);
    assert!(!g.voy.on, "Insel nicht getauscht (Spieler in Stufe 2): Fahrt beginnt");
}

/// GS2.4: Schlägt das Laden der Zielinsel während der Fahrt fehl, meldet die Schleife den Fehler im Fenster (Draw zeigt
/// ihn vor der Fahrt); nichts rechnet weiter, die Fahrt hängt nicht in der Ladeanzeige.
#[test]
fn voyage_load_failure_is_fault() {
    let c = &mut Batch::new();
    let root = grafik("voyage-kaputt");
    std::fs::write(root.join("gemalt/mine/stollen/ruhe.png"), "kein Bild").unwrap();
    let d = VoyDrawer::new(true);
    let frames = vec![harbor("b"), harbor("b"), switched("b")];
    let (mut g, p, _) = voy_game_painted(Some(&d), frames, (root, c), |_| ());
    advance(&mut g, 3);
    assert!(g.voy.on && g.loading() && g.fault().is_none(), "die Fahrt beginnt");
    for _ in 0..100_000 {
        g.draw_frame(c, 0.0);
        g.update(&InputState::new());
        if g.fault().is_some() {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(1));
    }
    let why = g.fault().unwrap_or_default().to_string();
    assert!(why.contains("mine/stollen fehlt"), "Ladefehler in der Fahrt: {why:?}");
    let (steps, ticks, drawn) = (p.steps.get(), g.voy.ticks, d.seen.borrow().drawn);
    for _ in 0..travel_ticks() + 5 {
        g.update(&InputState::new());
        g.draw_frame(c, 0.0);
    }
    assert_eq!((p.steps.get(), g.voy.ticks), (steps, ticks), "nichts rechnet weiter");
    assert_eq!(d.seen.borrow().drawn, drawn, "die Meldung steht vor der Fahrt");
}

/// Eingabe aller Geräte `ds`; die in `confirm` drücken Bestätigen.
fn devices_in(ds: &[DeviceID], confirm: &[DeviceID]) -> Input {
    Input {
        devices: ds
            .iter()
            .map(|&d| DeviceInput {
                device: d,
                actions: if confirm.contains(&d) {
                    vec![Action::Confirm]
                } else {
                    Vec::new()
                },
                ..DeviceInput::default()
            })
            .collect(),
    }
}

/// Zählt die Meldungen „Pad 3 von Spieler 1 getrennt“.
fn lost_cues(cues: &[Cue], pad3: DeviceID) -> usize {
    cues.iter()
        .filter(|c| c.kind == CueKind::DeviceLost && c.player == 0 && c.device == pad3)
        .count()
}

/// GS2.4: Verliert ein Spieler während der Fahrt sein Pad, meldet die Schleife es einmal (Cue, `Seat::lost`), die Fahrt
/// läuft ungestört zu Ende, und kein Gerät übernimmt den Platz, solange sie läuft (auch nicht mit Bestätigen). Erst der
/// erste Takt auf der Zielinsel ordnet neu zu.
#[test]
fn voyage_device_lost() {
    let pad3 = pad(3);
    let (mut a, mut b) = (harbor("b"), switched("b"));
    let seat = Seat {
        player: 0,
        device: pad3,
        ..Seat::default()
    };
    a.seats = vec![seat];
    b.seats = vec![seat];
    let d = VoyDrawer::new(true);
    let (mut g, p, src) = voy_game(Some(&d), vec![a, b]);
    *src.0.borrow_mut() = devices_in(&[keys1(), pad3], &[]);
    advance(&mut g, 1);
    advance(&mut g, 1);
    assert!(g.voy.on, "Fahrt beginnt nicht");
    let steps = p.steps.get();
    *src.0.borrow_mut() = devices_in(&[keys1()], &[keys1()]); // Pad weg, die Tastatur drückt Bestätigen
    advance(&mut g, 1);
    assert!(
        lost_cues(&g.frame.cues, pad3) == 1 && g.frame.seats[0].lost && g.voy.on,
        "Pad getrennt: Cues {:?}, Platz {:?}, Fahrt {}",
        g.frame.cues,
        g.frame.seats[0],
        g.voy.on
    );
    for i in 2..travel_ticks() {
        advance(&mut g, 1);
        assert!(
            g.voy.on && g.frame.cues.is_empty() && g.frame.seats[0].lost,
            "Takt {i}: Fahrt {}, Cues {:?}, Platz {:?}",
            g.voy.on,
            g.frame.cues,
            g.frame.seats[0]
        );
    }
    advance(&mut g, 1);
    assert!(
        !g.voy.on && p.steps.get() == steps && p.rebinds.borrow().is_empty() && p.joins.borrow().is_empty(),
        "Ende der Fahrt: Fahrt {}, Takte {}, Neuzuordnungen {:?}, Beitritte {:?}",
        g.voy.on,
        p.steps.get() - steps,
        p.rebinds.borrow(),
        p.joins.borrow()
    );
    advance(&mut g, 1);
    assert!(
        p.steps.get() == steps + 1 && *p.rebinds.borrow() == vec![(0, keys1())],
        "erster Takt am Ziel: Takte {}, Neuzuordnungen {:?}",
        p.steps.get() - steps,
        p.rebinds.borrow()
    );
}
