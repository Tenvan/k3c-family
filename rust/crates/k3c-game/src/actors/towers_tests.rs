//! Schützen auf gemalten Türmen: Höhe aus dem Merkpunkt, zwei stehen nebeneinander.

use k3c_data::look::with_profile;
use k3c_sim::state::{Site, Troop, World};

use super::super::figures::TOWER_LIFT;
use super::super::gestures::gestures_tests::{actors, frame};
use super::*;

/// Ohne Merkpunkt (Blatt fehlt oder ist älter) gilt die feste Höhe `TOWER_LIFT`.
#[test]
fn ohne_gemalten_turm_die_alte_hoehe() {
    with_profile("k2c", || {
        let mut w = World::default();
        w.sites.push(Site {
            id: 3,
            kind: "tower".into(),
            state: "built".into(),
            x: 10.0,
            ..Site::default()
        });
        w.troops.push(Troop {
            id: 1,
            x: 10.0,
            tower_id: Some(3),
            kind: "archer".into(),
            ..Troop::default()
        });
        let mut a = actors();
        a.listen(&frame(1.0, &w, &[]));
        let fg = a.figs.values().next().expect("Schütze");
        assert!((fg.lift - fg.look.lift - TOWER_LIFT).abs() < 1e-9);
        assert!(a.tower_place(&w, &w.troops[0]).is_none());
    });
}

#[test]
fn stufen_ueber_fuenf_zeigen_die_grundform() {
    assert_eq!(stage(0).0, "stand");
    assert_eq!(stage(3), ("stand.s3", "stand.s3+brust"));
    assert_eq!(stage(7), stage(1));
    assert!(wear(10.0, 0.0) >= 1.0 && wear(50.0, 100.0) < wear(90.0, 100.0));
}
