//! Tests zu `tavern.rs` (Go: `building_tavern_test.go`, W3.1, B-116/AC-01, Sprint W3 AC-01): Die gebaute Taverne liefert bei
//! jedem Morgengrauen Landstreicher bis zum Maximum (Q30), Werte aus data/buildings.json › tavern.vagrants.

use super::tavern::{vagrants_at, wander_radius};
use super::testutil::*;
use crate::enemies::testutil::step;
use crate::state::World;
use crate::state::common::destroy_site;
use crate::unit::spawn_vagrant;
use crate::world::base::base;
use crate::world::cycle::{cycle_at, cycle_phases};
use crate::world::vals;

/// Go: `toDawn` rechnet bis zum nächsten Tagesanbruch (Beginn des Morgengrauens).
fn to_dawn(w: &mut World) {
    let dn = base().expect("eingebettete Daten").day_night.clone();
    let (phases, length) = cycle_phases(&dn);
    let now = w.time * w.cycle_speed;
    let mut target = (now / length).floor() * length + phases[3].start;
    if target <= now + 2.0 * DT * w.cycle_speed {
        target += length;
    }
    w.time = target / w.cycle_speed - 2.0 * DT;
    w.cycle = cycle_at(&dn, w.time * w.cycle_speed);
    for _ in 0..10 {
        step(w, None, DT);
        if has_event(&w.events, "dawn") {
            return;
        }
    }
    panic!("kein dawn");
}

#[test]
fn taverne_landstreicher_je_dawn_bis_max() {
    let mut w = quiet_world();
    crate::island::testutil::go_rules(&mut w); // mit nativen Regeln unzerstörbar (B-1448)
    add_player(&mut w);
    add_player(&mut w);
    let v = vals(&w).buildings["tavern"].vagrants.clone();
    let tavern = hub_site_of(&w, "tavern");
    let tx = w.sites[tavern].x;
    to_dawn(&mut w);
    assert_eq!(vagrants_at(&w, tx), 0, "ungebaut: Landstreicher an der Taverne");
    built(&mut w.sites[tavern]);
    for day in 1..=(v.max + 1) {
        to_dawn(&mut w);
        let want = (day * v.per_dawn).min(v.max);
        assert_eq!(vagrants_at(&w, tx), want, "Tag {day}");
    }
    for t in &w.troops {
        assert!(
            t.anchor_x != tx || (t.x - tx).abs() <= v.wander_units,
            "Landstreicher bei {}, außerhalb von {tx} ± {}",
            t.x,
            v.wander_units
        );
    }
    let id = w.sites[tavern].id;
    destroy_site(&mut w, id);
    w.troops.clear();
    to_dawn(&mut w);
    assert_eq!(vagrants_at(&w, tx), 0, "zerstört: Landstreicher an der Taverne");
}

/// Eigener Test (ohne Go-Gegenstück, läuft ohne `create_world`): `vagrants_at` zählt die an `x` gebundenen Landstreicher,
/// `wander_radius` gibt Taverne und Camp ihren Radius.
#[test]
fn vagrants_at_und_wander_radius() {
    let mut w = bare_world();
    let v = vals(&w);
    let hub = w.hub_x;
    built_site(&mut w, "tavern", hub + 50.0);
    let at_tavern = spawn_vagrant(&mut w, hub + 50.0, hub + 51.0);
    let at_camp = spawn_vagrant(&mut w, hub + 90.0, hub + 90.0);
    let peasant = spawn_vagrant(&mut w, hub + 50.0, hub + 50.0);
    w.troops[peasant].serve();
    assert_eq!(vagrants_at(&w, hub + 50.0), 1, "Bauern zählen nicht");
    assert_eq!(vagrants_at(&w, hub + 90.0), 1);
    assert_eq!(vagrants_at(&w, hub + 10.0), 0);
    assert_eq!(
        wander_radius(&w, at_tavern),
        v.buildings["tavern"].vagrants.wander_units
    );
    assert_eq!(wander_radius(&w, at_camp), v.economy.recruit_camp.wander_units);
}

/// B-1558: Ein Gast der Taverne holt keine Münzen; er wird direkt bezahlt und ist mit dem vollen Preis Bürger.
#[test]
fn gast_der_taverne_wird_direkt_angeworben() {
    let mut w = quiet_world();
    add_player(&mut w);
    let v = vals(&w);
    let tavern = hub_site_of(&w, "tavern");
    built(&mut w.sites[tavern]);
    let tx = w.sites[tavern].x;
    spawn_vagrant(&mut w, tx, tx);
    let guest = w.troops.len() - 1;
    (w.troops[guest].x, w.troops[guest].anchor_x) = (tx, tx);
    (w.players[0].x, w.players[0].gold) = (tx, 10);
    let cost = v.buildings["tavern"].vagrants.cost;
    for _ in 0..cost {
        crate::economy::pay_one_coin(&mut w, &v, None, 0);
    }
    assert!(!w.troops[guest].wild, "angeworben");
    assert_eq!(w.players[0].gold, 10 - cost);
}
