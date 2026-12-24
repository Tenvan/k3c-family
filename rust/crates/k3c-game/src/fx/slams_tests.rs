//! Flächenschlag: nur er wird erkannt, nicht der gewöhnliche Hieb desselben Bosses; Ort, Halbmesser und Stoff stimmen, auch am
//! Ereignis der echten Simulation.

use k3c_sim::boss::boss_ability;
use k3c_sim::boss::data::boss_by_id;
use k3c_sim::state::Player;
use serde_json::json;

use super::super::hazards::bosses;
use super::super::stage::StageFx;
use super::super::testutil::{event_of, painted_lib};
use super::*;

fn foe(kind: &str, boss: bool, aoe_in: f64, phase: i64) -> World {
    let e = Enemy {
        id: 7,
        kind: kind.into(),
        boss,
        x: 12.0,
        aoe_in,
        phase,
        traits: if boss { vec![] } else { vec!["aoe".into()] },
        ..Enemy::default()
    };
    World {
        enemies: vec![e],
        ..World::default()
    }
}

fn blow(w: &World) -> Option<Slam> {
    let e = event_of(0, json!({"type": "strike", "from": 7, "x": 12.0}));
    slam_of(e.type_(), &e.data, w)
}

#[test]
fn erkennt_den_flaechenschlag_an_der_vollen_wartezeit() {
    let s = blow(&foe("trollKing", true, 4.0, 0)).expect("eben geschlagen");
    assert_eq!((s.x, s.r, s.stuff, s.boss), (12.0, 3.0, Stuff::Rock, true));
    assert!(
        blow(&foe("trollKing", true, 4.0 - 1.0 / 30.0, 0)).is_some(),
        "zwei Takte in einem Bild"
    );
    assert_eq!(blow(&foe("trollKing", true, 2.5, 0)), None, "gewöhnlicher Hieb");
    assert_eq!(
        blow(&foe("trollKing", true, 0.0, 0)),
        None,
        "bereit, aber noch kein Schlag"
    );
    assert_eq!(blow(&foe("lavaGolem", true, 1.0, 0)), None, "andere Fähigkeit");
    assert_eq!(
        blow(&foe("goblin", false, 4.0, 0)),
        None,
        "ohne Flächenschlag in den Daten"
    );
}

#[test]
fn endbosse_schlagen_ab_phase_zwei_in_ihrem_stoff() {
    for (kind, stuff) in [
        ("forestChieftain", Stuff::Moss),
        ("caveColossus", Stuff::Rock),
        ("pitLord", Stuff::Iron),
        ("crystalHeartWarden", Stuff::Crystal),
    ] {
        assert_eq!(blow(&foe(kind, true, 6.0, 1)), None, "{kind} ruft erst Gegner");
        let s = blow(&foe(kind, true, 6.0, 2)).expect(kind);
        assert_eq!((s.r, s.stuff), (5.0, stuff), "{kind}");
    }
}

/// Der Schlag der Elite trifft um das Ziel, das Ereignis nennt nur den Schläger: klein, ohne den Halbmesser zu behaupten.
#[test]
fn elite_schlaegt_kleiner() {
    for (kind, stuff) in [("caveTroll", Stuff::Rock), ("crystalGuardian", Stuff::Crystal)] {
        let s = blow(&foe(kind, false, 4.0, 0)).expect(kind);
        assert!(!s.boss && s.r < 3.0, "{kind}");
        assert_eq!(s.stuff, stuff);
        assert_eq!(blow(&foe(kind, false, 3.0, 0)), None, "{kind}: gewöhnlicher Hieb");
    }
}

#[test]
fn hieb_des_koenigs_ist_keiner() {
    let w = foe("trollKing", true, 4.0, 0);
    let e = event_of(0, json!({"type": "strike", "from": 7, "x": 12.0, "hit": false}));
    assert_eq!(slam_of(e.type_(), &e.data, &w), None);
}

#[test]
fn zweiter_hieb_im_selben_augenblick_zaehlt_nicht() {
    let s = blow(&foe("trollKing", true, 4.0, 0)).expect("Schlag");
    let w = foe("trollKing", true, 4.0, 0);
    let hit = json!({"type": "strike", "from": 7, "x": 12.0});
    assert_eq!(
        shown(&w, &[(1.0, hit.clone()), (1.0, hit.clone()), (1.1, hit)]),
        1,
        "derselbe"
    );
    let mut list = vec![Running { slam: s, at: 1.0 }, Running { slam: s, at: 1.1 }];
    expire(&mut list, 1.0 + LIFE);
    assert_eq!(list.len(), 1);
    expire(&mut list, 0.5);
    assert!(list.is_empty(), "zurückgestellte Uhr");
}

/// Flächenschläge, die eine gemalte Stufe nach den Ereignissen (Uhr, Daten) zeigt.
fn shown(w: &World, events: &[(f64, serde_json::Value)]) -> usize {
    let mut s = StageFx::new(0);
    s.painted = painted_lib().borrow().painted.clone();
    for (now, d) in events {
        s.event("de", &event_of(0, d.clone()), w, *now);
    }
    s.slams.len()
}

/// Erscheinen und neue Phase stellen die Wartezeit auf voll, ohne dass der Boss schlug: Der nächste Hieb ist ein gewöhnlicher.
#[test]
fn frisch_gestellte_wartezeit_ist_kein_schlag() {
    let blow = json!({"type": "strike", "from": 7, "x": 12.0});
    let turn = |phase: i64| json!({"type": "bossPhase", "boss": "caveColossus", "phase": phase});
    let w = foe("caveColossus", true, 6.0 - 1.0 / 30.0, 2);
    assert_eq!(shown(&w, &[(1.0, turn(2)), (1.0, blow.clone())]), 0, "neue Phase");
    assert_eq!(
        shown(&w, &[(1.0, turn(2)), (1.1, blow.clone())]),
        0,
        "drei Takte danach"
    );
    assert_eq!(
        shown(&w, &[(1.0, turn(2)), (7.0, blow.clone())]),
        1,
        "der erste echte Schlag"
    );
    let last = foe("caveColossus", true, 6.0, 3);
    assert_eq!(
        shown(&last, &[(1.0, turn(3)), (1.0, blow.clone())]),
        1,
        "Phase 3 stellt nichts neu"
    );
    let king = foe("trollKing", true, 4.0 - 1.0 / 30.0, 0);
    let born = json!({"type": "bossSpawned", "boss": "trollKing", "x": 12.0});
    assert_eq!(shown(&king, &[(1.0, born), (1.0, blow)]), 0, "eben erschienen");
}

/// Die Simulation meldet den Schlag so, wie ihn `slam_of` erwartet.
#[test]
fn schlag_der_simulation_wird_erkannt() {
    let mut w = foe("trollKing", true, 0.0, 0);
    let king = Player {
        id: 3,
        x: 13.0,
        ..Player::default()
    };
    w.players.push(king);
    boss_ability(&mut w, 0, None);
    let hit = w
        .events
        .iter()
        .find(|e| e["type"] == "strike")
        .expect("Ereignis")
        .clone();
    let s = slam_of("strike", &hit, &w).expect("erkannt");
    let own = boss_by_id(bosses(), "trollKing").expect("Troll-König");
    assert_eq!((s.x, s.r), (12.0, own.ability.radius));
}
