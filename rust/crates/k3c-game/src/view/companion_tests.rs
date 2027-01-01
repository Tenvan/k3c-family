use super::*;

#[test]
fn der_begleiter_nimmt_die_tasten_des_monarchen() {
    let c = Command {
        move_: -3.0,
        sprint: true,
        pay: true,
        attack: true,
        ..Command::default()
    };
    let b = c.companion();
    assert!((b.move_x + 1.0).abs() < 1e-9 && b.sprint && b.pay && b.attack && !b.heal && !b.swap);
    let of = |skill: i64, swap: bool| Command { skill, swap, ..c }.companion();
    assert!(of(1, false).heal && !of(2, false).heal && !of(3, false).heal);
    assert!(of(2, true).swap && !of(1, false).swap);
}

#[test]
fn nummern_gibt_es_nur_fuer_begleiter() {
    let all: Vec<_> = (-1..6).map(number).collect();
    assert_eq!(all, [None, None, None, Some(0), Some(1), None, None]);
}
