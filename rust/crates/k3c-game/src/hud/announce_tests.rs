//! B-995 (WN2.2): Dämmerungs-Ankündigung der Welt-Events je Bildhälfte, Hinweis beim Überfall und Ruhe im Frieden.

use std::rc::Rc;

use serde_json::json;

use super::kampf::{event_banner, new_events_key};
use super::testutil::{hud, set_world, two_players};
use crate::view::frame::{Event, Frame, Stage};
use crate::view::settings::{LANGUAGE_ENGLISH, default_settings};
use k3c_sim::state::{ActiveEvent, Event as SimEvent, World};

fn ev(id: &str, left: f64) -> ActiveEvent {
    ActiveEvent {
        id: id.to_string(),
        seconds_left: left,
    }
}

/// Zwei Spieler: Spieler 1 an der Oberfläche (Stufe 0), Spieler 2 in der Höhle (Stufe 1, Tiefe 1).
fn two_stages(surface: impl FnOnce(&mut World)) -> (World, Frame) {
    let (mut w, mut f) = two_players(0);
    f.settings = default_settings();
    w.cycle.phase = "dusk".to_string();
    w.cycle_speed = 1.0;
    let mut cave = w.clone();
    cave.biome.depth = 1;
    surface(&mut w);
    set_world(&mut f, &w);
    f.stages.push(Stage {
        index: 1,
        level: "cave".to_string(),
        world: Some(Rc::new(cave)),
        ..Stage::default()
    });
    f.seats[1].stage = 1;
    (w, f)
}

/// B-995/AC-01: In der Dämmerung kündigt nur die Bildhälfte der Stufe das Event an, mit Rest in Echtzeit.
#[test]
fn ankuendigung_nur_in_der_stufe_des_spielers() {
    let (mut w, mut f) = two_stages(|w| w.dusk_events = vec![ev("sandstorm", 24.0)]);
    w.cycle_speed = 2.0;
    set_world(&mut f, &w);
    let mut h = hud();
    h.listen(&f);
    assert_eq!(h.seats[0].ev_s, "Heute Nacht: Sandsturm  ·  0:12");
    assert_eq!(h.seats[1].ev_s, "", "Höhle ohne Ankündigung");
}

/// B-995/AC-02: Zwei Events stehen untereinander, ein unbekanntes zeigt seine ID (Schleier: `event_veil_tests`).
#[test]
fn zwei_und_unbekannte_events() {
    let text =
        |lang: &str, dusk: &[ActiveEvent]| event_banner(&new_events_key(lang, &[], 1.0, None).with_dusk(dusk, 1.0));
    assert_eq!(
        text("de", &[ev("raid", 30.0), ev("fog", 30.0)]),
        "Heute Nacht: Überfall  ·  0:30\nHeute Nacht: Nebel  ·  0:30"
    );
    assert_eq!(text("de", &[ev("neu", 5.0)]), "Heute Nacht: neu  ·  0:05");
    assert_eq!(text(LANGUAGE_ENGLISH, &[ev("fog", 5.0)]), "Tonight: Fog  ·  0:05");
    let many: Vec<ActiveEvent> = (0..5).map(|i| ev(&format!("e{i}"), 1.0)).collect();
    assert_eq!(text("de", &many).lines().count(), 3, "höchstens drei Zeilen");
}

/// Frieden: Die Sim meldet keine Events, also kein Banner (Schleier: `event_veil_tests`).
#[test]
fn frieden_ohne_banner() {
    for phase in ["dusk", "night"] {
        let (_, f) = two_stages(|w| {
            w.peace = true;
            w.cycle.phase = phase.to_string();
        });
        let mut h = hud();
        h.listen(&f);
        assert_eq!(
            (h.seats[0].ev_s.as_str(), h.seats[1].ev_s.as_str()),
            ("", ""),
            "{phase}"
        );
    }
}

/// B-995: Hinweis beim Eintreffen der Zusatzgruppe, nur wo der Überfall wirkt.
#[test]
fn hinweis_beim_ueberfall() {
    let started = |f: &mut Frame| {
        let v = json!({"type": "eventStarted", "event": "raid", "day": 3});
        let data: SimEvent = v.as_object().cloned().unwrap_or_default();
        f.events = vec![Event {
            stage: 0,
            tick: 0,
            data,
        }];
    };
    let (_, mut f) = two_stages(|w| {
        w.cycle.phase = "night".to_string();
        w.night_events = vec![ev("raid", 60.0)];
    });
    started(&mut f);
    let mut h = hud();
    h.listen(&f);
    assert_eq!(h.seats[0].banner.showing, "Überfall! Eine schnelle Gruppe greift an");
    assert_eq!(h.seats[1].banner.showing, "", "Spieler in der Höhle");
    let (_, mut f) = two_stages(|w| w.cycle.phase = "night".to_string());
    started(&mut f);
    let mut h = hud();
    h.listen(&f);
    assert_eq!(h.seats[0].banner.showing, "", "ohne wirkenden Überfall kein Hinweis");
}
