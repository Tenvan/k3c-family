//! B-1533, B-1556: gleiche Besatzung an allen Mauern aller Ebenen; freie Seiten geben ab.

use super::super::testutil::*;
use super::super::{Island, step_island};
use super::*;

fn island() -> Island {
    let mut isl = must_island(&test_data(), "wache", &[0, 1]);
    for w in &mut isl.stages {
        w.troops.clear();
        w.camps.clear();
        w.enemies.clear();
        w.cycle_speed = 0.0;
        w.portals = vec![w.hub_x - 300.0, w.hub_x + 300.0];
        for s in w
            .sites
            .iter_mut()
            .filter(|s| s.kind == "wall" || s.kind.starts_with("stairs"))
        {
            s.state = "built".into();
            (s.hp, s.max_hp) = (200.0, 200.0);
        }
    }
    let w = &mut isl.stages[0];
    for _ in 0..8 {
        let (id, x) = (w.new_id(), w.hub_x - 1.0);
        w.troops.push(Troop {
            id,
            kind: "archer".into(),
            x,
            hp: 100.0,
            max_hp: 100.0,
            anchor_x: x,
            target_x: x,
            ..Troop::default()
        });
    }
    isl.sync_stock();
    isl
}

fn run(isl: &mut Island, seconds: i64) {
    let d = test_data().difficulty;
    for _ in 0..seconds * 30 {
        step_island(isl, &[], &d, 1.0 / 30.0);
    }
}

fn per_post(isl: &Island) -> Vec<i64> {
    manned(isl, &posts(isl), false)
}

#[test]
fn schuetzen_verteilen_sich_auf_alle_mauern_aller_ebenen() {
    let mut isl = island();
    assert_eq!(per_post(&isl).len(), 4);
    run(&mut isl, 150);
    assert_eq!(per_post(&isl), [2, 2, 2, 2]);
}

#[test]
fn eine_befreite_seite_gibt_ihre_leute_ab() {
    let mut isl = island();
    run(&mut isl, 150);
    let hub = isl.stages[0].hub_x;
    isl.stages[0].portals.retain(|x| *x < hub);
    run(&mut isl, 150);
    let n = per_post(&isl);
    assert_eq!(n.len(), 3);
    assert_eq!(n.iter().sum::<i64>(), 8);
    assert!(n.iter().max() <= n.iter().min().map(|m| m + 1).as_ref(), "{n:?}");
}

/// B-1418: Der Ruf der Trommel verlegt niemanden auf Dauer: Die Verteilung zählt weiter nach der eigenen Seite.
#[test]
fn die_trommel_aendert_die_verteilung_nicht() {
    let mut isl = island();
    run(&mut isl, 150);
    let homes = |isl: &Island| -> Vec<(i64, f64)> {
        isl.stages
            .iter()
            .flat_map(|w| w.troops.iter().map(|t| (t.id, t.anchor_x)))
            .collect()
    };
    let before = homes(&isl);
    for w in &mut isl.stages {
        (w.special.drum_side, w.special.drum_left) = (1.0, 20.0);
    }
    run(&mut isl, 20);
    assert_eq!(homes(&isl), before);
}

/// Unter Tage mit nur einer Mauer bleibt niemand auf der offenen Seite hängen.
#[test]
fn unten_zieht_die_offene_seite_zur_mauer() {
    let mut isl = island();
    let w = &mut isl.stages[1];
    let hub = w.hub_x;
    w.sites.retain(|s| s.kind != "wall" || s.x < hub);
    let mut t = isl.stages[0].troops[0].clone();
    let w = &mut isl.stages[1];
    (t.id, t.x, t.anchor_x, t.target_x) = (w.new_id(), hub + 1.0, hub + 1.0, hub + 1.0);
    w.troops.push(t);
    run(&mut isl, 150);
    let w = &isl.stages[1];
    assert!(w.troops.iter().all(|t| home_side(w, t) < 0.0));
}
