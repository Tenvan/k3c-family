//! Zeichnen einer Zelle: gemalte Figuren stehen am Boden, auch außerhalb der Zelle zeichenbar; ohne Blatt bleibt die Stelle leer.

use k3c_platform::TexId;
use k3c_sim::state::{Enemy, Player, Troop};

use super::super::gestures::gestures_tests::{actors, clip, frame};
use super::*;
use crate::art::brush::UNIT;
use crate::art::record::Record;
use crate::art::{Clip, Painted, asked};
use crate::view::cell::{new_camera, rect};
use crate::view::frame::Seat;

const BODY: TexId = TexId(7);

fn cell(x: f64) -> Cell {
    let r = rect(0, 0, 1920, 540);
    Cell {
        rect: r,
        camera: new_camera(r, x, f64::from(UNIT)),
        ..Cell::default()
    }
}

/// Ein Krieger bei 10; `dress` nimmt ihm das Blatt.
fn warrior(dress: bool) -> (Actors, SimWorld) {
    let a = actors();
    if dress && let Some(lib) = &a.lib {
        let body = Clip {
            tex: BODY,
            ..clip(1, 1.0)
        };
        lib.borrow_mut().painted = Some(Rc::new(Painted::of([("truppen/krieger", "idle", body)])));
    }
    let w = SimWorld {
        troops: vec![Troop {
            id: 1,
            kind: "warrior".into(),
            x: 10.0,
            hp: 10.0,
            max_hp: 20.0,
            ..Troop::default()
        }],
        ..SimWorld::default()
    };
    (a, w)
}

const WARRIOR: Key = Key {
    stage: 0,
    class: Class::Troop,
    id: 1,
};

#[test]
fn gemalte_figur_steht_im_bild_und_ohne_blatt_bleibt_die_stelle_leer() {
    let (mut a, w) = warrior(true);
    a.listen(&frame(1.0, &w, &[]));
    let mut dst = Record::default();
    assert!(a.draw_figure(&mut dst, &cell(10.0), WARRIOR, 10.0));
    let at = dst.of(BODY).next().expect("Krieger im Bild").at;
    assert!((at.x + at.w / 2.0 - 960.0).abs() < 1.0, "mitten in der Zelle: {at:?}");
    let far = Key { id: 99, ..WARRIOR };
    assert!(!a.draw_figure(&mut dst, &cell(10.0), far, 10.0), "unbekannte Figur");
    assert!(
        a.draw_figure(&mut dst, &cell(10.0), WARRIOR, 5000.0),
        "auch außerhalb zeichenbar, ihre Anzeigen prüfen selbst"
    );

    let (mut a, w) = warrior(false);
    let mut f = frame(1.0, &w, &[]);
    f.seats = vec![Seat::default()];
    a.listen(&f);
    asked::take();
    let mut dst = Record::default();
    a.draw(&mut dst, &f, &cell(10.0));
    assert!(
        dst.stamps.is_empty() && dst.rects.is_empty(),
        "weder Bild noch Balken: {dst:?}"
    );
    let asked = asked::take();
    assert!(
        asked.iter().any(|m| format!("{m:?}").contains("truppen/krieger")),
        "{asked:?}"
    );
}

/// Die Pose folgt nur dem Takt: Wer zwischen den Bildern gar nicht oder mehrmals zeichnet, zeigt danach dasselbe.
#[test]
fn die_pose_haengt_nicht_am_zeichnen() {
    let (mut a, mut b) = (actors(), actors());
    let mut w = SimWorld {
        players: vec![Player {
            id: 1,
            x: 50.0,
            vx: 5.0,
            facing: 1,
            ..Player::default()
        }],
        enemies: vec![Enemy {
            id: 2,
            kind: "greed".into(),
            x: 52.0,
            ..Enemy::default()
        }],
        ..SimWorld::default()
    };
    for i in 0..40_i32 {
        w.players[0].x += 0.2;
        w.enemies[0].x -= 0.05;
        let mut f = frame(f64::from(i) / 30.0, &w, &[]);
        f.seats = vec![Seat::default()];
        a.listen(&f);
        b.listen(&f);
        for k in 0..(i % 3) {
            b.draw(&mut Record::default(), &f, &cell(50.0 + f64::from(k) * 40.0));
        }
    }
    let state = |a: &Actors| -> Vec<_> {
        a.figs
            .values()
            .map(|f| (f.pose.clone(), f.phase, f.left, f.lift))
            .collect()
    };
    assert_eq!(state(&a).len(), 2);
    assert_eq!(state(&a), state(&b));
}
