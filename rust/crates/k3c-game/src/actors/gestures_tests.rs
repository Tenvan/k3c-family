//! Hieb und Gesten nur, solange der König nicht reitet; der stehende Boss sieht den König an.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::TexId;
use k3c_sim::state::World;
use serde_json::json;

use super::*;
use crate::actors::Actors;
use crate::actors::anim::{ANIM_DEATH, ANIM_IDLE, GAIT_STAND, GAIT_TROT};
use crate::actors::figures::{Class, Key};
use crate::art::brush::UNIT;
use crate::art::{Clip, Config, Library, Painted};
use crate::view::frame::{Frame, Stage};

pub fn clip(frames: i64, fps: f64) -> Clip {
    Clip {
        tex: TexId(0),
        glow: None,
        frames,
        fps,
        w: 10.0,
        h: 10.0,
        columns: 4,
        foot: (5.0, 10.0),
        density: UNIT,
        stride: 0.0,
    }
}

/// Zehntelsekunden seit dem ersten Bild.
fn tenths(t: f64) -> i64 {
    (t * 10.0).round() as i64
}

/// Figuren mit gemaltem König, Gierling und Waldhäuptling.
pub fn actors() -> Actors {
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    lib.painted = Some(Rc::new(Painted::of([
        ("figuren/monarch", GAIT_STAND, clip(24, 6.0)),
        ("figuren/monarch", STRIKE, clip(25, 18.0)),
        ("figuren/monarch", CAST, clip(35, 18.42)),
        ("gegner/gier", ANIM_IDLE, clip(12, 6.0)),
        ("gegner/gier", ANIM_DEATH, clip(14, 14.0)),
        ("bosse/wald-haeuptling", ANIM_IDLE, clip(10, 4.0)),
        ("bosse/wald-haeuptling", ANIM_DEATH, clip(20, 10.0)),
    ])));
    let mut a = crate::actors::new(None);
    a.lib = Some(Rc::new(RefCell::new(lib)));
    a
}

pub fn frame(clock: f64, w: &World, events: &[serde_json::Value]) -> Frame {
    let event = |v: &serde_json::Value| Event {
        stage: 0,
        tick: 0,
        data: v.as_object().cloned().unwrap_or_default(),
    };
    Frame {
        clock,
        stages: vec![Stage {
            level: "forest".into(),
            world: Some(Rc::new(w.clone())),
            ..Stage::default()
        }],
        events: events.iter().map(event).collect(),
        ..Frame::default()
    }
}

pub fn world(vx: f64, foes: &[(i64, &str, bool, f64)]) -> World {
    World {
        players: vec![Player {
            id: 1,
            vx,
            ..Player::default()
        }],
        enemies: foes
            .iter()
            .map(|(id, kind, boss, x)| Enemy {
                id: *id,
                kind: (*kind).to_string(),
                boss: *boss,
                x: *x,
                ..Enemy::default()
            })
            .collect(),
        ..World::default()
    }
}

const KING: Key = Key {
    stage: 0,
    class: Class::Player,
    id: 1,
};

#[test]
fn hieb_im_stand_ritt_bricht_ihn_ab() {
    with_profile("k2c", || {
        let mut a = actors();
        let hit = json!({"type": "strike", "from": 1, "x": 0.0, "hit": true});
        a.listen(&frame(1.0, &world(0.0, &[]), &[]));
        assert_eq!(a.figs[&KING].pose.anim, GAIT_STAND);
        let bite = json!({"type": "strike", "from": 1, "x": 0.0});
        a.listen(&frame(1.1, &world(0.0, &[]), &[bite]));
        assert_eq!(a.figs[&KING].pose.anim, GAIT_STAND, "Schlag eines Gegners zählt nicht");
        a.listen(&frame(1.2, &world(0.0, &[]), std::slice::from_ref(&hit)));
        assert_eq!(a.figs[&KING].pose.anim, STRIKE);
        a.listen(&frame(1.3, &world(0.0, &[]), &[]));
        assert_eq!(a.figs[&KING].pose.anim, STRIKE, "der Hieb läuft zu Ende");
        a.listen(&frame(1.4, &world(5.0, &[]), &[]));
        assert_eq!(a.figs[&KING].pose.anim, GAIT_TROT, "wer losreitet, reitet");
        assert_eq!(
            a.figs[&KING].arm.map(|g| (g.anim, tenths(g.start))),
            Some((STRIKE, 2)),
            "der Arm führt den Hieb zu Ende"
        );
        a.listen(&frame(1.5, &world(5.0, &[]), &[hit]));
        assert_eq!(a.figs[&KING].pose.anim, GAIT_TROT);
        assert_eq!(
            a.figs[&KING].arm.map(|g| tenths(g.start)),
            Some(2),
            "im Ritt zeigt den Hieb der Schwungbogen"
        );
    });
}

