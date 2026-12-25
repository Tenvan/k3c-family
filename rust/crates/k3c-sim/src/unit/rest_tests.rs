//! Rast (NW10.4): Verletzte gehen ohne Gefahr in kleiner Zahl zum Heilplatz.

use std::sync::Arc;

use super::spot_testutil::*;
use crate::enemies::testutil::DT;
use crate::state::{Site, World};

const WALL: f64 = 30.0;
const HEALER: f64 = 10.0;

/// Hof mit Heilplatz (`built`) rechts der Burg und `[links, rechts]` Kriegern, 100 LP.
fn hof(built: bool, n: [usize; 2]) -> (World, [Vec<i64>; 2]) {
    let mut w = yard("groups", WALL);
    let mut v = (*vals(&w)).clone();
    v.folk = crate::world::values_room::default_values().folk.clone();
    w.vals = Some(Arc::new(v));
    let (id, x) = (w.new_id(), w.hub_x + HEALER);
    w.sites.push(Site {
        id,
        x,
        kind: "healer".into(),
        state: if built { "built" } else { "empty" }.into(),
        hp: 100.0,
        max_hp: 100.0,
        ..Site::default()
    });
    let ids = [
        crowd(&mut w, "warrior", n[0], -1.0),
        crowd(&mut w, "warrior", n[1], 1.0),
    ];
    w.troops.iter_mut().for_each(|t| (t.hp, t.max_hp) = (100.0, 100.0));
    run(&mut w, 15.0);
    (w, ids)
}

fn wound(w: &mut World, id: i64, hp: f64) {
    w.troops.iter_mut().filter(|t| t.id == id).for_each(|t| t.hp = hp);
}

fn resting(w: &World) -> Vec<i64> {
    w.troops.iter().filter(|t| t.resting).map(|t| t.id).collect()
}

fn at_healer(w: &World, id: i64) -> bool {
    (x_of(w, id) - w.hub_x - HEALER).abs() <= 6.0
}

#[test]
fn hoechstens_ein_drittel_je_seite_die_am_staerksten_verletzten() {
    let (mut w, [left, right]) = hof(true, [2, 6]);
    let posts = xs(&w, &right);
    for (i, id) in right.iter().enumerate() {
        wound(&mut w, *id, 45.0 - 5.0 * i as f64); // 45 bis 20
    }
    wound(&mut w, left[0], 30.0);
    wound(&mut w, left[1], 30.0);
    run(&mut w, DT);
    assert_eq!(
        resting(&w),
        [left[0], right[4], right[5]],
        "ein Drittel, mindestens einer"
    );
    run(&mut w, 12.0);
    let there = [left[0], right[4], right[5]];
    assert!(there.iter().all(|id| at_healer(&w, *id)));
    apart(xs(&w, &there), MIN);
    assert!(
        (0..4).all(|i| x_of(&w, right[i]) == posts[i]),
        "die übrigen bleiben auf Posten"
    );
    // Sie bleiben, bis sie gesund sind; danach gehen die Nächsten.
    run(&mut w, 90.0);
    let hp = |id: i64| w.troop(id).expect("Krieger").hp;
    assert!(left.iter().chain(&right).all(|id| hp(*id) == 100.0), "alle gesund");
    assert!(resting(&w).is_empty());
}

#[test]
fn ueber_der_schwelle_und_ohne_heilplatz_ruht_niemand() {
    let (mut w, [_, right]) = hof(true, [0, 1]);
    wound(&mut w, right[0], 50.0);
    run(&mut w, 1.0);
    assert!(resting(&w).is_empty(), "genau die Hälfte reicht noch");
    let (mut w, [_, right]) = hof(false, [0, 1]);
    wound(&mut w, right[0], 10.0);
    let post = x_of(&w, right[0]);
    run(&mut w, 3.0);
    assert_eq!(x_of(&w, right[0]), post);
}

#[test]
fn bei_gefahr_kehren_alle_sofort_zurueck() {
    let (mut w, [_, right]) = hof(true, [0, 3]);
    let posts = xs(&w, &right);
    wound(&mut w, right[0], 10.0);
    run(&mut w, 10.0);
    assert!(at_healer(&w, right[0]));
    let far = w.hub_x + 150.0;
    dummy(&mut w, far);
    run(&mut w, DT);
    assert!(resting(&w).is_empty(), "im nächsten Takt");
    run(&mut w, 10.0);
    let gate = w.hub_x + WALL;
    assert!(
        xs(&w, &right).iter().all(|x| gate - x < 6.0),
        "am Tor, vorher {posts:.1?}"
    );
}

/// Wer dem Banner folgt oder in einer Gruppe ist, ruht nicht.
#[test]
fn wer_nicht_frei_ist_ruht_nicht() {
    let (mut w, [_, right]) = hof(true, [0, 3]);
    let lead = right[2];
    for t in w.troops.iter_mut().filter(|t| t.id == lead || t.id == right[0]) {
        (t.group, t.leader, t.hp) = (lead, t.id == lead, 10.0);
    }
    run(&mut w, 2.0);
    assert!(resting(&w).is_empty());
}

#[test]
fn verletzte_buerger_ruhen_statt_zu_bummeln() {
    let (mut w, _) = hof(true, [0, 0]);
    let ids = citizens(&mut w, 2, false);
    w.troops.iter_mut().for_each(|t| (t.hp, t.max_hp) = (100.0, 100.0));
    wound(&mut w, ids[1], 20.0);
    run(&mut w, 10.0);
    assert_eq!(resting(&w), [ids[1]]);
    assert!(at_healer(&w, ids[1]));
    run(&mut w, 15.0);
    assert!(resting(&w).is_empty(), "gesund");
}
