//! Flächenschlag: Ort und Breite kommen aus dem Ereignis, Stoff und Wucht vom Angreifer; ein gewöhnlicher Hieb ist keiner.

use serde_json::json;

use super::super::stage::StageFx;
use super::super::testutil::{event_of, painted_lib};
use super::*;
use k3c_sim::state::Enemy;

fn foe(kind: &str, boss: bool) -> World {
    let e = Enemy {
        id: 7,
        kind: kind.into(),
        boss,
        x: 12.0,
        ..Enemy::default()
    };
    World {
        enemies: vec![e],
        ..World::default()
    }
}

fn strike(r: f64) -> serde_json::Value {
    json!({"type": "strike", "from": 7, "x": 12.0, "at": 12.5, "r": r, "ability": "aoe"})
}

fn read(w: &World, d: serde_json::Value) -> Option<Slam> {
    let e = event_of(0, d);
    slam_of(e.type_(), &e.data, w)
}

#[test]
fn ort_und_breite_kommen_aus_dem_ereignis() {
    for (kind, boss, r, stuff) in [
        ("trollKing", true, 3.0, Stuff::Rock),
        ("forestChieftain", true, 5.0, Stuff::Moss),
        ("pitLord", true, 5.0, Stuff::Iron),
        ("crystalHeartWarden", true, 5.0, Stuff::Crystal),
        ("caveTroll", false, 3.0, Stuff::Rock),
        ("crystalGuardian", false, 3.0, Stuff::Crystal),
    ] {
        let s = read(&foe(kind, boss), strike(r)).expect(kind);
        assert_eq!((s.x, s.r, s.stuff, s.boss), (12.5, r, stuff, boss), "{kind}");
    }
    let shard = read(&World::default(), json!({"type": "splash", "x": 3.0, "r": 2.0})).expect("Splitter");
    assert_eq!((shard.x, shard.r, shard.stuff), (3.0, 2.0, Stuff::Crystal));
}

#[test]
fn gewoehnlicher_hieb_ist_keiner() {
    let w = foe("trollKing", true);
    assert_eq!(read(&w, json!({"type": "strike", "from": 7, "x": 12.0})), None);
    assert_eq!(
        read(&w, json!({"type": "strike", "from": 7, "x": 12.0, "hit": false})),
        None,
        "Hieb des Königs"
    );
    assert_eq!(
        read(
            &w,
            json!({"type": "windup", "from": 7, "x": 12.0, "at": 12.0, "r": 3.0, "ability": "aoe"})
        ),
        None
    );
}

#[test]
fn laufender_schlag_vergeht() {
    let slam = read(&foe("trollKing", true), strike(3.0)).expect("Schlag");
    let mut list = vec![Running { slam, at: 1.0 }, Running { slam, at: 1.1 }];
    expire(&mut list, 1.0 + LIFE);
    assert_eq!(list.len(), 1);
    expire(&mut list, 0.5);
    assert!(list.is_empty(), "zurückgestellte Uhr");
}

/// Eine gemalte Stufe zeigt Schlag und Splitter-Einschlag.
#[test]
fn gemalte_stufe_merkt_sich_den_schlag() {
    let w = foe("trollKing", true);
    let mut s = StageFx::new(0);
    s.painted = painted_lib().borrow().painted.clone();
    for d in [strike(3.0), json!({"type": "splash", "x": 3.0, "r": 2.0})] {
        s.event("de", &event_of(0, d), &w, 1.0);
    }
    assert_eq!(s.slams.len(), 2);
}
