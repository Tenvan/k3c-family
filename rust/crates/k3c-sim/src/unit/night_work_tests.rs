//! B-1508: Nachts arbeiten Handwerker innerhalb der Mauern weiter.

use super::jobs::{may_work, work_blocked};
use crate::enemies::testutil::*;
use crate::world::cycle::step_cycle;

#[test]
fn nachts_geht_innerhalb_der_mauern_alles_weiter() {
    let mut w = quiet_world();
    let players = [add_player(&mut w), add_player(&mut w)];
    assert_eq!(players.len(), 2);
    let hub = w.hub_x;
    let wall = built_site(&mut w, "wall", hub + 30.0);
    assert!(w.sites[wall].hp > 0.0);
    let ti = add_peasant(&mut w, hub, "");
    w.troops[ti].hammer = true;
    w.cycle.phase = "night".into();
    assert!(!work_blocked(&w, ti, hub + 20.0), "innerhalb");
    assert!(may_work(&w, ti, hub + 20.0), "Reparatur innerhalb");
    assert!(!may_work(&w, ti, hub - 20.0), "Seite ohne Mauer");
    assert!(work_blocked(&w, ti, hub + 40.0), "vor der Mauer");
    w.cycle.phase = "dusk".into();
    assert!(!work_blocked(&w, ti, hub + 40.0), "in der Dämmerung auch draußen");
}

/// B-1508 AC-03: In Abend- und Morgendämmerung sammeln Handwerker auch vor der Mauer.
#[test]
fn in_der_daemmerung_wird_auch_draussen_gesammelt() {
    for phase in ["dusk", "dawn"] {
        let mut w = quiet_world();
        // die Phase folgt aus Zeit mal Tempo: langsam stellen und in die Dämmerung springen
        w.cycle_speed = 1e-3;
        let found = (0..4000).map(f64::from).any(|t| {
            w.time = t / 1e-3;
            step_cycle(&mut w, None, 0.0);
            w.cycle.phase == phase
        });
        assert!(found, "{phase} nicht gefunden");
        let players = [add_player(&mut w), add_player(&mut w)];
        assert_eq!(players.len(), 2);
        w.sites.clear();
        w.hub_site = None;
        w.nodes.clear();
        w.troops.clear();
        let hub = w.hub_x;
        built_site(&mut w, "wall", hub + 30.0);
        let id = w.new_id();
        w.nodes.push(crate::state::ResourceNode {
            id,
            kind: "tree".into(),
            x: hub + 45.0,
            marked: true,
            ..Default::default()
        });
        let ti = add_peasant(&mut w, hub + 25.0, "");
        w.troops[ti].hammer = true;
        let gone = |w: &crate::state::World| w.nodes.iter().all(|n| n.id != id || n.gone);
        assert!(run_until(&mut w, 120.0, &gone) >= 0.0, "{phase}: nicht gesammelt");
        assert_eq!(w.cycle.phase, phase);
    }
}
