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

/// Regel (materialien-gebaeude.md § 4): zwei Gold vom reichsten Spieler, auch wenn beide unten sind (B-1435). Wer zahlt,
/// steht in `apart_repair_tests.rs`.
#[test]
fn reparatur_ohne_monarch_vor_ort() {
    assert!(repaired_without_king(false));
}

/// Fällt die Burg einer Ebene, in der gerade niemand steht, verlieren beide ihr halbes Gold. Sie erfahren es in ihrer Ebene;
/// die Anzeige liest nur deren Ereignisse (`hud/state.rs`, `events_of`).
#[test]
fn burgfall_ohne_monarch_vor_ort_wird_gemeldet() {
    let (data, mut isl) = fall_island("resources");
    take_stairs(&mut isl, &data, 0, DOWN);
    fall(&mut isl, &data, 0);
    assert_eq!(count(&isl.stages[0].events, "castleFallen"), 1);
    assert_eq!(golds(&isl), (10, 5), "beide verlieren die Hälfte");
    let told = |w: &World| !w.players.is_empty() && count(&w.events, "castleFallen") > 0;
    assert!(isl.stages.iter().any(told), "niemand erfährt davon");
    let e = &reports(&isl, 1)[0];
    let name = isl.stages[0].biome.name.as_str();
    assert_eq!(
        (fallen(e), &e["biome"], &e["name"]),
        ((0, true), &"forest".into(), &name.into())
    );
    assert_eq!(
        lost(e),
        (vec![0, 1], true, false),
        "halbes Gold, halber Vorrat, keine Bauten"
    );
}

/// Die Meldungen zum Burgfall, die Könige der Stufe lesen.
fn reports(isl: &Island, stage: usize) -> Vec<Event> {
    let all = isl.stages[stage].events.iter();
    all.filter(|e| e["type"] == "castleFallen").cloned().collect()
}

/// Welche Burg fiel (Tiefe) und ob die Meldung aus einer anderen Stufe kommt.
fn fallen(e: &Event) -> (i64, bool) {
    (e["depth"].as_i64().expect("Tiefe"), e.contains_key("far"))
}

/// Was die Meldung als verloren nennt: Könige mit Goldverlust, Vorrat, Bauten und Truppen.
fn lost(e: &Event) -> (Vec<i64>, bool, bool) {
    let gold = e["gold"]
        .as_array()
        .expect("Könige")
        .iter()
        .filter_map(serde_json::Value::as_i64);
    (gold.collect(), e["stock"] == true, e["hub"] == true)
}

/// Könige in Höhle und Mine: Jeder liest in seiner Ebene, welche Burg fiel. Steht einer am Ort, kommt die Meldung dort
/// nicht doppelt.
#[test]
fn burgfall_erreicht_jeden_koenig_in_seiner_ebene() {
    let (data, mut isl) = split("drei", &[0, 1, 2]);
    isl.options.defeat = "resources".into();
    take_stairs(&mut isl, &data, 1, DOWN);
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(stages(&isl), (Some(1), Some(2)));
    let told = |isl: &Island| [0, 1, 2].map(|i| reports(isl, i).iter().map(fallen).collect::<Vec<_>>());
    fall(&mut isl, &data, 0);
    assert_eq!(told(&isl), [[(0, false)], [(0, true)], [(0, true)]]);
    assert_eq!(
        reports(&isl, 2)[0]["stage"],
        2,
        "das Ereignis gehört zur Stufe des Lesers"
    );
    fall(&mut isl, &data, 2);
    assert_eq!(told(&isl), [vec![], vec![(2, true)], vec![(2, false)]]);
    tick(&mut isl, &data, &[]);
    assert_eq!(told(&isl), [vec![], vec![], vec![]], "nur in diesem Takt");
}

/// Stufenverlust: Nur der König vor Ort verliert Gold. Der andere erfährt vom Hub und vom halben Vorrat.
#[test]
fn burgfall_im_stufenverlust_nennt_gold_nur_vor_ort() {
    let (data, mut isl) = fall_island("stage");
    fall(&mut isl, &data, 0);
    assert_eq!(golds(&isl), (10, 11));
    for stage in [0, 1] {
        assert_eq!(lost(&reports(&isl, stage)[0]), (vec![0], true, true), "Stufe {stage}");
    }
}

/// Wer im Takt des Burgfalls die Treppe nimmt, liest unten, dass sein Gold halbiert ist.
#[test]
fn burgfall_erreicht_auch_den_der_gerade_geht() {
    let (data, mut isl) = fall_island("stage");
    to_stairs(&mut isl, 0, DOWN);
    isl.stages[0].castle.hp = 0.0;
    tick(&mut isl, &data, &[0]);
    assert_eq!((stages(&isl), golds(&isl)), ((Some(1), Some(1)), (10, 11)));
    let all = reports(&isl, 1);
    assert_eq!(all.iter().map(fallen).collect::<Vec<_>>(), [(0, true)]);
    assert_eq!(lost(&all[0]).0, [0]);
}

/// Zwei Burgen im selben Takt: Jede Ebene meldet beide, das Gold ist zweimal halbiert.
#[test]
fn zwei_burgen_fallen_im_selben_takt() {
    let (data, mut isl) = fall_island("resources");
    isl.stages.iter_mut().for_each(|w| w.castle.hp = 0.0);
    tick(&mut isl, &data, &[]);
    assert_eq!(golds(&isl), (5, 2));
    assert_eq!(isl.stock.wood, 5);
    let told = [0, 1].map(|i| reports(&isl, i).iter().map(fallen).collect::<Vec<_>>());
    assert_eq!(told, [[(0, false), (1, true)], [(1, false), (0, true)]]);
}

/// In einer geschützten Nacht und mit leeren Händen geht nichts verloren, die Meldung behauptet es auch nicht.
#[test]
fn burgfall_nennt_nur_was_wirklich_verloren_geht() {
    let (data, mut isl) = fall_island("resources");
    king_mut(&mut isl, 0).gold = 0;
    isl.stock = Stock::default();
    fall(&mut isl, &data, 0);
    assert_eq!(
        lost(&reports(&isl, 1)[0]),
        (vec![1], false, false),
        "nur einer hatte Gold"
    );
    let (data, mut isl) = fall_island("stage");
    isl.options.grade = "easy".into();
    before_phase(&mut isl, 2);
    run(&mut isl, &data, 0.1);
    assert_eq!(
        (isl.stages[0].cycle.phase.as_str(), isl.stages[0].cycle.day),
        ("night", 1)
    );
    let before = (golds(&isl), isl.stock.clone());
    fall(&mut isl, &data, 0);
    assert_eq!((golds(&isl), isl.stock.clone()), before, "geschützte Nacht");
    assert_eq!(lost(&reports(&isl, 1)[0]), (vec![], false, false));
}

/// Ohne native Regeln bleibt das Ereignis wie in Go: ohne Angaben und nur in der gefallenen Stufe.
#[test]
fn burgfall_ohne_native_regeln_wie_in_go() {
    let (data, mut isl) = fall_island("resources");
    let mut v = (*isl.values()).clone();
    v.native_rules = false;
    let v = std::sync::Arc::new(v);
    isl.stages.iter_mut().for_each(|w| w.vals = Some(v.clone()));
    fall(&mut isl, &data, 0);
    let keys: Vec<Vec<String>> = reports(&isl, 0).iter().map(|e| e.keys().cloned().collect()).collect();
    assert_eq!(keys, [["stage", "type"]]);
    assert!(reports(&isl, 1).is_empty());
}
