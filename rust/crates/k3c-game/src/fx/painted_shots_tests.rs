//! Abschusshöhe: Jeder Pfeil gehört zu genau dem Schützen, der ihn schoss.

use k3c_sim::state::{Enemy, GroundShot, Site, Troop};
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

/// B-1370: Der Splitter fliegt zum angekündigten Ort, auch wenn das Ziel fortreitet oder die Seite wechselt.
#[test]
fn splitter_fliegt_zum_angekuendigten_ort() {
    let mut w = World::default();
    w.enemies.push(Enemy {
        id: 9,
        x: 294.0,
        hp: 5.0,
        ..Enemy::default()
    });
    let shard = Projectile {
        id: 1,
        x: 294.0,
        target_id: 9,
        splash: 2.0,
        ground: Some(GroundShot {
            x: 294.0,
            left: 0.0,
            lands_at: 0.0,
            from: 2,
        }),
        ..Projectile::default()
    };
    let mut f = Flights::default();
    f.0.push(Flight {
        id: 1,
        x: 300.0,
        tower: None,
    });
    for target in [291.5, 310.0] {
        w.enemies[0].x = target;
        let end = f.pose(&w, &shard);
        assert!((end.up - CHEST).abs() < 1e-3 && end.left, "Ziel bei {target}: {end:?}");
    }
}

/// B-1349: Der Feuergeist wirft eine dunklere Kugel, der Titan einen größeren Splitter; Pfeile bleiben, wie sie waren.
#[test]
fn geschosse_der_tiefen() {
    let of = |team: &str, cause: &str, splash: f64| {
        let p = Projectile {
            team: team.into(),
            cause: cause.into(),
            splash,
            ..Projectile::default()
        };
        (shot_of(&p).0, form_of(&p))
    };
    let (id, fire) = of("enemy", FIRE, 0.0);
    assert_eq!((id, fire.anim), ("zauber/feuerball", "kugel"));
    assert!(
        fire.burns && fire.size < 0.5 && fire.glow[1] < 0.5,
        "nicht der Ball des Zauberers"
    );
    let (id, shard) = of("enemy", "shardTitan", 2.0);
    assert!(id == "effekte/splitter" && shard.size > 1.0 && !shard.burns);
    let arrows = [of("enemy", "goblinArcher", 0.0), of("player", "archer", 0.0)];
    assert_eq!(arrows.map(|a| a.0), ["effekte/goblinpfeil", "effekte/pfeil"]);
    assert!(
        arrows
            .iter()
            .all(|(_, a)| (a.size, a.tail) == (1.0, (70.0, 4.0)) && !a.burns)
    );
}

/// Der Splitter des Titans steckt bis zum Loslassen im Blatt seines Wurfs: Das Spiel zeichnet ihn erst dort weiter, wo die Hand ihn
/// lässt, und nie zweimal.
#[test]
fn splitter_beginnt_wo_die_hand_loslaesst() {
    let hand = (2.95, 4.06);
    for dir in [1.0, -1.0] {
        let at = |x: f64| bow(10.0, 10.0 + 8.0 * dir, 10.0 + x * dir, hand);
        assert!(at(0.83).held && at(2.9).held);
        let first = at(2.96);
        assert!(!first.held && (first.up - 4.06).abs() < 0.05, "{first:?}");
        assert!((at(8.0).up - CHEST).abs() < 1e-3 && at(8.0).left == (dir < 0.0));
    }
    assert!(
        !bow(0.0, 2.0, 1.5, hand).held,
        "nahes Ziel: Der Einschlag bleibt zu sehen"
    );
    assert!(!bow(0.0, 8.0, 0.0, (0.0, HAND)).held, "Pfeile starten am Schützen");
}
