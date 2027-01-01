//! B-1524/B-1525 AC-01: Nach Speichern und Laden stehen die festen Lager an ihrem Platz, je Seite höchstens eins;
//! ein gefallenes kommt nicht wieder.

use super::{begin_new, found};
use crate::island::testutil::{load_island, new_island, save_json, test_data};
use crate::island::{Island, add_island_player};

/// Abstände der Lager zur Hub-Mitte, von links nach rechts.
fn camps(isl: &Island) -> Vec<f64> {
    let w = &isl.stages[0];
    let mut xs: Vec<f64> = w.camps.iter().map(|c| c.x - w.hub_x).collect();
    xs.sort_by(f64::total_cmp);
    xs
}

#[test]
fn lager_bleiben_nach_dem_laden_und_gefallene_weg() {
    let mut data = test_data();
    let hub = serde_json::json!({ "campOffsetUnits": 135 }); // wie in den Welten-Dateien
    let overrides = data.standard_world.overrides.get_or_insert_with(Default::default);
    overrides.insert("hub".into(), hub);
    let mut isl = new_island(&data, "lagerstand", &[0, 1]);
    begin_new(&mut isl);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    assert_eq!(camps(&isl), [-135.0, 135.0]);
    let fresh = load_island(&data, &save_json(&isl, "t"));
    assert_eq!(camps(&fresh), [-135.0, 135.0], "vor der Gründung geladen");

    let w = &mut isl.stages[0];
    found(w);
    let v = crate::world::values_room::values(w);
    // ohne Wächterbaum fällt das linke Lager
    let left = w.camps.iter().position(|c| c.x < w.hub_x).expect("linkes Lager");
    crate::unit::camp_guard::step_native_rules(w, &v);
    (w.camps[left].armed, w.camps[left].guards) = (true, Vec::new());
    crate::unit::camp_guard::step_native_rules(w, &v);
    assert_eq!(camps(&isl), [135.0]);
    let loaded = load_island(&data, &save_json(&isl, "t"));
    assert_eq!(camps(&loaded), [135.0], "gefallen bleibt gefallen");
}
