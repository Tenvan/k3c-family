//! B-1506: Ein Zauber wirkt erst beim Einschlag.

use super::{flight, step_casts};
use crate::enemies::testutil::{DT, quiet_world};
use crate::skills::step_skills;
use crate::skills::testutil::*;
use crate::world::vals;

#[test]
fn feuerball_wirkt_erst_beim_einschlag() {
    let mut w = quiet_world();
    let pi = caster_player(&mut w);
    let at = w.players[pi].x + 3.0;
    let ei = tough_enemy(&mut w, at);
    let full = w.enemies[ei].hp;
    let v = vals(&w);
    step_skills(&mut w, &v, pi, &skill_cmd(1), DT);
    assert_eq!(w.enemies[ei].hp, full, "noch unterwegs");
    step_casts(&mut w, flight("fireball").unwrap_or(0.0));
    assert!(w.enemies[ei].hp < full, "angekommen");
    assert!(w.combat.casts.is_empty());
}

#[test]
fn der_einschlag_bleibt_am_gezielten_ort() {
    let mut w = quiet_world();
    let pi = caster_player(&mut w);
    let at = w.players[pi].x + 3.0;
    let ei = tough_enemy(&mut w, at);
    let full = w.enemies[ei].hp;
    let v = vals(&w);
    step_skills(&mut w, &v, pi, &skill_cmd(1), DT);
    w.enemies[ei].x = at + 5.0; // aus dem Umkreis gelaufen
    step_casts(&mut w, 10.0);
    assert_eq!(w.enemies[ei].hp, full, "daneben");
}

/// B-1506 AC-02: Die Heilung wirkt erst, wenn der Zauber ankommt.
#[test]
fn heilung_wirkt_erst_bei_ankunft() {
    let mut w = quiet_world();
    let pi = crate::enemies::testutil::add_player(&mut w);
    let other = crate::enemies::testutil::add_player(&mut w);
    crate::island::testutil::add_pool_points(&mut w, 7);
    let skills = [
        "heal",
        "groupHeal",
        "healingAura",
        "blessings",
        "divineShield",
        "holyGround",
        "resurrection",
    ];
    crate::island::testutil::must_learn(&mut w, pi, &skills);
    let px = w.players[pi].x;
    w.players[other].x = px;
    let ti = troop_at(&mut w, px + 3.0, 3.0);
    let v = vals(&w);
    step_skills(&mut w, &v, pi, &skill_cmd(1), DT);
    assert_eq!(w.troops[ti].hp, 3.0, "noch unterwegs");
    step_casts(&mut w, flight("heal").unwrap_or(0.0));
    assert!(w.troops[ti].hp > 3.0, "angekommen");
    assert!(w.combat.casts.is_empty());
}
