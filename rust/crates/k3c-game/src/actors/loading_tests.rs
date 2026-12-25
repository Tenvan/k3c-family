//! Figuren einer Ebene, deren Paket noch lädt: Ihre Hälfte ist dunkel, dort darf nichts Altes entstehen.

use std::cell::RefCell;
use std::rc::Rc;

use k3c_data::look::with_profile;
use k3c_platform::Frame as Batch;
use k3c_sim::state::{Player, Troop, World as SimWorld};

use crate::actors::new;
use crate::art::packs::{Pack, Packs};
use crate::art::packs_testutil::{Shelfmark, grafik, need};
use crate::art::{Config, Library};
use crate::view::frame::{Frame, Stage};

fn stage(index: i64, level: &str) -> Stage {
    let w = SimWorld {
        players: vec![Player {
            id: index + 1,
            index,
            ..Player::default()
        }],
        troops: vec![Troop {
            id: 9,
            kind: "archer".into(),
            ..Troop::default()
        }],
        ..SimWorld::default()
    };
    Stage {
        index,
        level: level.into(),
        world: Some(Rc::new(w)),
        ..Stage::default()
    }
}

/// Spieler 1 steht im Wald, Spieler 2 kommt in der Höhle an, die noch lädt. Bis sie fertig ist, zeichnet in seiner Hälfte
/// niemand; ihre Figuren dürfen darum keine alten Rig-Bilder anfordern. Sonst fiele das Lesen und Hochladen in das nächste
/// Bild der anderen Hälfte (gemessen 28 bis 49 ms in einem Bild).
#[test]
fn ladende_ebene_fordert_keine_alten_figuren_an() {
    with_profile("k2c", || {
        let c = &mut Batch::new();
        let mut lib = Library::new(Config {
            grafik_dir: grafik("actors-laden"),
            font_path: "gibt-es-nicht.ttf".into(),
            ..Config::default()
        })
        .unwrap();
        let dir = lib.config().grafik_dir.clone();
        let mut packs = Packs::open(&dir, Box::new(Shelfmark::default()), need("forest"), c)
            .unwrap()
            .unwrap();
        packs.want(&[need("forest"), need("cave")], &[]);
        assert_eq!(packs.state("cave"), Pack::Loading);
        lib.shelf = Some(packs.shelf());
        lib.packs = Some(packs);
        let mut a = new(Some(Rc::new(RefCell::new(lib))));
        a.listen(&Frame {
            stages: vec![stage(0, "forest"), stage(1, "cave")],
            ..Frame::default()
        });
        let of = |a: &crate::actors::Actors, stage| a.figs.keys().filter(|k| k.stage == stage).count();
        assert_eq!((of(&a, 0), of(&a, 1)), (2, 0), "in der dunklen Hälfte entsteht nichts");
        let lib = a.lib.clone().unwrap();
        lib.borrow_mut().run_packs(c, None);
        a.listen(&Frame {
            stages: vec![stage(0, "forest"), stage(1, "cave")],
            ..Frame::default()
        });
        assert_eq!(of(&a, 1), 2, "nach dem Laden stehen sie da");
    });
}
