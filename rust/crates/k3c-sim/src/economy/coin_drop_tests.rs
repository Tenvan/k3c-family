//! B-1529: Eine hingeworfene Münze bleibt liegen, solange der Werfer dort steht.

use super::collect_coins;
use crate::economy::pay::{drop_coin, release_pending};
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
    let run = |w: &mut crate::state::World| {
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

/// B-1535: Was beim Loslassen zurückkommt, liegt am Boden, bis der Zahlende weggeht.
#[test]
fn losgelassene_muenzen_bleiben_liegen() {
    let mut w = quiet_world();
    std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte")).native_rules = true;
    w.coins.clear();
    let v = values(&w);
    let pi = add_player(&mut w);
    (w.players[pi].x, w.players[pi].gold) = (100.0, 3);
    spawn_vagrant_with(&mut w, &v, 100.0, 100.0);
    let id = w.troops.last().expect("Landstreicher").id;
    w.troops.last_mut().expect("Landstreicher").paid_gold = 2;
    w.players[pi].pay_key = Some(format!("vagrant:{id}"));
    w.players[pi].pay_amount = 2;
    release_pending(&mut w, &v, None, pi);
    assert_eq!(w.coins.len(), 2, "die Münzen liegen am Boden");
    w.troops.clear();
    for _ in 0..30 {
        w.time += 0.1;
        collect_coins(&mut w, &v, None);
    }
    assert_eq!(
        (w.players[pi].gold, w.coins.len()),
        (3, 2),
        "im Stehen bleiben sie liegen"
    );
}

/// B-1485: Jeder Münzwurf auf den Boden meldet `coinDrop` (und kein `coinGive`), je Spieler einmal.
#[test]
fn der_wurf_auf_den_boden_meldet_coin_drop() {
    let mut w = quiet_world();
    let v = values(&w);
    assert!(v.native_rules);
    let players = [add_player(&mut w), add_player(&mut w)];
    w.events.clear();
    for pi in players {
        w.players[pi].gold = 1;
        drop_coin(&mut w, &v, pi);
    }
    let types: Vec<_> = w.events.iter().filter_map(|e| e.get("type")?.as_str()).collect();
    assert_eq!(types, ["coinDrop", "coinDrop"]);
}
