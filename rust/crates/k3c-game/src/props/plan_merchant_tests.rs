//! Stände des Händlers.

use k3c_sim::state::{Merchant, Player, World};

use super::plan::{Planner, Shape};
use super::testutil::StubSheets;
use crate::view::cell::Camera;

fn world(with: bool) -> World {
    World {
        merchant: with.then(|| Merchant {
            resource: "wood".into(),
            hp: 5.0,
            max_hp: 10.0,
            ..Merchant::default()
        }),
        ..World::default()
    }
}

/// HB1.2: Mit Händler stehen zwei Stände samt Material-Icon, ohne ihn nichts.
#[test]
fn haendler_zeichnet_zwei_staende() {
    let drawn = |w: &World| {
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.merchant(w, &Camera::default());
        p
    };
    let p = drawn(&world(true));
    let looks: Vec<&str> = p.body.iter().map(|i| i.look.asset).collect();
    let buy = ["objekte/haendlerstand-kauf", "icons/icon-holz", "truppen/haendler"];
    assert_eq!(looks[..3], buy, "der Händler steht am Kauf-Stand");
    assert_eq!(looks[3..], ["objekte/haendlerstand-verkauf", "icons/icon-holz"]);
    let bars: Vec<_> = p.top.iter().map(|i| (i.shape, i.size)).collect();
    assert_eq!(bars, [(Shape::Gauge, 0.5)], "Leben des Händlers");
    let none = drawn(&world(false));
    assert!(none.body.is_empty() && none.top.is_empty());
}

/// HB1.2: Der Name erscheint nur, wenn der eigene König vor dem Gebäude steht.
#[test]
fn koenig_vor_dem_gebaeude() {
    let w = World {
        players: vec![Player {
            x: 10.0,
            ..Player::default()
        }],
        ..World::default()
    };
    let mut p = Planner::new(None);
    p.clear_boards(&w, None);
    assert!(!p.king_before(10.0, 4.0), "ohne König dieser Hälfte");
    p.viewer = Some(0);
    p.clear_boards(&w, None);
    assert!(p.king_before(11.0, 4.0));
    assert!(!p.king_before(20.0, 4.0));
}
