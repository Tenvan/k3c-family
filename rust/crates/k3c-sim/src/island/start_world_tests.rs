//! B-1510: Die Start-Ausstattung steht allein in der Welten-Datei.

use super::{begin_new, begin_next, found};
use crate::island::testutil::{load_island, new_island, run_island, save_json, test_data, test_rules};
use crate::island::worlds::load_world;
use crate::island::{Island, add_island_player};
use crate::state::PlayerCommand;
use k3c_data::{Data, Source};
use std::path::Path;

fn start(data: &Data) -> Island {
    let mut isl = new_island(data, "ausstattung", &[0, 1]);
    begin_new(&mut isl);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    isl
}

/// Gold (Haufen, Beutel), Holz (Stapel, Vorrat) und alles, was in Regalen oder am Boden liegt.
fn goods(isl: &Island) -> (i64, i64, i64, i64) {
    let w = &isl.stages[0];
    let purse: i64 = w.players.iter().map(|p| p.gold).sum();
    let gold = w.gold_pile + w.castle_gold + purse;
    let wood = w.wood_pile + w.stock.wood;
    let racks = |s: &crate::state::Site| s.hammers + s.bows + s.swords + s.armors;
    let shelves: i64 = w.sites.iter().chain(&w.reserved).map(racks).sum();
    (gold, wood, shelves, w.drops.len() as i64)
}

/// AC-01: Standardwelt: 100 Gold, 90 Holz, sonst nichts.
#[test]
fn standardwelt_beginnt_mit_gold_und_holz() {
    let isl = start(&test_data());
    assert_eq!(goods(&isl), (100, 90, 0, 0));
}

/// AC-02: Die Welten-Datei bestimmt die Werte; ohne Angabe ist alles 0.
#[test]
fn ohne_angabe_in_der_welt_ist_alles_null() {
    let mut data = test_data();
    let islands = data.standard_world.islands.as_mut().expect("Inseln");
    for i in islands.iter_mut() {
        let o = i.as_object_mut().expect("Insel");
        o.remove("startGold");
        o.remove("startWood");
    }
    assert_eq!(goods(&start(&data)), (0, 0, 0, 0));
    for i in data.standard_world.islands.as_mut().expect("Inseln") {
        i["startGold"] = 7.into();
        i["startWood"] = 11.into();
    }
    assert_eq!(goods(&start(&data)), (7, 11, 0, 0));
}

/// AC-03: Weder die Gründung noch ein neuer Tag oder das Laden legen etwas nach.
#[test]
fn nichts_wird_nachgelegt() {
    let data = test_data();
    let mut isl = start(&data);
    let idle = [PlayerCommand::default(), PlayerCommand::default()];
    let w = &mut isl.stages[0];
    w.gold_pile -= 3; // das Schild
    found(w);
    isl.stock = isl.stages[0].stock.clone(); // wie nach dem Takt, in dem die Münze gründet
    let before = goods(&isl);
    assert_eq!(
        (before.1, before.2, before.3),
        (90, 0, 0),
        "keine Regale, nichts am Boden"
    );
    let pile = isl.stages[0].gold_pile;
    let day = isl.stages[0].cycle.day;
    for _ in 0..40 {
        run_island(&mut isl, &data, &idle, 30.0);
        if isl.stages[0].cycle.day > day {
            break;
        }
    }
    assert!(isl.stages[0].cycle.day > day, "kein neuer Tag");
    let after = goods(&isl);
    assert_eq!((after.1, after.2, after.3), (90, 0, 0), "am Morgen");
    assert_eq!(isl.stages[0].gold_pile, pile, "der Haufen wächst nicht");
    let loaded = load_island(&data, &save_json(&isl, "t"));
    assert_eq!(goods(&loaded), goods(&isl), "beim Laden");
}

/// Wer nach der Gründung beitritt, bekommt `startGold` der Insel, ohne Angabe nichts.
#[test]
fn spaetbeitritt_bekommt_das_gold_der_welt() {
    for want in [Some(7), None] {
        let mut data = test_data();
        for i in data.standard_world.islands.as_mut().expect("Inseln") {
            let o = i.as_object_mut().expect("Insel");
            o.remove("startGold");
            if let Some(g) = want {
                o.insert("startGold".into(), g.into());
            }
        }
        let mut isl = new_island(&data, "spaet", &[0, 1]);
        begin_new(&mut isl);
        add_island_player(&mut isl, 0);
        found(&mut isl.stages[0]);
        add_island_player(&mut isl, 0);
        assert_eq!(isl.stages[0].players[1].gold, want.unwrap_or(0));
    }
}

/// AC-02 auf der nächsten Insel: `startGold` liegt im Haufen; ohne Angabe nur, was zum Gründen fehlt.
#[test]
fn nach_der_ueberfahrt_gilt_start_gold_der_insel() {
    for (own, want) in [(Some(40), 40), (None, 6)] {
        let mut isl = new_island(&test_data(), "ueberfahrt", &[0, 1]);
        isl.stages[0].start.gold = own;
        begin_next(&mut isl);
        assert_eq!(isl.stages[0].gold_pile, want);
    }
}

/// AC-01: Alle vier Welten-Dateien beginnen auf der ersten Insel mit 100 Gold und 90 Holz.
#[test]
fn jede_welten_datei_nennt_gold_und_holz_der_ersten_insel() {
    let data = test_data();
    let rules = test_rules(&data);
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data");
    for id in ["standard", "britannien", "nil", "sengoku"] {
        let world = load_world(&Source::Dir(root.clone()), id, &data, &rules).expect(id);
        assert!(!world.islands.is_empty(), "{id}");
        let first = &world.islands[0];
        assert_eq!((first.start_gold, first.start_wood), (Some(100), Some(90)), "{id}");
    }
}
