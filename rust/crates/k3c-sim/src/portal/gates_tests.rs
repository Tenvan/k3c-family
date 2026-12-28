//! B-1545: bauen, wo ein Dämonenportal fiel, und in Blickrichtung springen.

use super::super::testutil::portal_stage;
use super::*;
use crate::combat::spots::pay_combat;
use crate::state::Player;

#[test]
fn bauen_und_in_blickrichtung_springen() {
    let (mut w, v) = portal_stage();
    let mut v = (*v).clone();
    v.native_rules = true;
    (v.economy.combat.gate_cost, v.economy.combat.gate_offset_units) = (8, -9.0);
    v.economy.pay_range_units = 1.5;
    w.unfounded = false;
    w.players.push(Player::default());
    let ruin = w.hub_x + 40.0;
    w.portals_down = vec![ruin];
    let town = w.hub_x + v.economy.combat.gate_offset_units;
    assert_eq!(
        destination(&w, &v, town, 1),
        None,
        "ein Portal allein führt nirgends hin"
    );

    let spot = build_spots(&w, &v)[0];
    for _ in 0..v.economy.combat.gate_cost {
        pay_combat(&mut w, &v, 0, &spot);
    }
    assert_eq!(w.gates, [ruin]);
    assert!(build_spots(&w, &v).is_empty());

    w.players[0].x = town;
    w.players[0].facing = 1;
    assert!(step_travel(&mut w, &v, None, 0, (true, true)));
    assert_eq!(w.players[0].x, ruin);
    assert!(
        step_travel(&mut w, &v, None, 0, (true, false)),
        "Festhalten wirft nichts und springt nicht"
    );
    assert_eq!(w.players[0].x, ruin);
    assert_eq!(destination(&w, &v, ruin, 1), Some(town), "am Ende herum");
}
