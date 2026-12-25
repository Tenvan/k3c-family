//! Burgfall in der einen Ebene, während der andere Monarch anderswo ist, und Reparatur ohne Monarch vor Ort.

use super::*;
use crate::enemies::testutil::build_site;
use k3c_data::hub::Stock;

/// `split` mit Niederlage-Modus, Gold 20 (oben) und 11 (unten), Vorrat 21 Holz.
fn fall_island(mode: &str) -> (Data, Island) {
    let (data, mut isl) = split("burgfall", &[0, 1]);
    isl.options.defeat = mode.into();
    king_mut(&mut isl, 0).gold = 20;
    king_mut(&mut isl, 1).gold = 11;
    isl.stock = Stock {
        wood: 21,
        ..Stock::default()
    };
    isl.sync_stock();
    (data, isl)
}

fn golds(isl: &Island) -> (i64, i64) {
    (king(isl, 0).gold, king(isl, 1).gold)
}

fn state(w: &World, kind: &str) -> String {
    let s = w.sites.iter().find(|s| s.kind == kind).expect("Platz");
    s.state.clone()
}

fn fall(isl: &mut Island, data: &Data, stage: usize) {
    isl.stages[stage].castle.hp = 0.0;
    tick(isl, data, &[]);
    assert!(isl.stages[stage].castle.hp > 0.0, "die Burg steht wieder");
}

/// Stufenverlust im Wald: Nur der Wald verliert, der Monarch unten kommt über seine Treppe zurück.
#[test]
fn stufenverlust_oben_laesst_den_unteren_frei() {
    let (data, mut isl) = fall_island("stage");
    fall(&mut isl, &data, 0);
    assert_eq!(golds(&isl), (10, 11), "nur das Gold der gefallenen Stufe");
    assert_eq!(isl.stock.wood, 10);
    assert_eq!(state(&isl.stages[0], DOWN), "unpaid");
    assert_eq!(state(&isl.stages[1], UP), "built");
    take_stairs(&mut isl, &data, 1, UP);
    assert_eq!((stages(&isl), isl.over), ((Some(0), Some(0)), false));
}

/// Stufenverlust in der Höhle: Der Monarch darin steht mit halbem Gold da, die Treppe nach oben bleibt.
#[test]
fn stufenverlust_unten_faengt_niemanden() {
    let (data, mut isl) = fall_island("stage");
    fall(&mut isl, &data, 1);
    assert_eq!(golds(&isl), (20, 5));
    assert_eq!(state(&isl.stages[0], DOWN), "built", "der Wald behält seine Treppe");
    take_stairs(&mut isl, &data, 1, UP);
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(stages(&isl), (Some(1), Some(0)));
}

/// Verlust von Gold und Material: gilt für beide Monarchen, jeder verliert genau einmal die Hälfte.
#[test]
fn goldverlust_trifft_auch_den_anderen() {
    for stage in [0, 1] {
        let (data, mut isl) = fall_island("resources");
        fall(&mut isl, &data, stage);
        assert_eq!(golds(&isl), (10, 5), "Burg der Stufe {stage}");
        assert_eq!(isl.stock.wood, 10);
        assert_eq!(state(&isl.stages[0], DOWN), "built");
    }
}

/// Fällt die Burg im selben Takt, in dem der andere die Treppe in diese Stufe nimmt, kommt er heil an.
#[test]
fn wechsel_in_den_burgfall_hinein() {
    let (data, mut isl) = fall_island("stage");
    to_stairs(&mut isl, 1, UP);
    isl.stages[0].castle.hp = 0.0;
    tick(&mut isl, &data, &[1]);
    assert_eq!(stages(&isl), (Some(0), Some(0)));
    assert_eq!(golds(&isl), (10, 11));
}

/// Wald ohne Monarch, beschädigter Turm, Bauer mit Hammer, Holz und Gold vorhanden: Wird repariert?
fn repaired_without_king(king_above: bool) -> bool {
    let (data, mut isl) = apart("reparatur", &[0, 1]);
    if !king_above {
        take_stairs(&mut isl, &data, 0, DOWN);
    }
    take_stairs(&mut isl, &data, 1, DOWN);
    let w = &mut isl.stages[0];
    w.enemies.clear();
    let si = build_site(w, "tower");
    w.sites[si].hp = w.sites[si].max_hp * 0.5;
    builder(w);
    run(&mut isl, &data, 90.0);
    let s = &isl.stages[0].sites[si];
    s.hp >= s.max_hp
}

#[test]
fn reparatur_mit_monarch_vor_ort() {
    assert!(repaired_without_king(true));
}

/// Regel (materialien-gebaeude.md § 4): zwei Gold vom reichsten Spieler. Sind beide unten, zahlt niemand, der Wald verfällt.
#[test]
#[ignore = "Befund: In einer Ebene ohne Monarch wird nie repariert, pay_repair sucht den Zahler nur in der eigenen Stufe"]
fn reparatur_ohne_monarch_vor_ort() {
    assert!(repaired_without_king(false));
}

/// Fällt die Burg einer Ebene, in der gerade niemand steht, verlieren beide ihr halbes Gold. Wenigstens einer sollte es
/// erfahren; die Anzeige liest nur die Ereignisse der eigenen Ebene (`hud/state.rs`, `events_of`).
#[test]
#[ignore = "Befund: castleFallen steht nur in der gefallenen Ebene, steht dort niemand, verschwindet das Gold ohne Meldung"]
fn burgfall_ohne_monarch_vor_ort_wird_gemeldet() {
    let (data, mut isl) = fall_island("resources");
    take_stairs(&mut isl, &data, 0, DOWN);
    fall(&mut isl, &data, 0);
    assert_eq!(count(&isl.stages[0].events, "castleFallen"), 1);
    assert_eq!(golds(&isl), (10, 5), "beide verlieren die Hälfte");
    let told = |w: &World| !w.players.is_empty() && count(&w.events, "castleFallen") > 0;
    assert!(isl.stages.iter().any(told), "niemand erfährt davon");
}
