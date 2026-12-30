//! B-1333: Der Ausschnitt weitet sich für den Begleiter, bleibt in Grenzen und kommt zurück.

use std::rc::Rc;
use std::sync::Arc;

use k3c_data::look::current;
use k3c_sim::companion::{Companion, FIRST_INDEX};
use k3c_sim::state::{Castle, Player, World};

use super::super::{Cameras, cells};
use crate::view::cell::{Cell, rect};
use crate::view::frame::{Frame, Seat, Stage};

const LORD: f64 = 300.0;

/// `n` Monarchen (der zweite weit weg) und Begleiter des ersten im Abstand `gaps`.
fn frame(n: usize, gaps: &[f64]) -> Frame {
    let cfg = k3c_data::companion::load(include_str!("../../../../../data/companion.json")).expect("Werte");
    let mut w = World {
        width_units: 600.0,
        castle: Castle {
            x: 80.0,
            ..Castle::default()
        },
        ..World::default()
    };
    w.players = (0..n as i64)
        .map(|index| Player {
            id: index + 1,
            index,
            x: LORD + 150.0 * index as f64,
            ..Player::default()
        })
        .collect();
    w.companions.cfg = Some(Arc::new(cfg));
    w.companions.list = (0..)
        .zip(gaps)
        .map(|(i, gap)| Companion {
            id: 50 + i,
            index: FIRST_INDEX + i,
            x: LORD + gap,
            ..Companion::default()
        })
        .collect();
    let seat = |p: i64| Seat {
        player: p,
        monarch: p,
        ..Seat::default()
    };
    Frame {
        stages: vec![Stage {
            world: Some(Rc::new(w)),
            ..Stage::default()
        }],
        seats: (0..n as i64).map(seat).collect(),
        ..Frame::default()
    }
}

/// Führt die Kamera, bis sie steht, und liefert die erste Zelle.
fn settle(cams: &mut Cameras, f: &Frame, ticks: usize) -> Cell {
    let mut all = Vec::new();
    for _ in 0..ticks {
        cells(&mut all, rect(0, 0, 1920, 1080), f);
        cams.follow(&mut all, f);
    }
    assert_eq!(all.len(), f.seats.len(), "je Monarch eine Hälfte, für Begleiter keine");
    all[0]
}

fn sees(c: &Cell, x: f64) -> bool {
    let (l, r) = c.camera.span();
    (l..=r).contains(&x)
}

#[test]
fn ac03_das_bild_weitet_sich_bis_zur_grenze_und_kommt_zurueck() {
    let limit = 36.0;
    for n in [1, 2] {
        let mut cams = Cameras::default();
        let near = settle(&mut cams, &frame(n, &[2.0]), 200);
        let alone = settle(&mut Cameras::default(), &frame(n, &[]), 200);
        assert!(
            (near.camera.scale - alone.camera.scale).abs() < 1e-9,
            "nah: normales Bild"
        );
        let mut last = near.camera.scale;
        for gap in [18.0, 26.0, 32.0, limit] {
            let c = settle(&mut cams, &frame(n, &[gap]), 200);
            assert!(c.camera.scale <= last + 1e-9, "{n} Monarchen, Abstand {gap}");
            assert!(sees(&c, LORD) && sees(&c, LORD + gap), "beide im Bild bei {gap}");
            last = c.camera.scale;
        }
        let floor = [current().companion.solo_min_factor, current().companion.min_factor][n - 1] * near.camera.scale;
        assert!(
            last < 0.95 * near.camera.scale && last >= floor - 1e-9,
            "{last} in den Grenzen"
        );
        assert!(
            last * k3c_data::look::MONARCH_UNITS >= current().min_figure_px - 1e-6,
            "lesbar"
        );
        let far = settle(&mut cams, &frame(n, &[4.0 * limit]), 200);
        assert!(
            (far.camera.scale - last).abs() < 1e-6,
            "weiter als die Grenze öffnet es nicht"
        );
        let back = settle(&mut cams, &frame(n, &[2.0]), 300);
        assert!((back.camera.scale - near.camera.scale).abs() < 1e-6);
        assert!(
            (back.camera.x - near.camera.x).abs() < 0.05,
            "Kamera wieder am Monarchen"
        );
    }
}

#[test]
fn zwischen_zwei_takten_ruckt_nichts() {
    let mut cams = Cameras::default();
    let mut old = settle(&mut cams, &frame(2, &[0.0]), 100);
    for i in 0..400 {
        // hinaus, zurück und dabei schneller als jeder Begleiter
        let gap = 36.0 * (f64::from(i) * 0.02).sin().abs();
        let c = settle(&mut cams, &frame(2, &[gap]), 1);
        assert!(
            (c.camera.scale / old.camera.scale - 1.0).abs() < 0.03,
            "Zoom springt bei {gap}"
        );
        assert!((c.camera.x - old.camera.x).abs() < 1.2, "Kamera springt bei {gap}");
        assert!(sees(&c, LORD), "der Monarch bleibt im Bild");
        old = c;
    }
}

#[test]
fn zwei_begleiter_an_beiden_enden_lassen_den_monarchen_im_bild() {
    for n in [1, 2] {
        let c = settle(&mut Cameras::default(), &frame(n, &[-36.0, 36.0]), 300);
        assert!(sees(&c, LORD));
        assert!((c.camera.x - LORD).abs() < 0.1, "gleich weit zu beiden");
        let c = settle(&mut Cameras::default(), &frame(n, &[-36.0, 5.0]), 300);
        assert!(sees(&c, LORD) && sees(&c, LORD - 36.0) && sees(&c, LORD + 5.0));
    }
}
