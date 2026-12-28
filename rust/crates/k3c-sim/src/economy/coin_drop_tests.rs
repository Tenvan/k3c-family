//! B-1529: Eine hingeworfene Münze bleibt liegen, solange der Werfer dort steht.

use super::collect_coins;
use crate::economy::pay::drop_coin;
use crate::enemies::testutil::{add_player, quiet_world};
use crate::unit::hammer::spawn_vagrant_with;
use crate::world::values_room::values;

#[test]
fn der_werfer_bekommt_die_muenze_erst_nach_dem_weggehen() {
    let mut w = quiet_world();
    std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte")).native_rules = true;
    std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte"))
        .economy
        .drop_pickup_delay_seconds = 1.0;
    w.coins.clear();
    let v = values(&w);
    let pi = add_player(&mut w);
    (w.players[pi].x, w.players[pi].gold) = (100.0, 5);
    drop_coin(&mut w, &v, pi);
    for _ in 0..100 {
        w.time += 0.1;
        collect_coins(&mut w, &v, None);
    }
    assert_eq!(
        (w.players[pi].gold, w.coins.len()),
        (4, 1),
        "im Stehen bleibt sie liegen"
    );
    w.players[pi].x = 110.0;
    w.time += 0.1;
    collect_coins(&mut w, &v, None);
    w.players[pi].x = 100.0;
    w.time += 0.1;
    collect_coins(&mut w, &v, None);
    assert_eq!(
        (w.players[pi].gold, w.coins.len()),
        (5, 0),
        "nach dem Weggehen gehört sie wieder ihm"
    );
}

#[test]
fn der_mitspieler_hebt_sie_nach_der_landung_auf() {
    let mut w = quiet_world();
    std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte")).native_rules = true;
    w.coins.clear();
    let v = values(&w);
    let pi = add_player(&mut w);
    let other = add_player(&mut w);
    (w.players[pi].x, w.players[pi].gold) = (100.0, 5);
    (w.players[other].x, w.players[other].gold) = (100.0, 0);
    drop_coin(&mut w, &v, pi);
    w.time += 1.0;
    collect_coins(&mut w, &v, None);
    assert_eq!((w.players[pi].gold, w.players[other].gold), (4, 1));
}

#[test]
fn vor_der_gruendung_bleibt_die_muenze_fuer_den_mitspieler_frei() {
    let mut w = quiet_world();
    std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte")).native_rules = true;
    std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte"))
        .economy
        .drop_pickup_delay_seconds = 1.0;
    w.coins.clear();
    w.unfounded = true;
    w.gold_pile = 0;
    let v = values(&w);
    let pi = add_player(&mut w);
    let other = add_player(&mut w);
    (w.players[pi].x, w.players[pi].gold) = (100.0, 1);
    (w.players[other].x, w.players[other].gold) = (130.0, 0);
    spawn_vagrant_with(&mut w, &v, 101.0, 101.0);
    drop_coin(&mut w, &v, pi);
    let mut run = |w: &mut crate::state::World| {
        for _ in 0..20 {
            w.time += 0.1;
            collect_coins(w, &v, None);
        }
    };
    run(&mut w);
    assert_eq!(w.coins.len(), 1, "der Werfer steht dabei");
    w.players[other].x = 100.0;
    run(&mut w);
    assert_eq!(w.players[other].gold, 1);
}
