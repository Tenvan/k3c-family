//! B-1431: Der Hinterhalt zeigt sich an seiner Stelle und zur Burg hin.

use serde_json::json;

use super::super::effects::{Effect, Kind};
use super::super::stage::StageFx;
use super::super::testutil::event_of;
use super::*;

#[test]
fn hinterhalt_schlaegt_zur_burg() {
    let w = World {
        hub_x: 100.0,
        ..World::default()
    };
    let mut s = StageFx::new(0);
    s.event(
        "de",
        &event_of(0, json!({"type": "ambush", "id": 4, "x": 130.0})),
        &w,
        1.0,
    );
    let [e] = &s.effects[..] else {
        panic!("ein Effekt: {:?}", s.effects);
    };
    assert_eq!((e.kind, e.x, e.y), (Kind::Ambush, 130.0, 0.0));
    assert!(leftward(e, &w));
    assert!(
        !leftward(&Effect::new(Kind::Ambush, 70.0, 0.0), &w),
        "links der Burg schlägt er nach rechts"
    );
}
