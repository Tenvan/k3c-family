//! Zwei Spieler in getrennten Ebenen: Es gibt eine Musik für beide. Der Kampf des einen gilt auch für den anderen, und wer
//! aus dem Kampf in eine andere Ebene geht, hat nicht gewonnen.

use std::rc::Rc;

use k3c_sim::state::Enemy;

use super::music::MusicState;
use super::testutil::{game_frame, planner, stage_world};
use crate::view::frame::{Frame, Stage};

/// Spieler 1 oben, Spieler 2 in der Ebene `below`; dort steht bei `boss` ein Boss neben ihm.
fn apart(below: i64, boss: bool) -> Frame {
    let mut f = game_frame(&stage_world("day", &[10.0, 10.0]), 2, &[]);
    let mut w = stage_world("day", &[10.0, 10.0]);
    w.biome.id = if below == 1 { "cave" } else { "mine" }.into();
    w.biome.depth = below;
    if boss {
        w.enemies = vec![Enemy {
            id: 1,
            boss: true,
            hp: 10.0,
            max_hp: 10.0,
            x: 12.0,
            ..Enemy::default()
        }];
    }
    f.stages.push(Stage {
        index: below,
        depth: below,
        world: Some(Rc::new(w)),
        ..Stage::default()
    });
    f.seats[1].stage = below;
    f
}

#[test]
fn bosskampf_unten_spielt_fuer_beide() {
    let mut p = planner();
    let mut seen = Vec::new();
    let mut hold = |p: &mut super::mix::Planner, f: &Frame, n: u32| {
        seen.clear();
        for _ in 0..n {
            p.plan(f);
            if seen.last() != Some(&p.score.state) {
                seen.push(p.score.state);
            }
        }
        seen.clone()
    };
    assert_eq!(
        hold(&mut p, &apart(1, false), 90),
        [MusicState::Day],
        "ruhig: der Tag oben gilt"
    );
    assert_eq!(hold(&mut p, &apart(1, true), 30).last(), Some(&MusicState::Boss));
    assert_eq!(p.mix.music[0].slot, "music:boss");
    // Er flieht über die Treppe in die Mine, der Boss lebt noch: keine Entwarnung, zurück zum Tag
    let after = hold(&mut p, &apart(2, false), 900);
    assert!(!after.contains(&MusicState::Clear), "kein Sieg: {after:?}");
    assert_eq!(after.last(), Some(&MusicState::Day));
}
