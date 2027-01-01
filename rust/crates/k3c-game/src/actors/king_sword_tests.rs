//! B-1418: Das Königsschwert liegt in der Hand dessen, der es gezogen hat, folgt dem Hieb und verschwindet am Morgen.

use std::collections::BTreeMap;
use std::rc::Rc;

use k3c_platform::TexId;

use super::*;
use crate::actors::figures::{Class, Key};
use crate::actors::gestures::CAST;
use crate::actors::gestures::gestures_tests::{actors, clip, frame, world};
use crate::art::HORSE;
use crate::art::record::Record;
use crate::view::cell::{new_camera, rect};

const BLADE: TexId = TexId(9);

/// Der Reiter mit Zügelhand, Gürtel und einem Hieb, dessen Klinge in Bild 1 waagrecht nach vorn zeigt.
fn sheets() -> Painted {
    let mut art = Painted::default();
    let row = |l: &[[f64; 2]]| l.to_vec();
    art.add(HORSE, GAIT_STAND, clip(2, 6.0));
    let stand = [("hand", row(&[[0.6, -2.5]])), ("guertel", row(&[[0.1, -2.4]]))];
    art.add_points(
        HORSE,
        GAIT_STAND,
        BTreeMap::from(stand.map(|(k, v)| (k.to_string(), v))),
    );
    art.add(HORSE, STRIKE, clip(2, 6.0));
    let hit = [
        ("hand", row(&[[0.6, -2.5], [0.9, -2.3]])),
        ("klinge", row(&[[0.6, -2.5], [1.9, -2.3]])),
    ];
    art.add_points(HORSE, STRIKE, BTreeMap::from(hit.map(|(k, v)| (k.to_string(), v))));
    art.add(
        SWORD.0,
        SWORD.1,
        Clip {
            tex: BLADE,
            ..clip(1, 1.0)
        },
    );
    art
}

#[test]
fn griff_folgt_hand_hieb_und_banner() {
    let art = sheets();
    let of = |anim, i, banner| grip(&art, HORSE, (anim, i), banner);
    assert_eq!(
        of(GAIT_STAND, 0, false),
        Grip {
            at: [0.6, -2.5],
            lean: PAINTED
        }
    );
    assert_eq!(
        of(CAST, 5, false).at,
        [0.6, -2.5],
        "beim Zaubern bleibt es in der Zügelhand"
    );
    assert_eq!(
        of(GAIT_STAND, 0, true),
        Grip {
            at: [0.1, -2.4],
            lean: HANGING
        }
    );
    assert_eq!(of(STRIKE, 0, false).lean, PAINTED, "noch steckt die Klinge");
    let hit = of(STRIKE, 1, false);
    assert_eq!(hit.at, [0.9, -2.3]);
    assert!((hit.lean - std::f64::consts::FRAC_PI_2).abs() < 1e-9, "{}", hit.lean);
}

#[test]
fn nur_wer_es_gezogen_hat_und_nur_nachts() {
    let mut a = actors();
    a.lib.as_ref().unwrap().borrow_mut().painted = Some(Rc::new(sheets()));
    let mut w = world(0.0, &[]);
    (w.cycle.phase, w.cycle.day) = ("night".into(), 4);
    let mut second = w.players[0].clone();
    (second.id, second.index, second.x) = (second.id + 1, 1, second.x + 3.0);
    (second.king_sword, second.sword_night) = (true, 4);
    w.players.push(second);
    a.listen(&frame(1.0, &w, &[]));
    // Ein leerer Ausschnitt zeigt keine Figuren
    let r = rect(0, 0, 1920, 540);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 0.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let shown = |w: &World| {
        let mut dst = Record::whole();
        for p in &w.players {
            let k = Key {
                stage: 0,
                class: Class::Player,
                id: p.id,
            };
            a.draw_king_sword(&mut dst, &c, (&a.figs[&k], p.x), (w, p));
        }
        dst.of(BLADE).count()
    };
    assert_eq!(shown(&w), 1, "nur Spieler 2");
    (w.players[0].king_sword, w.players[0].sword_night) = (true, 4);
    assert_eq!(shown(&w), 2, "beide Könige");
    w.cycle.phase = "dawn".into();
    assert_eq!(shown(&w), 0);
}
