//! B-1545: bauen, wo ein Dämonenportal fiel.

use super::super::testutil::portal_stage;
use super::*;
use crate::combat::spots::pay_combat;
use crate::state::Player;

#[test]
fn bauen_wo_das_daemonenportal_fiel() {
    let (mut w, v) = portal_stage();
    let mut v = (*v).clone();
    v.native_rules = true;
    (v.economy.combat.gate_cost, v.economy.combat.gate_offset_units) = (8, -9.0);
    v.economy.pay_range_units = 1.5;
    w.unfounded = false;
    w.players.push(Player::default());
    let ruin = w.hub_x + 40.0;
    w.portals_down = vec![ruin];
    let spot = build_spots(&w, &v)[0];
    for _ in 0..v.economy.combat.gate_cost {
        pay_combat(&mut w, &v, 0, &spot);
    }
    assert_eq!(w.gates, [ruin]);
    assert!(build_spots(&w, &v).is_empty());

    let town = w.hub_x + v.economy.combat.gate_offset_units;
    assert_eq!(gates(&w, &v), [town, ruin]);
}
