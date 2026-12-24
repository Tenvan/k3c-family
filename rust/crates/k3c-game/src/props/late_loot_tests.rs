//! Beute eines Zaubers erscheint erst beim Einschlag, andere Münzen sofort.

use std::rc::Rc;

use k3c_sim::state::{Coin, Pickup, World};
use serde_json::json;

use super::listen::Infos;
use super::plan::Planner;
use super::testutil::{FixedSimView, StubSheets, camera};
use crate::art::Painted;
use crate::art::spelltime::spell_time;
use crate::view::frame::{Event, Frame, Stage};

fn frame(clock: f64, w: &World, events: &[serde_json::Value]) -> Frame {
    let event = |v: &serde_json::Value| Event {
        data: v.as_object().cloned().unwrap_or_default(),
        ..Event::default()
    };
    Frame {
        clock,
        stages: vec![Stage {
            world: Some(Rc::new(w.clone())),
            ..Stage::default()
        }],
        events: events.iter().map(event).collect(),
        ..Frame::default()
    }
}

fn coin(id: i64, x: f64) -> Coin {
    Coin {
        id,
        x,
        ..Coin::default()
    }
}

/// Orte der gezeichneten Münzen und Funde in einer Bildhälfte um `at`.
fn seen(d: &Infos, w: &World, clock: f64, at: f64) -> Vec<f64> {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.art = Some(Rc::new(Painted::default()));
    let info = d.info(0);
    p.hide_loot(info, clock);
    p.pickups(w, info, &camera(at), clock);
    p.coins(w, &camera(at));
    p.body.iter().map(|i| i.x).collect()
}

#[test]
fn beute_erscheint_beim_einschlag() {
    let view = FixedSimView::default();
    let mut d = Infos::default();
    let mut w = World {
        next_id: 5,
        coins: vec![coin(3, 10.0)],
        ..World::default()
    };
    d.listen(&frame(1.0, &w, &[]), &view);
    w.coins.extend([coin(5, 10.5), coin(6, 25.0)]);
    w.pickups.push(Pickup {
        id: 7,
        kind: "skillPoint".into(),
        x: 11.0,
    });
    w.next_id = 8;
    let cast = json!({"type": "skillCast", "skill": "meteor", "x": 11.0, "radius": 4.0});
    d.listen(&frame(1.1, &w, &[cast]), &view);
    let hit = 1.1 + spell_time("meteor").hit;
    // Beide Könige sehen dasselbe: die alte Münze und die weit weg, nicht die Beute des Meteors
    for king in [8.0, 14.0] {
        assert_eq!(seen(&d, &w, 1.1, king), [10.0, 25.0]);
        assert_eq!(seen(&d, &w, hit - 0.01, king), [10.0, 25.0]);
        assert_eq!(seen(&d, &w, hit + 0.01, king).len(), 4);
    }
    d.listen(&frame(hit + 0.1, &w, &[]), &view);
    assert_eq!(seen(&d, &w, hit + 0.1, 8.0).len(), 4);
}

/// Ohne Umkreis (Heilung, Schild) und ohne Zauber liegt Beute sofort da.
#[test]
fn ohne_flaechenzauber_sofort() {
    let view = FixedSimView::default();
    let mut d = Infos::default();
    let mut w = World {
        next_id: 5,
        ..World::default()
    };
    d.listen(&frame(1.0, &w, &[]), &view);
    w.coins.push(coin(5, 10.0));
    w.next_id = 6;
    let heal = json!({"type": "skillCast", "skill": "heal", "x": 10.0, "radius": 0.0});
    d.listen(&frame(1.1, &w, &[heal]), &view);
    assert_eq!(seen(&d, &w, 1.1, 10.0), [10.0]);
}

/// Der Stich nennt keinen Umkreis, seine Beute wartet trotzdem auf die Klinge.
#[test]
fn beute_des_stichs_wartet_auf_die_klinge() {
    let view = FixedSimView::default();
    let mut d = Infos::default();
    let mut w = World {
        next_id: 5,
        ..World::default()
    };
    d.listen(&frame(1.0, &w, &[]), &view);
    w.coins.push(coin(5, 12.0));
    w.next_id = 6;
    let stab = json!({"type": "skillCast", "skill": "backstab", "x": 10.0, "radius": 0.0});
    d.listen(&frame(1.1, &w, &[stab]), &view);
    assert!(seen(&d, &w, 1.1, 10.0).is_empty());
    let hit = 1.11 + spell_time("backstab").hit;
    d.listen(&frame(hit, &w, &[]), &view);
    assert_eq!(seen(&d, &w, hit, 10.0), [12.0]);
}

/// Ein Gewitter tötet vor seinem ersten Blitz, die Münzen liegen erst danach da. In der Pause kommt nichts zum Vorschein.
#[test]
fn beute_des_gewitters_steht_in_der_pause() {
    let view = FixedSimView::default();
    let mut d = Infos::default();
    let mut w = World {
        next_id: 5,
        ..World::default()
    };
    let cast = json!({"type": "skillCast", "skill": "lightningStorm", "x": 10.0, "radius": 5.0});
    d.listen(&frame(1.0, &w, &[cast]), &view);
    w.coins.push(coin(5, 12.0));
    w.next_id = 6;
    d.listen(&frame(1.2, &w, &[]), &view);
    for i in 1..90 {
        let mut f = frame(1.2 + f64::from(i) / 30.0, &w, &[]);
        f.paused = true;
        d.listen(&f, &view);
        assert!(seen(&d, &w, f.clock, 10.0).is_empty(), "Pause, Takt {i}");
    }
    let end = 1.2 + 89.0 / 30.0;
    d.listen(&frame(end + 0.3, &w, &[]), &view);
    assert!(seen(&d, &w, end + 0.3, 10.0).is_empty(), "erst die Hälfte ist um");
    d.listen(&frame(end + 0.45, &w, &[]), &view);
    assert_eq!(seen(&d, &w, end + 0.45, 10.0), [12.0]);
}
