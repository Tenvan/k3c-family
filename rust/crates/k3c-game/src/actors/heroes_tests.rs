//! B-1418: Nur Helden tragen ein Rückenbanner, jeder das seines Baus, und es steht hinter seiner Figur.

use std::rc::Rc;

use k3c_platform::TexId;

use super::*;
use crate::actors::figures::{Class, Key};
use crate::actors::gestures::gestures_tests::{actors, clip, frame, world};
use crate::art::Painted;
use crate::art::record::Record;
use crate::view::cell::{new_camera, rect};
use crate::view::frame::Seat;

const FLAG: TexId = TexId(9);

#[test]
fn banner_gehoert_zum_bau() {
    assert_eq!(flag_of(TEA_HOUSE), Some("objekte/banner-meister"));
    assert_eq!(flag_of(ROUND_TABLE), Some("objekte/banner-tafelritter"));
    assert_eq!(flag_of(""), None);
}

#[test]
fn nur_der_held_traegt_es_und_hinter_sich() {
    let mut a = actors();
    let mut art = Painted::default();
    art.add("truppen/krieger", "idle", clip(4, 8.0));
    art.add(
        "objekte/banner-meister",
        "stand",
        Clip {
            tex: FLAG,
            ..clip(10, 8.0)
        },
    );
    a.lib.as_ref().unwrap().borrow_mut().painted = Some(Rc::new(art));
    let mut w = world(0.0, &[]);
    let man = |id, x, hero: &str| Troop {
        id,
        x,
        kind: "warrior".into(),
        hero: hero.into(),
        ..Troop::default()
    };
    w.troops = vec![man(5, 3.0, TEA_HOUSE), man(6, 5.0, "")];
    let mut f = frame(1.0, &w, &[]);
    f.seats = vec![Seat::default()];
    a.listen(&f);
    // Ein leerer Ausschnitt zeigt keine Figuren
    let r = rect(0, 0, 1920, 540);
    let c = Cell {
        rect: r,
        camera: new_camera(r, 4.0, f64::from(UNIT)),
        ..Cell::default()
    };
    let mut dst = Record::whole();
    for t in &w.troops {
        let k = Key {
            stage: 0,
            class: Class::Troop,
            id: t.id,
        };
        a.draw_hero_flag(&mut dst, &c, &a.figs[&k], t);
    }
    assert_eq!(dst.of(FLAG).count(), 1);
    let mut dst = Record::whole();
    a.draw(&mut dst, &f, &c);
    assert_eq!(dst.of(FLAG).count(), 1);
    let man = dst.stamps.iter().rposition(|s| s.tex != FLAG && s.paint.is_some());
    assert!(dst.first(FLAG) < man, "das Banner steckt hinter dem Rücken");
}
