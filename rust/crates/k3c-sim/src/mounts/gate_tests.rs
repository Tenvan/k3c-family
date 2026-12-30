//! Das Gatter (RU62.8, AC-04; B-1423): höchstens eines je Stufe, Mindestabstand zum Hub, gleicher Seed gleiche Stelle; ohne
//! native Regeln keines.

use super::gate::{EDGE_MARGIN_UNITS, gate_x};
use super::testutil::{gate, mounts_data, mounts_island};
use crate::island::switch_testutil::{gate_island, test_islands};
use crate::island::testutil::{test_data, without_native};

#[test]
fn gatter_eines_je_stufe() {
    let data = mounts_data();
    let (_, isl, _) = mounts_island(&data, 1);
    let gates = isl
        .stages
        .iter()
        .map(|w| w.mount_gate.as_ref().map(|g| g.mount.as_str()));
    assert_eq!(
        gates.collect::<Vec<_>>(),
        [Some("camel"), Some("wolf")],
        "Tiefe 0 und 1"
    );
    let g = gate(&isl);
    assert_eq!((g.mount.as_str(), g.sprite.as_str(), g.price), ("camel", "camel", 40));
    assert!(g.range > 0.0);
    assert!(
        isl.stages.iter().all(|w| w.mounts_cfg.is_some()),
        "Katalog in jeder Stufe"
    );
}

#[test]
fn gatter_mindestabstand_zum_hub_und_im_spielfeld() {
    let data = mounts_data();
    let world = data.world();
    let min = data.mounts.mount_gate.min_hub_distance_units;
    for n in 0..24 {
        let isl = crate::island::create_island_in(
            &data,
            &world,
            &format!("gatter-{n}"),
            &[0, 1],
            crate::island::testutil::ISLAND_SPEED,
            crate::island::CreateOptions::default(),
        )
        .expect("Insel");
        let w = &isl.stages[0];
        let g = w.mount_gate.clone().expect("Gatter");
        assert!(
            (g.x - w.hub_x).abs() >= min,
            "Seed {n}: Abstand {}",
            (g.x - w.hub_x).abs()
        );
        assert!(
            g.x >= EDGE_MARGIN_UNITS && g.x <= w.width_units - EDGE_MARGIN_UNITS,
            "Seed {n}: x {} außerhalb 0..{}",
            g.x,
            w.width_units
        );
    }
}

#[test]
fn gatter_gleicher_seed_gleiche_stelle() {
    let data = mounts_data();
    let world = data.world();
    let make = |seed: &str| {
        let isl = crate::island::create_island_in(
            &data,
            &world,
            seed,
            &[0, 1],
            crate::island::testutil::ISLAND_SPEED,
            crate::island::CreateOptions::default(),
        )
        .expect("Insel");
        isl.stages[0].mount_gate.clone().expect("Gatter").x
    };
    assert_eq!(make("alpha"), make("alpha"));
    let xs: Vec<f64> = (0..8).map(|n| make(&format!("s{n}"))).collect();
    assert!(
        xs.windows(2).any(|p| p[0] != p[1]),
        "verschiedene Seeds streuen: {xs:?}"
    );
}

#[test]
fn gatter_x_ohne_platz_steht_am_fernen_rand() {
    // Welt 100 breit, Hub in der Mitte, Mindestabstand 60: links und rechts passt nichts
    let x = gate_x("s", 0, (10.0, 90.0), 50.0, 60.0);
    assert!(x == EDGE_MARGIN_UNITS || x == 100.0 - EDGE_MARGIN_UNITS, "{x}");
    // Hub nahe links: nur rechts ist Platz
    let x = gate_x("s", 0, (10.0, 390.0), 20.0, 40.0);
    assert!((60.0..=390.0).contains(&x), "{x}");
    // gleiche Eingabe, gleiches Ergebnis
    let again = || gate_x("t", 0, (10.0, 290.0), 150.0, 40.0);
    assert_eq!(again(), again());
}

#[test]
fn ohne_tier_der_welt_kein_gatter_oben_und_ohne_native_regeln_gar_keins() {
    let data = test_data(); // `test` nennt kein Reittier
    let (world, _) = test_islands(&data);
    let isl = gate_island(&data, &world, 1);
    assert!(isl.stages[0].mount_gate.is_none());
    let isl = gate_island(&data, &without_native(world), 1);
    assert!(
        isl.stages
            .iter()
            .all(|w| w.mount_gate.is_none() && w.mounts_cfg.is_none())
    );
}

/// Eine Insel mit zwei Spielern, dazu Bauplätze an den Stellen `at`; danach sucht das Gatter seinen Platz.
fn crowded(at: impl Fn(&crate::state::World) -> Vec<f64>) -> crate::island::Island {
    let data = mounts_data();
    let (_, mut isl, _) = mounts_island(&data, 2);
    let w = &mut isl.stages[0];
    for x in at(w) {
        let site = crate::world::empty_site(w, "tower", x);
        w.sites.push(site);
    }
    isl.clear_mount_gates(&data);
    isl
}

/// B-1423: Steht am Gatter ein Zahlziel, rückt es gerade so weit weg, dass sich die Reichweiten nicht berühren.
#[test]
fn gatter_rueckt_zum_naechsten_freien_platz() {
    let data = mounts_data();
    let before = gate(&mounts_island(&data, 2).1).x;
    let isl = crowded(|_| vec![before]);
    let (w, x) = (&isl.stages[0], gate(&isl).x);
    let reach = gate(&isl).range + crate::world::vals(w).economy.pay_range_units;
    assert!(
        (x - before).abs() >= reach - 1e-9 && (x - before).abs() < 40.0,
        "{before} -> {x}"
    );
    let near = |s: &&crate::state::Site| (s.x - x).abs() < reach - 1e-9;
    assert!(w.sites.iter().find(near).is_none());
}

/// B-1423: Ohne freien Platz gibt es kein Gatter, und die Zahltaste kauft nirgends ein Reittier, auch nicht zu zweit.
#[test]
fn ohne_freien_platz_kein_gatter() {
    let mut isl = crowded(|w| (0..w.width_units as i64 / 4).map(|i| i as f64 * 4.0).collect());
    assert!(isl.stages[0].mount_gate.is_none());
    assert!(isl.stages[1].mount_gate.is_some(), "die Höhle behält ihres");
    let data = mounts_data();
    super::testutil::tick(&mut isl, &data, &[0, 1]);
    assert!(isl.stages[0].players.iter().all(|p| p.mount.is_empty()));
}
