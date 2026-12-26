//! B-1149: Wachstumsstufen der Plantage.

use k3c_sim::state::ResourceNode;

use super::nature::{painted_tree_look, seedling_look};
use super::plan::{Planner, Sheets};
use super::plan_objects::young_stage;

#[test]
fn jungbaum_in_der_zweiten_haelfte() {
    assert!(!young_stage(0.0, 60.0), "Platz wächst nicht");
    assert!(!young_stage(40.0, 60.0), "erste Hälfte: Setzling");
    assert!(
        young_stage(30.0, 60.0) && young_stage(1.0, 60.0),
        "zweite Hälfte: Jungbaum"
    );
    assert!(!young_stage(10.0, 0.0), "ohne Wachszeit nie");
}

/// Setzling, Jungbaum und Baum unterscheiden sich aus der Ferne: jede Stufe ist mindestens ein Drittel höher als die vorige.
#[test]
fn drei_stufen_wachsen_sichtbar() {
    let looks = [seedling_look(), painted_tree_look(false), painted_tree_look(true)];
    let Some(art) = crate::art::dry::sheets(&looks.map(|l| l.asset)) else {
        return;
    };
    let high = looks.map(|l| art.size_of(l.asset, l.anim).expect("Blatt").1);
    assert!(high.windows(2).all(|h| h[1] > h[0] * 4.0 / 3.0), "{high:?}");
}

/// Beim Fällen sinkt der Baum der Baumschule zusammen.
#[test]
fn baumschule_mit_gemalten_baeumen() {
    use crate::art::{Clip, Painted};
    let clip = Clip {
        tex: k3c_platform::TexId(0),
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 100.0,
        h: 150.0,
        columns: 1,
        foot: (50.0, 150.0),
        density: 45.3,
        stride: 0.0,
    };
    let mut n = ResourceNode {
        kind: "tree".into(),
        progress: 0.5,
        ..ResourceNode::default()
    };
    n.x = 3.0;
    let art = Painted::of([("landschaft/jungbaum-1", "ruhe", clip)]);
    let mut p = Planner::new(Some(std::rc::Rc::new(art)));
    p.felled_tree(&n, 3.0);
    assert_eq!(p.body[0].look, painted_tree_look(true));
    assert!(p.body[0].sy < 1.0, "beim Fällen sinkt er zusammen");
}
