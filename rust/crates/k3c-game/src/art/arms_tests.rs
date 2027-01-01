//! B-1375: Der Arm der Gesten sitzt an der Schulter, wie auch immer der Reiter sich gerade neigt.

use super::*;

fn near([x, y]: [f64; 2], [u, v]: [f64; 2]) -> bool {
    (x - u).abs() < 1e-9 && (y - v).abs() < 1e-9
}

#[test]
fn arm_folgt_schulter_und_neigung() {
    let own = [[0.2, -3.0], [0.2, -2.0]];
    let same = Joint::of(own, own);
    assert!(near(same.at, [0.0; 2]) && same.turn.abs() < 1e-9);
    // Nach vorn geneigt: Der Gürtel liegt hinter der Schulter
    let bent = [[0.5, -2.8], [0.5 - 0.6, -2.8 + 0.8]];
    let j = Joint::of(bent, own);
    assert!(j.turn > 0.0, "nach vorn: {}", j.turn);
    assert!(near(j.map(own[0]), bent[0]) && near(j.map(own[1]), bent[1]));
    let hand = j.map([1.2, -3.0]);
    assert!(hand[1] > bent[0][1], "die Hand sinkt mit: {hand:?}");
}

#[test]
fn nur_der_arm_im_ritt_oder_mit_banner() {
    let rider = |vx: f64, banner: i64| Player {
        vx,
        banner: banner as _,
        ..Player::default()
    };
    assert!(!only_arm(&rider(0.0, 0)) && !only_arm(&rider(-1.5, 0)));
    assert!(only_arm(&rider(-5.0, 0)) && only_arm(&rider(9.0, 0)) && only_arm(&rider(0.0, 1)));
}
