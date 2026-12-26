//! Port von `native/k3c-game/actors/marks_test.go`.

use std::rc::Rc;

use k3c_sim::state::{Enemy, Job, Player, Troop, World as SimWorld};

use super::*;
use crate::actors::catalog::load_catalog;
use crate::actors::figures::{Class, FLEE_ALPHA, Key, STEALTH_MAX};
use crate::actors::markdraw::{boss_on_top, wears_bar};
use crate::actors::new;
use crate::view::frame::{Frame, Seat, Stage};

fn frame_of(clock: f64, w: &SimWorld) -> Frame {
    Frame {
        clock,
        stages: vec![Stage {
            index: 0,
            level: "wald".to_string(),
            world: Some(Rc::new(w.clone())),
            ..Stage::default()
        }],
        ..Frame::default()
    }
}

/// Fälle aus src/scenes/render/worldRenderer.ts: setBar(hp / maxHp, sichtbar bei hp < maxHp), Monarchen zusätzlich
/// nur für Truppen (36) und Gegner (44); Monarchen haben keine HP und keinen Balken mehr (B-930).
#[test]
fn bar_rules_like_browser() {
    // (name, hp, max, sichtbar, Anteil)
    let cases = [
        ("voll", 100.0, 100.0, false, 1.0),
        ("halb", 50.0, 100.0, true, 0.5),
        ("fast tot", 1.0, 100.0, true, 0.01),
        ("tot", 0.0, 100.0, true, 0.0),
        ("Monarch im Respawn", 0.0, 100.0, true, 0.0),
        ("über Maximum", 120.0, 100.0, false, 1.0),
        ("ohne Lebenswert", 0.0, 0.0, false, 0.0),
    ];
    for (name, hp, max, visible, frac) in cases {
        assert_eq!(bar_visible(hp, max), visible, "{name}: sichtbar");
        assert!((bar_fraction(hp, max) - frac).abs() <= 1e-9, "{name}: Anteil");
    }
}

#[test]
fn loot_only_with_carried_gold() {
    assert!(
        !has_loot(0) && !has_loot(-1) && has_loot(1) && has_loot(40),
        "Beutesack nur bei carriedGold > 0"
    );
    assert_eq!(loot_center(80.0), (0.0, 92.0), "Beutesack 12 px über der Oberkante");
}

#[test]
fn only_seated_monarchs_are_drawn() {
    let seats = [
        Seat {
            player: 0,
            monarch: 0,
            ..Seat::default()
        },
        Seat {
            player: 1,
            monarch: 2,
            ..Seat::default()
        },
    ];
    assert!(
        seated(&seats, 0) && seated(&seats, 2) && !seated(&seats, 1) && !seated(&[], 0),
        "freier Sitz (Monarch ohne Platz) wird nicht gezeichnet"
    );
}

#[test]
fn load_only_when_carrying() {
    let job = |t: &str| Job {
        r#type: t.to_string(),
        ..Job::default()
    };
    assert!(!carrying(None));
    assert!(!carrying(Some(&job("gather"))));
    assert!(!carrying(Some(&job("build"))));
    assert!(carrying(Some(&job("carry"))));
    // Hinter dem Rücken: Blick nach rechts → links der Figur (-14), nach links → rechts (+14), auf 55 % Höhe.
    assert!(
        load_offset(false) == -14.0 && load_offset(true) == 14.0,
        "Last sitzt hinter dem Rücken"
    );
    let (x, y) = load_at(100.0, true);
    assert!(x == 14.0 && (y - 55.0).abs() <= 1e-9, "Last: {x} {y}");
}

/// Die Deckkraft der Anzeigen folgt dem Container des Browsers: fliehende Gegner 0,7, Monarch in der Smoke Bomb 0,35.
#[test]
fn ui_alpha_follows_container() {
    let mut d = new(None);
    assert!(d.cat.is_some(), "kein Katalog");
    let w = SimWorld {
        players: vec![Player {
            id: 1,
            index: 0,
            stealth_for: 3.0,
            ..Player::default()
        }],
        troops: vec![Troop {
            id: 2,
            kind: "archer".to_string(),
            ..Troop::default()
        }],
        enemies: vec![
            Enemy {
                id: 3,
                kind: "goblin".to_string(),
                fleeing: true,
                ..Enemy::default()
            },
            Enemy {
                id: 4,
                kind: "goblin".to_string(),
                ..Enemy::default()
            },
        ],
        ..SimWorld::default()
    };
    d.listen(&frame_of(0.0, &w));
    let key = |class, id| Key { stage: 0, class, id };
    for (k, want) in [
        (key(Class::Player, 1), STEALTH_MAX),
        (key(Class::Troop, 2), 1.0),
        (key(Class::Enemy, 3), FLEE_ALPHA),
        (key(Class::Enemy, 4), 1.0),
    ] {
        let fg = d.figs.get(&k).unwrap_or_else(|| panic!("{k:?}: keine Figur"));
        assert_eq!(fg.ui, want, "{k:?}: Anzeigen-Deckkraft");
    }
}

/// Nur der Boss verliert den Balken über dem Kopf, den die Anzeige oben zeigt; ein zweiter Boss und Gegner behalten ihren.
#[test]
fn nur_der_boss_der_anzeige_verliert_den_kopfbalken() {
    let foe = |id: i64, kind: &str, boss: bool| Enemy {
        id,
        kind: kind.into(),
        boss,
        hp: 50.0,
        max_hp: 100.0,
        ..Enemy::default()
    };
    let (rat, titan) = (foe(1, "zombie", false), foe(2, "shardTitan", true));
    let (queen, warden) = (foe(3, "ratQueen", true), foe(4, "crystalHeartWarden", true));
    let cat = load_catalog(&k3c_data::Source::from_env()).expect("Katalog");
    let both = vec![rat.clone(), titan.clone(), warden.clone()];
    let cases = [
        (both, vec![1, 2]),
        (vec![rat.clone(), titan.clone()], vec![1]),
        (vec![titan, queen], vec![3]),
        (vec![rat], vec![1]),
    ];
    for (enemies, bars) in cases {
        let on_top = boss_on_top(&cat, &enemies, 0.0);
        let wears = |e: &&Enemy| wears_bar(e, on_top);
        let worn: Vec<i64> = enemies.iter().filter(wears).map(|e| e.id).collect();
        assert_eq!(worn, bars);
    }
}
