//! B-1431: Der Ninja lauert, der Busch wächst mit ihm und vergeht nach ihm; ein Treffer zuckt, nach dem letzten wird er Bauer.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::TexId;
use serde_json::json;

use super::super::gestures::gestures_tests::{actors, clip, frame, world};
use k3c_sim::state::World as SimWorld;
use k3c_sim::unit::warrior::lose_layer;
use k3c_sim::world::values_room::values;

use super::super::figures::Class;
use super::*;
use crate::art::record::Record;
use crate::art::{Clip, Config, Library, Painted};
use crate::view::cell::{new_camera, rect};

const MASK: TexId = TexId(9);

fn ninja(x: f64, hp: f64, hidden: bool) -> SimWorld {
    let mut w = world(0.0, &[]);
    w.troops.push(Troop {
        id: 5,
        kind: NINJA.into(),
        x,
        target_x: x,
        hp,
        hidden,
        ..Troop::default()
    });
    w
}

fn stage() -> Actors {
    let mut a = actors();
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    let anims = [ANIM_IDLE, CROUCH, "death", "angriff"];
    let mut art = Painted::of(anims.map(|n| (SHEET, n, clip(10, 10.0))));
    let mask = Clip {
        tex: MASK,
        ..clip(7, 20.0)
    };
    art.add(SHEET, HURT, mask);
    lib.painted = Some(Rc::new(art));
    a.lib = Some(Rc::new(RefCell::new(lib)));
    a
}

const KEY: Key = Key {
    stage: 0,
    class: Class::Troop,
    id: 5,
};

#[test]
fn versteckter_ninja_hockt_hinter_seinem_busch() {
    with_profile("k2c", || {
        let mut a = stage();
        a.listen(&frame(1.0, &ninja(20.0, 6.0, false), &[]));
        assert_eq!(a.figs[&KEY].pose.anim, ANIM_IDLE);
        a.listen(&frame(1.2, &ninja(20.0, 6.0, true), &[]));
        let fg = &a.figs[&KEY];
        assert_eq!(fg.pose.anim, CROUCH);
        assert!(fg.lurk.shut > 0.0 && fg.lurk.shut < 1.0 && fg.lurk.x == 20.0);
        a.listen(&frame(2.0, &ninja(20.0, 6.0, true), &[]));
        assert!((a.figs[&KEY].lurk.shut - 1.0).abs() < 1e-9);
        a.listen(&frame(2.5, &ninja(19.0, 6.0, false), &[]));
        let l = a.figs[&KEY].lurk;
        assert!(
            l.shut > 0.0 && l.shut < 1.0 && l.x == 20.0,
            "der Busch bleibt stehen und vergeht: {l:?}"
        );
    });
}

/// Schlägt den Ninja der Welt nieder, wie es die Simulation tut: Er bleibt mit seiner ID und wird Bauer.
fn beaten(mut w: SimWorld) -> SimWorld {
    let v = values(&w);
    w.troops[0].hp = 0.0;
    lose_layer(&mut w, &v, 0);
    assert_eq!((w.troops[0].id, w.troops[0].data_kind()), (5, "peasant"));
    assert_eq!(w.drops[0].kind, NINJA, "das Katana liegt am Boden");
    w
}

#[test]
fn verlust_zuckt_und_wird_bauer() {
    with_profile("k2c", || {
        let mut a = stage();
        a.listen(&frame(1.0, &ninja(3.0, 6.0, true), &[]));
        a.listen(&frame(2.0, &ninja(3.0, 6.0, true), &[]));
        let w = beaten(ninja(3.0, 6.0, true));
        a.listen(&frame(2.05, &w, &[]));
        let fg = &a.figs[&KEY];
        assert_eq!(
            (fg.look.asset.as_str(), fg.pose.anim.as_str()),
            (SHEET, HURT),
            "erst zuckt er"
        );
        assert!(fg.lurk.shut > 0.9, "der Busch steht noch");
        a.listen(&frame(2.3, &w, &[]));
        let fg = &a.figs[&KEY];
        assert_ne!(fg.look.asset, SHEET, "dann steht der Bauer da");
        assert!(fg.lurk.shut > 0.5 && fg.lurk.shut < 1.0, "der Busch vergeht");
        let mut dst = Record::whole();
        let r = rect(0, 0, 1920, 540);
        let c = Cell {
            rect: r,
            camera: new_camera(r, 3.0, f64::from(UNIT)),
            ..Cell::default()
        };
        a.draw_figure(&mut dst, &c, KEY, 3.0);
        assert_eq!(dst.of(MASK).count(), 1, "Maske und Klinge verblassen über ihm");
        for i in 0..20 {
            a.listen(&frame(2.4 + 0.1 * f64::from(i), &w, &[]));
        }
        assert!(
            a.figs[&KEY].lurk == Lurk::default() && a.fallen.is_empty(),
            "nichts bleibt übrig"
        );
    });
}

/// Truppen sterben nicht: Wer nach einem Treffer auf eine andere Ebene geht, fällt nicht im Bild.
#[test]
fn abreise_nach_treffer_ist_kein_tod() {
    with_profile("k2c", || {
        let mut a = stage();
        a.listen(&frame(1.0, &ninja(20.0, 6.0, false), &[]));
        a.listen(&frame(1.1, &ninja(20.0, 4.0, false), &[]));
        assert_eq!(a.figs[&KEY].pose.anim, HURT);
        let hit = json!({"type": "hit", "target": "troop", "id": 5, "x": 20.0, "damage": 1.0});
        a.listen(&frame(1.2, &world(0.0, &[]), &[hit]));
        assert!(a.fallen.is_empty() && a.figs.keys().all(|k| k.class != Class::Troop));
    });
}
