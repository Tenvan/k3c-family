use super::*;

fn stop(depth: i64, x: f64, price: i64) -> GateStop {
    GateStop {
        depth,
        x,
        price,
        here: price == 0,
        ..GateStop::default()
    }
}

fn map(gold: i64) -> GateMap {
    let stops = vec![stop(0, 10.0, 4), stop(0, 20.0, 0), stop(0, 30.0, 2), stop(1, 28.0, 10)];
    GateMap { stops, gold }
}

#[test]
fn waehlen_reisen_und_letztes_ziel_merken() {
    let mut m = GateMenu::default();
    m.open(map(10));
    assert_eq!(m.cursor, 2, "vorgewählt ist das billigste");
    assert_eq!(m.step(&[Action::Down]), GateStep::Moved);
    assert_eq!(m.step(&[Action::Confirm]), GateStep::Travel(1, 28.0));
    m.open(map(10));
    assert_eq!(m.cursor, 3, "beim nächsten Mal das letzte Ziel");
    assert_eq!(m.step(&[Action::Up]), GateStep::Moved);
    assert_eq!(m.cursor, 2);
}

#[test]
fn zu_teuer_oder_hier_wird_abgelehnt_und_b_schliesst() {
    let mut m = GateMenu::default();
    m.open(map(3));
    m.step(&[Action::Left]);
    assert_eq!(m.step(&[Action::Confirm]), GateStep::Denied, "hier");
    m.step(&[Action::Left]);
    assert_eq!(m.step(&[Action::Confirm]), GateStep::Denied, "zu teuer");
    assert_eq!(m.step(&[Action::Back]), GateStep::Closed);
    assert!(m.map.is_none());
}
