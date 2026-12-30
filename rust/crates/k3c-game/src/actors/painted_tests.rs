//! Gangart nach Tempo, Bewegung der Truppen, Strecke statt Zeit.

use k3c_sim::state::Job;

use super::*;
use crate::actors::anim::Pose;

#[test]
fn ritt_ist_trab_und_shift_galopp() {
    let gait = |v: f64| painted_gait(v).gait;
    assert_eq!(
        [0.0, 1.3, 5.0, -5.5, 9.0].map(gait),
        ["stand", "schritt", "trab", "trab", "galopp"]
    );
}

#[test]
fn bauen_und_sitzen() {
    let want = |anim: &str| Want {
        anim: anim.to_string(),
        ..Want::default()
    };
    let mut t = Troop {
        id: 2,
        kind: "citizen".into(),
        job: Some(Job {
            r#type: "build".into(),
            ..Job::default()
        }),
        ..Troop::default()
    };
    assert_eq!(painted_want(want(ANIM_ATTACK), &t, false).anim, BUILD);
    t.job = None;
    assert_eq!(
        painted_want(want(ANIM_ATTACK), &t, false).anim,
        ANIM_ATTACK,
        "Hacken bleibt Hacken"
    );
    t.hammer = true;
    let craft = |fells| painted_want(want(ANIM_ATTACK), &t, fells).anim;
    assert_eq!(craft(true), ANIM_ATTACK, "Bäume fällt der Handwerker mit der Axt");
    assert_eq!(craft(false), BUILD, "Stein und Erz schlägt er mit dem Hammer");
}

#[test]
fn gangart_folgt_der_strecke_schlag_der_zeit() {
    let clip = |stride: f64| Clip {
        tex: k3c_platform::TexId(0),
        glow: None,
        frames: 16,
        fps: 20.0,
        w: 10.0,
        h: 10.0,
        columns: 4,
        foot: (5.0, 10.0),
        density: UNIT,
        stride,
    };
    let mut a = super::super::new(None);
    let mut fg = a.figure(Default::default(), Default::default());
    fg.phase = 0.5;
    fg.shift = 0.0;
    assert_eq!(fg.frame_of(&clip(4.0), 99.0, 0.0), 8, "Hufe hängen am Weg");
    fg.pose = Pose {
        dur: 0.8,
        start: 10.0,
        ..Pose::default()
    };
    assert_eq!(fg.frame_of(&clip(0.0), 10.25, 0.0), 5);
    assert_eq!(fg.frame_of(&clip(0.0), 99.0, 0.0), 15, "Schlag bleibt am Ende stehen");
}
