//! B-1437 AC-02 und B-1448 AC-01: Was ein Umzug mit Boden, Arbeitern, Gatter und Ruinen macht, je zwei Könige auf zwei Ebenen.

use super::super::house_testutil::*;
use super::super::houses::HOUSES;
use super::house_move_tests::{at, load, steps};
use super::*;
use crate::dev::dev_build_all;
use crate::island::storage::{capacity, deposit_point};
use crate::island::testutil::*;
use crate::state::mount_view::MountGate;
use crate::state::{Job, ResourceNode};

/// B-1437: Bäume und Felsen am neuen Ort verschwinden, Aufträge daran enden; ein Haus ohne Platz löst seine Aufträge.
#[test]
fn umzug_raeumt_den_boden_und_loest_auftraege() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    let s = house(w, "workshop", -1.0).expect("Werkstatt");
    let (house_id, x) = (s.id, s.x);
    let node = w.new_id();
    w.nodes.push(ResourceNode {
        id: node,
        kind: "tree".into(),
        x: x + 1.0,
        ..ResourceNode::default()
    });
    let chop = worker(
        w,
        x,
        Job {
            r#type: "gather".into(),
            node_id: node,
            ..Job::default()
        },
    );
    let fetch = worker(
        w,
        x,
        Job {
            r#type: "fetchHammer".into(),
            site_id: house_id,
            ..Job::default()
        },
    );
    settle(w);
    assert!(w.node(node).is_none() && w.troops[chop].job.is_none());
    assert!(w.troops[fetch].job.is_some());
    for d in [9.0, 13.0, 17.0, 21.0, 25.0, 29.0, 33.0, 37.0, 41.0] {
        wall_at(w, -1.0, d);
    }
    settle(w);
    assert!(house(w, "workshop", -1.0).is_none() && w.troops[fetch].job.is_none());
    steps(&mut isl, 2.0); // kein Absturz mit fehlenden Häusern
}

/// B-1391/AC-03: Handwerker legen im Lager ihrer Seite ab, zwei Könige in zwei Ebenen; jedes Lager zählt einzeln.
#[test]
fn handwerker_liefern_im_lager_ihrer_seite() {
    let mut isl = island();
    let data = test_data();
    let empty = on_stage(&mut isl, &data, 0, |w, r| capacity(w, &vals(w), Some(r))).expect("Insel");
    for stage in [0, 1] {
        let w = &mut isl.stages[stage];
        w.hub_level = 2;
        for side in SIDES {
            let wall = plots(w, "wall", side)[0];
            build(w, wall);
            settle(w);
            let x = house(w, "storage", side).expect("Lager").x;
            let outside = w.site(wall).expect("Mauer").x + side * 4.0;
            assert_eq!(deposit_point(w, outside), x, "Seite {side}");
            worker(w, outside, load(5));
        }
    }
    let full = on_stage(&mut isl, &data, 0, |w, r| capacity(w, &vals(w), Some(r))).expect("Insel");
    let per = vals(&isl.stages[0]).economy.storage.per_storage;
    assert_eq!(full - empty, 4 * per, "vier Lager einzeln");
    let wood = isl.stock.wood;
    steps(&mut isl, 14.0);
    assert_eq!(isl.stock.wood - wood, 20, "vier Träger mit je 5 Holz haben abgeliefert");
}

/// B-1391/AC-03: Zieht das Lager um, während jemand trägt, geht er zum neuen Ort.
#[test]
fn traeger_geht_zum_neuen_ort() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    w.hub_level = 2;
    let walls = plots(w, "wall", 1.0);
    let outer = *walls.last().expect("Mauern");
    let from = w.site(outer).expect("Mauer").x - 6.0;
    let ti = worker(w, from, load(5));
    build(w, walls[0]);
    settle(w);
    let old = at(w, "storage", 1.0);
    steps(&mut isl, 0.5);
    build(&mut isl.stages[0], outer);
    steps(&mut isl, 1.1);
    let w = &isl.stages[0];
    let new = house(w, "storage", 1.0).expect("Lager").x;
    assert!(out(w, 1.0, new) > old + 20.0);
    assert_eq!(deposit_point(w, w.troops[ti].x), new);
    let wood = isl.stock.wood;
    steps(&mut isl, 12.0);
    assert_eq!(isl.stock.wood - wood, 5, "am neuen Ort abgeliefert");
}

/// B-1391: Das Reittier-Gatter steht so, dass sich seine Reichweite mit keinem Zahlziel berührt, auch nicht mit einem Haus
/// hinter irgendeiner Mauer; sonst kaufte die Zahltaste dort das Reittier.
#[test]
fn das_gatter_der_reittiere_liegt_neben_keinem_zahlziel() {
    for id in ["sengoku", "nil"] {
        let (data, world) = game_world(id);
        for seed in 0..40 {
            let w = &mut game_island(&data, &world, &format!("gatter-{seed}")).stages[0];
            let gate = w.mount_gate.clone().expect("Gatter").x;
            let clear = |w: &World| {
                for s in &w.sites {
                    let near = (s.x - gate).abs();
                    assert!(
                        near >= 4.5 - 1e-9,
                        "{id} {seed}: {} {near} Units neben dem Gatter",
                        s.kind
                    );
                }
            };
            clear(w);
            for side in SIDES {
                for wi in plots(w, "wall", side) {
                    build(w, wi);
                    settle(w);
                    clear(w);
                }
            }
        }
    }
}

/// B-1391: Ein Haus steht nie in der Reichweite des Gatters.
#[test]
fn haeuser_weichen_dem_gatter_der_reittiere_aus() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    w.hub_level = 2;
    for side in SIDES {
        let outer = *plots(w, "wall", side).last().expect("Mauern");
        build(w, outer);
        settle(w);
        let gate = house(w, "storage", side).expect("Lager").x;
        w.mount_gate = Some(MountGate {
            x: gate,
            range: 2.5,
            ..MountGate::default()
        });
        settle(w);
        for s in w.sites.iter().filter(|s| is_house(&s.kind)) {
            assert!((s.x - gate).abs() >= 4.5, "{} am Gatter", s.kind);
        }
        w.mount_gate = None;
    }
}

/// B-1448: Der Cheat füllt auch auf Stufe 5 jede Art mindestens einmal; Häuser stehen auf der Stufe des Hubs.
#[test]
fn volle_ausbaustufe_hat_jede_art() {
    let mut isl = island();
    assert!(dev_build_all(&mut isl, 5));
    for kind in HOUSES {
        let s = isl.stages[0].sites.iter().find(|s| s.kind == kind).expect(kind);
        assert_eq!(s.state, "built");
    }
}

/// B-1448: Häuser aus Ruinen des Levels sind mit nativen Regeln Kulisse: kein Platz, kein Zahlziel, keine Wirkung.
#[test]
fn haeuser_aus_ruinen_sind_kulisse() {
    let data = test_data();
    let opts = crate::island::CreateOptions {
        planned: Some([(0, crate::building::testutil::ruin_fixture_plan())].into()),
        ..Default::default()
    };
    let isl = crate::island::create_island(&data, &standard_world(&data), "ruine-1", &[0], 1.0, opts).expect("Insel");
    let w = &isl.stages[0];
    assert_eq!(w.scenery.len(), 3);
    assert!(!w.sites.iter().chain(&w.parked).any(|s| s.ruin));
}
