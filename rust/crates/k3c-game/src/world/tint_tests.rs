//! RU55.4 (AC-04): Nacht-Events tönen das Bild, am Tag und bei Unbekanntem nicht.

use k3c_data::look::{current, with_profile};
use k3c_sim::state::{ActiveEvent, World as SimWorld};

use super::*;
use crate::world::testutil::cycle;

fn world(phase: &str, progress: f64, events: &[&str]) -> SimWorld {
    SimWorld {
        cycle: cycle(phase, progress),
        night_events: events
            .iter()
            .map(|id| ActiveEvent {
                id: (*id).to_string(),
                seconds_left: 10.0,
            })
            .collect(),
        ..SimWorld::default()
    }
}

#[test]
fn events_taenen_nur_nachts() {
    with_profile("k2c", || {
        let t = &current().tint;
        let day = event_tint(t, &world("day", 0.0, &["bloodMoon"]));
        assert_eq!(day, NEUTRAL, "am Tag keine Wirkung");
        let blood = event_tint(t, &world("night", 0.5, &["bloodMoon"]));
        assert!(blood[0] > blood[1] * 1.5, "Blutmond rötlich: {blood:?}");
        let full = event_tint(t, &world("night", 0.5, &["fullMoon"]));
        assert!(full[2] > full[0], "Vollmond bläulich: {full:?}");
        assert_eq!(event_tint(t, &world("night", 0.5, &["unbekannt"])), NEUTRAL);
    });
}
