//! B-1008: Die verlorene Krone übersteht Speichern und Laden (`IslandPlayerSave::crown_x`); danach liegt sie am Boden.

use super::testutil::*;
use super::{Island, add_island_player};
use crate::crown::{CROWN_ENEMY, CROWN_FLYING, CROWN_GROUND, CROWN_PLAYER, step_crowns};
use crate::island::switch_testutil::fell;
use crate::state::shared::Crown;

const AT: &str = "2026-11-19T12:00:00Z";

fn reload(isl: &Island) -> Island {
    load_island(&test_data(), &save_json(isl, AT))
}

/// Zwei Monarchen in Stufe 0; dem zweiten fehlt die Krone in der Lage `state`.
fn robbed(state: &str, x: f64, to_x: f64) -> Island {
    let mut isl = must_island(&test_data(), "krone", &[0]);
    add_island_player(&mut isl, 0);
    let pi = add_island_player(&mut isl, 0);
    let carrier = isl.stages[0].players[0].id;
    isl.stages[0].players[pi].crown = Some(Crown {
        owner: 1,
        state: state.into(),
        x,
        to_x,
        carrier,
        ..Crown::default()
    });
    isl
}

fn crowns(isl: &Island) -> Vec<Option<(String, f64)>> {
    let all = isl.stages[0].players.iter();
    all.map(|p| p.crown.as_ref().map(|c| (c.state.clone(), c.x))).collect()
}

/// Eine Krone am Boden liegt nach Speichern und Laden noch am selben Ort; der Monarch bleibt ohne Krone (B-1008).
#[test]
fn crown_on_ground_survives_save_and_load() {
    let data = test_data();
    let mut isl = must_island(&data, "krone", &[0]);
    let pi = add_island_player(&mut isl, 0);
    fell(&mut isl.stages[0], pi);
    let x = isl.stages[0].players[pi].crown.as_ref().map(|c| c.x);
    assert!(x.is_some(), "Vorbedingung: Krone liegt am Boden");

    let loaded = load_island(&data, &save_json(&isl, "2026-11-19T12:00:00Z"));
    let p = &loaded.stages[0].players[pi];
    assert_eq!(
        p.crown.as_ref().map(|c| c.x),
        x,
        "Krone nach dem Laden weg oder verschoben"
    );
}

/// Beim Gegner, beim Mitspieler oder im Flug: Nach dem Laden liegt sie dort, wo sie war oder landet.
#[test]
fn getragene_und_fliegende_krone_liegt_am_boden() {
    for (state, to_x, want) in [
        (CROWN_ENEMY, 0.0, 70.0),
        (CROWN_PLAYER, 0.0, 70.0),
        (CROWN_FLYING, 76.0, 76.0),
    ] {
        let isl = robbed(state, 70.0, to_x);
        let want = [None, Some((CROWN_GROUND.to_string(), want))];
        let loaded = reload(&isl);
        assert_eq!(crowns(&loaded), want, "{state}");
        assert_eq!(crowns(&reload(&loaded)), want, "{state}: zweites Laden");
    }
}

#[test]
fn der_besitzer_hebt_sie_nach_dem_laden_auf() {
    let mut isl = reload(&robbed(CROWN_ENEMY, 70.0, 0.0));
    let v = isl.values();
    let w = &mut isl.stages[0];
    step_crowns(w, &v, DT);
    assert!(w.players[1].crown.is_some(), "sie liegt, bis er da ist");
    w.players[1].x = 70.0;
    step_crowns(w, &v, DT);
    assert!(w.players[1].crown.is_none(), "aufgehoben");
}

#[test]
fn stand_ohne_feld_laedt_mit_krone_und_x_bleibt_in_der_stufe() {
    let isl = must_island(&test_data(), "krone", &[0]);
    let width = isl.stages[0].width_units;
    let mut plain = isl;
    add_island_player(&mut plain, 0);
    let text = save_json(&plain, AT);
    assert!(!text.contains("crownX"), "ohne verlorene Krone kein Feld");
    assert_eq!(crowns(&load_island(&test_data(), &text)), [None]);
    for (x, want) in [(-5.0, 0.0), (width + 50.0, width)] {
        let loaded = reload(&robbed(CROWN_GROUND, x, 0.0));
        assert_eq!(crowns(&loaded)[1], Some((CROWN_GROUND.to_string(), want)));
    }
}
