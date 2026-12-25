//! Abreise mit dem Schiff, während ein Monarch unten ist (nur native Regeln, mit bestätigtem Ziel).

use super::*;
use crate::island::switch_testutil::{fell, gate_island, open_gate, set_native, target_ids, test_islands};
use crate::island::{choose_island, next_island};

/// Fertiges Schiff im Wald, Monarch 0 am Steg mit bestätigtem Ziel, Monarch 1 in der Höhle. Liefert auch den Steg.
fn harbor() -> (Data, Island, f64) {
    let data = test_data();
    let (world, _) = test_islands(&data);
    let mut isl = gate_island(&data, &world, 2);
    set_native(&mut isl, true);
    for w in &mut isl.stages {
        w.cycle_speed = 0.0;
        w.enemies.clear();
    }
    build_site(&mut isl.stages[0], DOWN);
    build_site(&mut isl.stages[1], UP);
    let steg = king(&isl, 0).x;
    open_gate(&mut isl, &data);
    take_stairs(&mut isl, &data, 1, DOWN);
    choose(&mut isl);
    (data, isl, steg)
}

fn choose(isl: &mut Island) {
    let id = target_ids(isl).remove(0);
    choose_island(isl, 0, 0, &id).expect("Wahl");
}

fn waited(isl: &mut Island, data: &Data) -> bool {
    run(isl, data, data.hub.travel.seconds + 1.0);
    isl.switch_ready
}

/// Wer mit Krone unten ist, hält das Schiff auf; die Wahl bleibt gültig, und sobald er am Steg steht, legt es ab.
#[test]
fn schiff_wartet_auf_den_monarchen_unten() {
    let (data, mut isl, steg) = harbor();
    assert!(!waited(&mut isl, &data), "ohne den zweiten legt es nicht ab");
    let s = isl.stages[0].island_switch.as_ref().expect("Anzeige am Steg");
    assert!(s.missing && !s.choice.is_empty(), "die Anzeige sagt: einer fehlt");
    let (gold0, gold1) = (king(&isl, 0).gold, king(&isl, 1).gold);
    take_stairs(&mut isl, &data, 1, UP);
    put(&mut isl, 1, steg);
    assert!(waited(&mut isl, &data));
    let def = isl.next_def().expect("Ziel");
    let next = next_island(&data, &isl, &def).expect("Insel");
    assert_eq!(next.stages[0].players.len(), 2);
    assert_eq!((king(&next, 0).gold, king(&next, 1).gold), (gold0, gold1));
}

/// Verlässt auch der Wählende den Wald, verfällt die Wahl; beide unten heißt: kein Schiff fährt.
#[test]
fn auch_der_waehlende_geht_hinunter() {
    let (data, mut isl, steg) = harbor();
    take_stairs(&mut isl, &data, 0, DOWN);
    assert!(!waited(&mut isl, &data));
    assert!(isl.chosen.is_empty());
    take_stairs(&mut isl, &data, 0, UP);
    take_stairs(&mut isl, &data, 1, UP);
    put(&mut isl, 0, steg);
    put(&mut isl, 1, steg);
    assert!(!waited(&mut isl, &data), "erst neu bestätigen");
    choose(&mut isl);
    assert!(waited(&mut isl, &data));
}

/// Verhalten heute: Wer unten seine Krone verloren hat, zählt nicht mehr. Der andere kann ablegen, der Kronenlose fährt
/// mit und trägt auf der neuen Insel wieder eine Krone.
#[test]
fn schiff_nimmt_den_kronenlosen_von_unten_mit() {
    let (data, mut isl, _) = harbor();
    fell(&mut isl.stages[1], 0);
    let hub = isl.stages[1].hub_x;
    king_mut(&mut isl, 1).crown.as_mut().expect("Krone").x = hub + 40.0;
    assert!(waited(&mut isl, &data));
    let def = isl.next_def().expect("Ziel");
    let next = next_island(&data, &isl, &def).expect("Insel");
    assert_eq!(next.stages[0].players.len(), 2);
    assert!(king(&next, 1).crown.is_none(), "mit Krone");
}

/// Ein abwesender Monarch unten (Gerät weg) hält niemanden auf und fährt mit.
#[test]
fn schiff_nimmt_den_abwesenden_von_unten_mit() {
    let (data, mut isl, _) = harbor();
    king_mut(&mut isl, 1).free = true;
    assert!(waited(&mut isl, &data));
    let def = isl.next_def().expect("Ziel");
    let next = next_island(&data, &isl, &def).expect("Insel");
    assert_eq!(next.stage_of(1), Some(0));
}
