//! B-1418: Jedes Ereignis der besonderen Bauten zeigt seine Wirkung am richtigen Ort und vergeht wieder.

use k3c_sim::state::{Site, World};
use serde_json::{Value, json};

use super::super::testutil::{forest, painted_fx};
use super::*;
use crate::art::record::Record;
use crate::view::cell::Cell;
use crate::view::layer::{Drawer, Listener};

fn heard(v: Value) -> Vec<Running> {
    let mut list = Vec::new();
    hear(&mut list, v["type"].as_str().unwrap(), v.as_object().unwrap(), 1.0);
    list
}

#[test]
fn jedes_ereignis_hat_seine_wirkung() {
    let all = [
        (
            json!({"type": "sphinxRoar", "x": 1, "side": -1}),
            Wonder::Roar { side: -1.0 },
        ),
        (
            json!({"type": "sunBeam", "x": 1, "to": 20, "id": 3}),
            Wonder::Beam { to: 20.0 },
        ),
        (
            json!({"type": "drumCall", "x": 1, "side": 1, "seconds": 9}),
            Wonder::Drum { side: 1.0 },
        ),
        (json!({"type": "drumEnded", "x": 1}), Wonder::DrumEnd),
        (
            json!({"type": "nileGauge", "x": 1, "nights": 2, "rich": true}),
            Wonder::Water { rich: true },
        ),
        (json!({"type": "masterArrived", "x": 1}), Wonder::Petals),
        (json!({"type": "heroJoined", "x": 1, "hero": "teaHouse"}), Wonder::Hero),
        (
            json!({"type": "heroFell", "x": 1, "hero": "teaHouse"}),
            Wonder::HeroFell,
        ),
        (
            json!({"type": "swordPull", "x": 1, "won": true}),
            Wonder::Sword { won: true },
        ),
        (
            json!({"type": "swordPull", "x": 1, "won": false}),
            Wonder::Sword { won: false },
        ),
        (json!({"type": "omen", "x": 1, "side": -1}), Wonder::Omen { side: -1.0 }),
        (json!({"type": "specialUsed", "x": 1, "price": 3}), Wonder::Paid),
        (
            json!({"type": "specialRejected", "x": 1, "reason": "coins"}),
            Wonder::Rejected,
        ),
    ];
    for (v, want) in all {
        let got = heard(v.clone());
        assert_eq!(
            got,
            [Running {
                what: want,
                x: 1.0,
                at: 1.0
            }],
            "{v}"
        );
    }
    assert!(
        heard(json!({"type": "omen", "x": 1, "side": null})).is_empty(),
        "keine Seite, kein Zeichen"
    );
    assert!(heard(json!({"type": "sphinxRoar", "side": 1})).is_empty(), "ohne Ort");
    assert!(heard(json!({"type": "built", "x": 1})).is_empty());
}

#[test]
fn wirkungen_vergehen_und_haeufen_sich_nicht() {
    let mut list = heard(json!({"type": "sunBeam", "x": 1, "to": 5}));
    expire(&mut list, 1.5);
    assert_eq!(list.len(), 1);
    expire(&mut list, 2.2);
    assert!(list.is_empty());
    let used = json!({"x": 1});
    for _ in 0..40 {
        hear(&mut list, "specialUsed", used.as_object().unwrap(), 1.0);
    }
    assert_eq!(list.len(), MAX);
}

fn tower(x: f64, kind: &str) -> Site {
    Site {
        kind: kind.into(),
        state: "built".into(),
        x,
        ..Site::default()
    }
}

/// Zahl der Lichter, die `w` mit den Ereignissen `events` im ersten Bild danach zeigt.
fn lights(w: &World, events: &[Value]) -> usize {
    let mut fx = painted_fx();
    fx.listen(&forest(1.0, w, events));
    let f = forest(1.3, w, &[]);
    fx.listen(&f);
    let mut dst = Record::whole();
    fx.draw(&mut dst, &f, &Cell::default());
    dst.stamps.len()
}

#[test]
fn wirkung_und_weissagung_werden_gezeichnet() {
    let mut w = World {
        sites: vec![tower(4.0, SUN_TEMPLE), tower(-4.0, WIZARD_TOWER)],
        ..World::default()
    };
    let still = lights(&w, &[]);
    assert!(lights(&w, &[json!({"type": "sunBeam", "x": 4, "to": 9})]) > still);
    w.special.omen = Some(1.0);
    assert!(lights(&w, &[]) > still, "der Strahl steht ohne Ereignis");
    w.sites.clear();
    assert_eq!(lights(&w, &[]), still, "ohne Turm kein Strahl");
}

#[test]
fn der_naechste_bau_ist_die_quelle() {
    let w = World {
        sites: vec![tower(40.0, SPHINX), tower(-40.0, SPHINX), tower(1.0, SUN_TEMPLE)],
        ..World::default()
    };
    assert_eq!(site_x(&w, SPHINX, -3.0), Some(-40.0));
    assert_eq!(site_x(&w, TEA_HOUSE, 0.0), None);
}

#[test]
fn vergeblicher_schwertzug_sprueht_funken_und_staub() {
    let w = World::default();
    let won = lights(&w, &[json!({"type": "swordPull", "player": 0, "x": 0, "won": true})]);
    let mut fx = painted_fx();
    fx.listen(&forest(
        1.0,
        &w,
        &[json!({"type": "swordPull", "player": 0, "x": 0, "won": false})],
    ));
    let f = forest(1.5, &w, &[]);
    fx.listen(&f);
    let mut dst = Record::whole();
    fx.draw(&mut dst, &f, &Cell::default());
    assert!(dst.stamps.len() > won, "nach dem Schlag stieben Funken und Staub");
}
