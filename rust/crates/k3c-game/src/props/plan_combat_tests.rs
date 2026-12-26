//! Kampfregeln in der Zeichenliste: Portal-Balken, verlorene Kronen, Schild-Gestell und Zahlstellen.

use std::rc::Rc;

use k3c_sim::state::shared::{CROWN_FLYING, CROWN_GROUND};
use k3c_sim::state::{Crown, Player, World};

use super::painted::Works;
use super::plan::{Planner, Shape};
use super::plan_combat::{CROWN_LOOK, portal_down};
use super::testutil::{FixedSimView, StubSheets};
use crate::art::brush::UNIT;
use crate::art::{Clip, Painted};
use crate::view::cell::{Camera, Cell, new_camera, rect};
use crate::view::simview::{CombatSpot, SpotState};

#[test]
fn combat_plan() {
    let w = World {
        portals: vec![10.0, 30.0],
        portal_hp: vec![50.0, 100.0],
        portal_max_hp: 100.0,
        portals_down: vec![50.0],
        players: vec![Player {
            index: 0,
            crown: Some(Crown {
                state: "ground".to_string(),
                x: 12.0,
                ..Default::default()
            }),
            ..Default::default()
        }],
        ..Default::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.combat(&w, None, &Camera::default(), &FixedSimView::default());
    let bar = p.top.iter().find(|it| it.shape == Shape::Gauge).expect("Balken");
    assert_eq!((bar.x, bar.size), (10.0, 0.5), "nur das beschädigte Portal");
    assert_eq!(p.top.last().map(|it| (it.look, it.x)), Some((CROWN_LOOK, 12.0)));
    assert!(
        portal_down(&w, 50.0) && !portal_down(&w, 10.0),
        "portal_down erkennt zerstörte Portale falsch"
    );
}

/// B-1383: Die verlorene Krone im Flug und am Boden kommt aus dem gemalten Paket.
#[test]
fn verlorene_krone_ist_gemalt() {
    let clip = Clip {
        tex: k3c_platform::TexId(7),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 40.0,
        h: 40.0,
        columns: 1,
        foot: (20.0, 35.0),
        density: UNIT,
        stride: 0.0,
    };
    let art = Rc::new(Painted::of([(CROWN_LOOK.asset, CROWN_LOOK.anim, clip)]));
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 12.0, f64::from(UNIT)),
        ..Cell::default()
    };
    for state in [CROWN_FLYING, CROWN_GROUND] {
        let lost = Crown {
            state: state.to_string(),
            x: 12.0,
            ..Crown::default()
        };
        let w = World {
            players: vec![Player {
                crown: Some(lost),
                ..Player::default()
            }],
            ..World::default()
        };
        let mut p = Planner::new(Some(art.clone()));
        p.combat(&w, None, &c.camera, &FixedSimView::default());
        let crown = p.top.iter().find(|it| it.look == CROWN_LOOK).expect("Krone");
        let works = Works {
            art: &art,
            clock: 0.0,
            lit: false,
        };
        let mut dst = k3c_platform::NullCanvas::default();
        works.sprite(&mut dst, &c, crown);
        assert!(dst.sprites > 0, "{state}");
    }
}

/// Das Gestell (B-942) erscheint erst ab Hub-Stufe 2 und trägt dann je gebautem, nicht abgeholtem Schild ein Bild mehr.
/// Gebaute Schilde setzt nur die Sim (Test dort); die Sicht liefert hier `FixedSimView::shield_rack`.
#[test]
fn shield_rack_stack() {
    let cases = [
        (1, 0, (100.0, 0, false), 0),
        (2, 0, (100.0, 0, true), 1),
        (2, 2, (100.0, 2, true), 3),
    ];
    for (hub_level, shields, rack, want) in cases {
        let w = World {
            hub_level,
            hub_x: 100.0,
            ..Default::default()
        };
        let v = FixedSimView {
            shield_rack: rack,
            ..Default::default()
        };
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.shield_rack(&w, &v);
        assert_eq!(
            p.body.len(),
            want,
            "Stufe {hub_level}, {shields} Schilde: {} Bilder, erwartet {want}",
            p.body.len()
        );
    }
}

/// Zahlstelle: Icon je Art, Preis nur für den Monarchen ohne Krone in Reichweite (Go: `spot`).
#[test]
fn zahlstelle_mit_preis_nur_fuer_den_monarchen() {
    let w = World {
        players: vec![Player::default()],
        ..Default::default()
    };
    let v = FixedSimView {
        spot_near: true,
        spot_state: SpotState {
            price: 3,
            paid: 1,
            payable: true,
            near: true,
            recall: false,
        },
        ..Default::default()
    };
    let s = CombatSpot {
        kind: "trigger".to_string(),
        side: 1,
        x: 20.0,
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.spot(&w, &s, &v);
    p.hang_boards();
    assert_eq!(p.body.len(), 1, "Horn-Icon");
    assert!(p.top.is_empty(), "ohne Monarch kein Preis");
    p.viewer = Some(0);
    p.spot(&w, &s, &v);
    p.hang_boards();
    let coins = |anim| {
        p.top
            .iter()
            .filter(|it| it.look.asset == "icons/muenze-platz" && it.look.anim == anim)
            .count()
    };
    assert_eq!((coins("idle"), coins("voll")), (2, 1), "3 Münz-Plätze, einer bezahlt");
}
