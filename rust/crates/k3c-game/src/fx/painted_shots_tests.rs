//! Abschusshöhe: Jeder Pfeil gehört zu genau dem Schützen, der ihn schoss.

use k3c_sim::state::{Enemy, Site, Troop};
use serde_json::json;

use super::super::testutil::event_of;
use super::*;

/// Befund 36: Turm- und Bodenschütze schießen im selben Takt auf denselben Gegner, gleich in welcher Reihenfolge.
#[test]
fn turmpfeil_und_bodenpfeil_vertauschen_sich_nicht() {
    let mut w = World::default();
    w.enemies.push(Enemy {
        id: 9,
        x: 20.0,
        hp: 5.0,
        ..Enemy::default()
    });
    w.sites.push(Site {
        id: 3,
        kind: "tower".into(),
        state: "built".into(),
        x: 10.0,
        level: 2,
        ..Site::default()
    });
    let troop = |id: i64, x: f64, tower_id: Option<i64>| Troop {
        id,
        x,
        tower_id,
        kind: "archer".into(),
        ..Troop::default()
    };
    w.troops = vec![troop(1, 10.0, Some(3)), troop(2, 12.0, None)];
    let shot = |id: i64, x: f64| Projectile {
        id,
        x: x + FIRST,
        target_id: 9,
        ..Projectile::default()
    };
    w.projectiles = vec![shot(21, 10.0), shot(22, 12.0)];
    let arrow = |from: i64, x: f64| event_of(0, json!({"type": "arrow", "from": from, "to": 9, "x": x}));
    for events in [[arrow(1, 10.0), arrow(2, 12.0)], [arrow(2, 12.0), arrow(1, 10.0)]] {
        let mut f = Flights::default();
        f.update(&w, &events, 0);
        assert_eq!(f.0[0].tower, Some("stand.s2"), "vom Turm");
        assert_eq!(f.0[1].tower, None, "vom Boden");
        assert!(f.pose(&w, &w.projectiles[0]).up > f.pose(&w, &w.projectiles[1]).up + 3.0);
    }
}