/// Der Waldhäuptling hat ein eigenes Blatt; fehlt es, bleibt er der vergrößerte Goblin.
#[test]
fn haeuptling_mit_eigenem_blatt() {
    with_profile("k2c", || {
        let boss = world(0.0, &[(9, "forestChieftain", true, 5.0)]);
        let of = |a: &Actors| {
            let key = |k: &&Key| k.class == Class::Enemy;
            a.figs
                .keys()
                .find(key)
                .map(|k| a.figs[k].look.asset.clone())
                .unwrap_or_default()
        };
        let mut a = actors();
        a.listen(&frame(1.0, &boss, &[]));
        assert_eq!(of(&a), "bosse/wald-haeuptling");
        if let Some(lib) = &a.lib {
            lib.borrow_mut().painted = Some(Rc::new(Painted::of([])));
        }
        let mut b = actors();
        b.lib.clone_from(&a.lib);
        b.listen(&frame(1.0, &boss, &[]));
        assert_ne!(of(&b), "bosse/wald-haeuptling");
    });
}

/// Zauber: das Blatt beginnt so spät, dass die Hand oben ist, wenn der Zauber sie verlässt; Schild und Rückenstich haben
/// eigene Blätter, und fehlt eins, bleibt die Gangart.
#[test]
fn zauber_spielt_die_geste_zum_rechten_zeitpunkt() {
    with_profile("k2c", || {
        let mut a = actors();
        let cast = |skill: &str| json!({"type": "skillCast", "from": 1, "skill": skill, "x": 4.0, "radius": 3.0});
        a.listen(&frame(1.0, &world(0.0, &[]), &[]));
        a.listen(&frame(1.1, &world(0.0, &[]), &[cast("ironWall")]));
        assert_eq!(a.figs[&KING].pose.anim, GAIT_STAND, "ohne Blatt keine Geste");
        a.listen(&frame(1.2, &world(1.0, &[]), &[cast("fireball")]));
        let fg = &a.figs[&KING];
        assert_eq!(fg.pose.anim, CAST, "auch im Schritt");
        let entry = fg.entry.expect("Einstieg");
        assert!((entry + spell_time("fireball").loose - gesture_peak("fireball").1).abs() < 1e-9);
        assert!((fg.pose.dur - (35.0 / 18.42 - entry)).abs() < 1e-9);
        a.listen(&frame(1.3, &world(5.0, &[]), &[]));
        assert_eq!(a.figs[&KING].pose.anim, GAIT_TROT, "ab dem Trab läuft das Pferd");
        let arm = a.figs[&KING].arm.expect("der Arm zaubert weiter");
        assert_eq!((arm.anim, tenths(arm.start)), (CAST, 2));
        assert!((arm.entry - entry).abs() < 1e-9);
    });
    assert_eq!(gesture_peak("shieldBash").0, BLOCK);
    assert_eq!(gesture_peak("backstab").0, STRIKE);
    assert_eq!(gesture_peak("taunt").0, CAST);
}

/// Der stehende Boss dreht sich mit Verzug zum nächsten König und zappelt nicht, wenn der nur kurz vorbeireitet.
#[test]
fn boss_sieht_den_koenig_an() {
    with_profile("k2c", || {
        let at = |king: f64| {
            let mut w = world(0.0, &[(9, "forestChieftain", true, 5.0)]);
            w.players[0].x = king;
            w
        };
        let left = |a: &Actors| {
            a.figs
                .iter()
                .find(|(k, _)| k.class == Class::Enemy)
                .map(|(_, f)| f.left)
        };
        let mut a = actors();
        a.listen(&frame(1.0, &at(10.0), &[]));
        assert_eq!(left(&a), Some(false));
        a.listen(&frame(1.1, &at(0.0), &[]));
        a.listen(&frame(1.3, &at(0.0), &[]));
        assert_eq!(left(&a), Some(false), "erst zögert er");
        a.listen(&frame(1.4, &at(10.0), &[]));
        a.listen(&frame(1.5, &at(0.0), &[]));
        a.listen(&frame(1.7, &at(0.0), &[]));
        assert_eq!(left(&a), Some(false), "das Zögern beginnt neu");
        a.listen(&frame(2.0, &at(0.0), &[]));
        assert_eq!(left(&a), Some(true));
    });
}

/// Jeder Monarch auf einem Welt-Reittier zeigt dessen gemalten Reiter, zu zweit auch zwei verschiedene; bis das Blatt
/// geladen ist, bleibt das bisherige Bild.
#[test]
fn welt_reittier_nimmt_den_gemalten_reiter() {
    with_profile("k2c", || {
        let mut a = actors();
        let lib = Rc::clone(a.lib.as_ref().unwrap());
        lib.borrow_mut().painted = Some(Rc::new(Painted::of([
            ("figuren/monarch", GAIT_STAND, clip(24, 6.0)),
            ("figuren/monarch-rappe", GAIT_STAND, clip(24, 6.0)),
        ])));
        let mut w = world(0.0, &[]);
        w.players[0].mount = "sengokuHorse".into();
        w.players.push(Player {
            id: 2,
            index: 1,
            mount: "camel".into(),
            ..Player::default()
        });
        a.listen(&frame(1.0, &w, &[]));
        let look = |a: &Actors, id| a.figs[&Key { id, ..KING }].look.asset.clone();
        assert_eq!(look(&a, 1), "figuren/monarch-rappe");
        assert_eq!(
            look(&a, 2),
            "figuren/monarch",
            "Königin noch nicht geladen: Das Pferd bleibt"
        );
    });
}
