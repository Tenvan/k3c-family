//! B-1508: Nachts arbeiten Handwerker innerhalb der Mauern weiter.

use super::jobs::{may_work, work_blocked};
use crate::enemies::testutil::*;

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
