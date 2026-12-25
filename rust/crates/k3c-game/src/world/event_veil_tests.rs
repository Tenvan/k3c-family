//! Tests zu `event_veil.rs` (WE8.8): Schleier nur in der Event-Nacht an der Oberfläche, der stärkere gilt, und das Zeichnen
//! setzt genau ein Rechteck.

use std::rc::Rc;

use super::*;
use crate::view::frame::{Frame, Seat, Stage};
use crate::world::testutil::layer_cell;
use k3c_platform::NullCanvas;
use k3c_sim::state::{ActiveEvent, World as SimWorld};

fn night_with(events: &[&str], depth: i64) -> SimWorld {
    let mut s = SimWorld::default();
    s.biome.depth = depth;
    s.cycle.phase = "night".into();
    s.night_events = events
        .iter()
        .map(|id| ActiveEvent {
            id: (*id).into(),
            seconds_left: 60.0,
        })
        .collect();
    s
}

fn frame(w: SimWorld) -> Frame {
    Frame {
        clock: 3.0,
        stages: vec![Stage {
            index: 0,
            level: "forest".to_string(),
            world: Some(Rc::new(w)),
            ..Stage::default()
        }],
        seats: vec![Seat::default()],
        ..Frame::default()
    }
}

#[test]
fn schleier_nur_in_der_event_nacht_an_der_oberflaeche() {
    assert_eq!(veil_of(&night_with(&["sandstorm"], 0)), Some(SANDSTORM_VEIL));
    assert_eq!(veil_of(&night_with(&["fog"], 0)), Some(FOG_VEIL));
    assert_eq!(
        veil_of(&night_with(&["sandstorm"], 1)),
        None,
        "unter Tage kein Schleier"
    );
    assert_eq!(veil_of(&night_with(&["raid"], 0)), None, "Überfall hat keinen Schleier");
    let mut tag = night_with(&["sandstorm"], 0);
    tag.cycle.phase = "day".into();
    assert_eq!(veil_of(&tag), None, "am Tag kein Schleier");
}

#[test]
fn der_staerkere_schleier_gilt_ohne_ueberlagerung() {
    assert_eq!(veil_of(&night_with(&["sandstorm", "fog"], 0)), Some(FOG_VEIL));
}

#[test]
fn zeichnen_setzt_genau_ein_rechteck() {
    let (world, c, f) = (World::new(None), layer_cell(10.0), frame(night_with(&["fog"], 0)));
    let mut canvas = NullCanvas::default();
    world.draw_event_veil(&mut canvas, &f, &c);
    assert_eq!(canvas.rects, 1);
    let mut leer = NullCanvas::default();
    world.draw_event_veil(&mut leer, &frame(night_with(&[], 0)), &c);
    assert_eq!(leer.rects, 0);
}

/// Gemalt reicht die Zelle bis unter Ufer und Wasser: Der Nebel deckt sie ganz, sonst endete er an der Gehlinie in einer Kante.
/// Wo der gemalte Staub liegt, bleibt vom Schleier des Sandsturms die Hälfte.
#[test]
fn gemalt_ohne_kante_an_der_gehlinie() {
    let (world, c) = (World::new(None), layer_cell(10.0));
    let drawn = |event: &str, dusty: bool| {
        let mut b = k3c_platform::Frame::new();
        b.begin();
        world.draw_painted_veil(&mut b, &frame(night_with(&[event], 0)), &c, dusty);
        b.finish();
        b.instances()
            .map(|i| ([i.t[0], i.t[1], i.m[0], i.m[3]], i.c[3]))
            .collect::<Vec<_>>()
    };
    let r = c.rect.to_rect();
    let whole = [r.x, r.y, r.w, r.h];
    assert_eq!(drawn("fog", true), [(whole, FOG_VEIL[3])]);
    assert_eq!(drawn("sandstorm", false), [(whole, SANDSTORM_VEIL[3])]);
    assert_eq!(drawn("sandstorm", true), [(whole, SANDSTORM_VEIL[3] / 2.0)]);
}

/// Frieden (leere `night_events`) und Dämmerungs-Ankündigung legen keinen Schleier, ein unbekanntes Event auch nicht.
#[test]
fn frieden_daemmerung_und_unbekanntes_event_ohne_schleier() {
    let mut frieden = night_with(&[], 0);
    frieden.peace = true;
    assert_eq!(veil_of(&frieden), None);
    let mut dusk = night_with(&[], 0);
    dusk.cycle.phase = "dusk".into();
    dusk.dusk_events = night_with(&["fog"], 0).night_events;
    assert_eq!(veil_of(&dusk), None, "in der Dämmerung noch kein Schleier");
    assert_eq!(veil_of(&night_with(&["neu"], 0)), None);
}
