//! B-1452 AC-02: Vom Landstreicher mit Münze bis zum Beruf (Hammer der Werkstatt, Bogen des Bogners).

use super::hammer::spawn_vagrant_with;
use crate::enemies::testutil::*;
use crate::state::{Coin, World};
use crate::world::values_room::values;

/// Ein Landstreicher mit einer Münze daneben, das Werkzeug liegt im Regal von `house`; zwei Spieler stehen abseits.
fn hired(house: &str, stock: impl Fn(&mut World, usize), done: impl Fn(&World, i64) -> bool) {
    let mut w = quiet_world();
    w.cycle_speed = 1e-6;
    let v = values(&w);
    assert!(v.native_rules);
    for pi in [add_player(&mut w), add_player(&mut w)] {
        w.players[pi].x = w.hub_x - 60.0;
    }
    w.troops.clear();
    w.coins.clear();
    w.drops.clear();
    let shop = build_site(&mut w, house);
    stock(&mut w, shop);
    let x = w.sites[shop].x + 8.0;
    let ti = spawn_vagrant_with(&mut w, &v, x, x);
    let (vid, id) = (w.troops[ti].id, w.new_id());
    w.coins.push(Coin {
        id,
        x: x + 1.0,
        ..Coin::default()
    });
    let ready = |w: &World| done(w, vid);
    assert!(run_until(&mut w, 80.0, &ready) >= 0.0, "bleibt ohne Beruf: {house}");
    assert!(w.coins.is_empty(), "Münze nicht geholt");
}

#[test]
fn landstreicher_mit_muenze_holt_den_hammer() {
    let carries = |w: &World, id| w.troops.iter().any(|t| t.id == id && t.hammer);
    hired("workshop", |w, s| w.sites[s].hammers = 1, carries);
}

#[test]
fn landstreicher_mit_muenze_wird_bogenschuetze() {
    let archer = |w: &World, id| w.troops.iter().any(|t| t.id == id && t.kind == "archer");
    hired("bowyer", |w, s| w.sites[s].bows = 1, archer);
}
