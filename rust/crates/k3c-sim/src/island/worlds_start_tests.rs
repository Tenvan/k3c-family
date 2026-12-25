//! B-1371: Jede Datei unter data/worlds/ startet über den Ladeweg des Spiels (`load_game`, `load_world`), auch neue.

use std::path::PathBuf;

use k3c_data::{Data, Source, load_game};
use k3c_level::rules::Rules;

use super::super::testutil::DT;
use super::super::{add_island_player, create_island_in, load_world, step_island};
use crate::state::purse::purse_max_of;

fn data_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data")
}

fn world_ids() -> Vec<String> {
    let dir = std::fs::read_dir(data_dir().join("worlds")).expect("data/worlds");
    let mut ids: Vec<String> = dir
        .filter_map(|e| e.ok()?.file_name().to_str()?.strip_suffix(".json").map(String::from))
        .collect();
    ids.sort();
    ids
}

fn start(src: &Source, data: &Data, rules: &Rules, id: &str, players: usize) -> Result<(), String> {
    let world = load_world(src, id, data, rules)?;
    let first = world.islands.first().ok_or("Welt ohne Insel")?;
    let opts = first.create_options(&data.biomes);
    let mut isl = create_island_in(data, &world, "start", &first.depths, 1.0, opts)?;
    for _ in 0..players {
        add_island_player(&mut isl, 0);
    }
    for _ in 0..10 {
        step_island(&mut isl, &[], &data.difficulty, DT);
    }
    Ok(())
}

#[test]
fn jede_welt_startet_mit_einem_und_zwei_spielern() {
    let src = Source::Dir(data_dir());
    let data = load_game(&src).expect("Daten");
    let hub = src.read("hub.json").expect("hub.json");
    let rules = Rules::from_data(&data, &hub).expect("Regeln");
    let ids = world_ids();
    assert!(ids.len() >= 4, "Welten: {ids:?}");
    let mut broken = Vec::new();
    for id in &ids {
        for players in [1, 2] {
            if let Err(e) = start(&src, &data, &rules, id, players) {
                broken.push(format!("{id} ({players}): {e}"));
            }
        }
    }
    assert!(broken.is_empty(), "{broken:#?}");
}

/// B-1388/AC-02: In jeder Welt startet jeder Monarch mit 100 Gold, und der Beutel fasst sie, auch zu zweit.
#[test]
fn jeder_monarch_startet_mit_hundert_gold() {
    let src = Source::Dir(data_dir());
    let data = load_game(&src).expect("Daten");
    let rules = Rules::from_data(&data, &src.read("hub.json").expect("hub.json")).expect("Regeln");
    for id in world_ids() {
        let world = load_world(&src, &id, &data, &rules).expect(&id);
        let first = world.islands.first().expect("Insel");
        let opts = first.create_options(&data.biomes);
        let mut isl = create_island_in(&data, &world, "startgold", &first.depths, 1.0, opts).expect(&id);
        let last = isl.stages.len() - 1;
        for stage in [0, 0, last] {
            add_island_player(&mut isl, stage);
        }
        for (i, w) in isl.stages.iter().enumerate() {
            for p in &w.players {
                let max = purse_max_of(w, p, w.island_ref_view().as_ref());
                assert_eq!((p.gold, max), (100, 100), "{id}, Stufe {i}, Monarch {}", p.index);
            }
        }
        assert_eq!(isl.stages.iter().map(|w| w.players.len()).sum::<usize>(), 3);
    }
}
