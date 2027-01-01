//! B-1375: In jeder Gangart folgt auf einen Zauber die Geste; ab dem Trab hebt sich nur der Arm, das Tier läuft weiter.

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::{Cloth, TexId};
use k3c_sim::state::{Player, World};
use serde_json::json;

use super::*;
use crate::actors::anim::{GAIT_GALLOP, GAIT_STAND, GAIT_TROT, GAIT_WALK};
use crate::actors::figures::{Class, Key};
use crate::actors::gestures::gestures_tests::{clip, frame, world};
use crate::actors::gestures::{BLOCK, CAST};
use crate::art::HORSE;
use crate::art::arms::ARMS;
use crate::art::record::Record;
use crate::art::spelltime::{gesture_peak, spell_time};
use crate::view::cell::{Cell, new_camera, rect};

const KING: Key = Key {
    stage: 0,
    class: Class::Player,
    id: 1,
};
const ARM: TexId = TexId(7);

/// Zehntelsekunden seit dem ersten Bild.
fn tenths(t: f64) -> i64 {
    (t * 10.0).round() as i64
}

/// König mit allen Gangarten und den Armen für Zauber und Schild; `skip` fehlt.
fn actors(skip: &str) -> Actors {
    let mut art = Painted::default();
    let points = |x: f64| {
        let row = |y: f64| vec![[x, y]];
        BTreeMap::from([("schulter".to_string(), row(-3.0)), ("guertel".to_string(), row(-2.0))])
    };
    let gaits = [GAIT_STAND, GAIT_WALK, GAIT_TROT, GAIT_GALLOP];
    for anim in gaits.into_iter().chain([CAST, BLOCK]) {
        art.add(HORSE, anim, clip(18, 18.0));
        art.add_points(HORSE, anim, points(0.5));
    }
    for anim in [CAST, BLOCK].into_iter().filter(|a| *a != skip) {
        let tex = ARM;
        art.add(ARMS, anim, Clip { tex, ..clip(35, 18.42) });
        art.add_points(ARMS, anim, points(0.2));
    }
    let a = crate::actors::gestures::gestures_tests::actors();
    a.lib.as_ref().unwrap().borrow_mut().painted = Some(Rc::new(art));
    a
}

fn cast(skill: &str) -> serde_json::Value {
    json!({"type": "skillCast", "from": 1, "skill": skill, "x": 4.0, "radius": 3.0})
}

/// Wo der Arm gezeichnet wird.
fn stamps(a: &Actors, w: &World) -> Vec<crate::art::record::Stamp> {
    let mut dst = Record::whole();
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, w.players[0].x, 45.3),
        ..Cell::default()
    };
    a.draw_arm(&mut dst, &c, &a.figs[&KING], w.players[0].x);
    dst.stamps
}

#[test]
fn in_jeder_gangart_folgt_auf_den_zauber_die_geste() {
    with_profile("k2c", || {
        for skill in ["fireball", "ironWall"] {
            let peak = gesture_peak(skill);
            for (vx, gait) in [
                (0.0, GAIT_STAND),
                (1.5, GAIT_WALK),
                (5.0, GAIT_TROT),
                (-9.0, GAIT_GALLOP),
            ] {
                let mut a = actors("");
                a.listen(&frame(1.0, &world(vx, &[]), &[]));
                a.listen(&frame(1.1, &world(vx, &[]), &[cast(skill)]));
                let fg = &a.figs[&KING];
                if vx.abs() < 2.3 {
                    assert_eq!((fg.pose.anim.as_str(), fg.arm), (peak.0, None), "{skill} {vx}");
                    continue;
                }
                assert_eq!(fg.pose.anim, gait, "{skill}: das Pferd läuft weiter");
                let arm = fg.arm.expect("der Arm zeigt die Geste");
                assert_eq!((arm.anim, tenths(arm.start)), (peak.0, 1));
                assert!(
                    (arm.entry + spell_time(skill).loose - peak.1).abs() < 1e-9,
                    "im rechten Moment"
                );
            }
        }
    });
}

/// Mit dem Banner in der Zügelhand hebt sich auch im Stand nur der andere Arm.
#[test]
fn banner_bleibt_in_der_hand() {
    with_profile("k2c", || {
        let mut a = actors("");
        let mut w = world(0.0, &[]);
        a.listen(&frame(1.0, &w, &[cast("fireball")]));
        assert_eq!(a.figs[&KING].pose.anim, CAST);
        w.players[0].banner = 1;
        a.listen(&frame(1.1, &w, &[]));
        let fg = &a.figs[&KING];
        assert_eq!(
            (fg.pose.anim.as_str(), fg.arm.map(|g| tenths(g.start))),
            (GAIT_STAND, Some(0))
        );
    });
}

/// Der Arm sitzt an der Schulter der Gangart, für jeden Spieler an seiner Figur, und endet mit der Geste; fehlt sein Blatt,
/// bleibt die Gangart.
#[test]
fn arm_sitzt_an_der_schulter_und_endet() {
    with_profile("k2c", || {
        let mut a = actors("");
        let mut w = world(5.0, &[]);
        w.players.push(Player {
            id: 2,
            index: 1,
            vx: 5.0,
            facing: -1,
            ..Player::default()
        });
        a.listen(&frame(1.0, &w, &[cast("fireball")]));
        assert!(a.figs[&Key { id: 2, ..KING }].arm.is_none(), "nur wer zaubert");
        let drawn = stamps(&a, &w);
        assert_eq!(drawn.len(), 1);
        assert_eq!(drawn[0].tex, ARM);
        let straight = |a: &mut Actors, left: bool| {
            a.figs.get_mut(&KING).unwrap().left = left;
            stamps(a, &w)[0].at
        };
        let (r, l) = (straight(&mut a, false), straight(&mut a, true));
        assert!(
            r.x > l.x.min(l.x + l.w),
            "0,3 Units nach vorn, gespiegelt nach hinten: {r:?} {l:?}"
        );
        assert_eq!(
            drawn[0].paint.unwrap().cloth,
            Cloth::None,
            "dieses Blatt hat keine Maske"
        );
        a.listen(&frame(3.2, &w, &[]));
        assert!(stamps(&a, &w).is_empty(), "vorbei");
        let mut b = actors(CAST);
        b.listen(&frame(1.0, &w, &[cast("fireball")]));
        assert_eq!(b.figs[&KING].pose.anim, GAIT_TROT);
        assert!(stamps(&b, &w).is_empty(), "ohne Blatt bleibt die Gangart");
    });
}
