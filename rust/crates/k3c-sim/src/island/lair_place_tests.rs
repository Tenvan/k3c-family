//! B-1419: Lage der Baue in jeder Ebene, über alle Welten, Inseln, Tiefen und feste Startwerte.

use std::path::{Path, PathBuf};

use k3c_data::{Data, Source, load_game};
use k3c_level::rules::Rules;

use super::side_lair_tests::{lair_x, step, wake};
use crate::island::testutil::DT;
use crate::island::{add_island_player, create_island_in, load_world};
use crate::state::World;
use crate::world::forest::CLEARING_RADIUS;

const SEEDS: [&str; 4] = ["bau-a", "bau-b", "bau-c", "bau-d"];
const MIN_GAP_UNITS: f64 = 3.0;

/// Fehler, wenn im Wald ein Baum auf der Lichtung des Baus steht.
fn tree_at_lair(w: &World, x: f64) -> Option<String> {
    let trees = w.nodes.iter().filter(|n| n.kind == "tree").map(|n| (n.x - x).abs());
    let nearest = trees.fold(f64::INFINITY, f64::min);
    (w.biome.depth == 0 && nearest < CLEARING_RADIUS).then(|| format!("Baum {nearest} Units am Bau"))
}

/// Fehler, wenn ein Monarch an einer Mauer der Zonen 1 bis 3 den freiwilligen Endboss im Bau wach hielte (`sleepUnits`). Die
/// Zonen 4 und 5 reichen auf der kleinsten Insel bis auf 41 und 21 Units an den Bau: Wer dort steht, ist in seiner Nähe.
fn wall_near(w: &World, x: f64, sleep_units: f64) -> Option<String> {
    let walls = w.level.sites.iter().filter(|s| s.kind == "wall" && s.zone < 4);
    let away = walls.map(|s| (s.x - x).abs()).fold(f64::INFINITY, f64::min);
    (w.side_lair && away <= sleep_units).then(|| format!("Mauer nur {away} Units am Bau"))
}

/// Kennungen aller Welten aus `data/worlds`.
pub(in crate::island) fn world_ids(dir: &Path) -> Vec<String> {
    std::fs::read_dir(dir.join("worlds"))
        .expect("data/worlds")
        .filter_map(|e| e.ok()?.file_name().to_str()?.strip_suffix(".json").map(String::from))
        .collect()
}

/// Quelle, Daten und Regeln des Spiels aus `data/`.
pub(in crate::island) fn game() -> (Source, Data, Rules) {
    let src = Source::Dir(data_dir());
    let data = load_game(&src).expect("Daten");
    let rules = Rules::from_data(&data, &src.read("hub.json").expect("hub.json")).expect("Regeln");
    (src, data, rules)
}

pub(in crate::island) fn data_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data")
}

/// Eisenstollen der ersten Insel: Der Monarch weckt den Endboss, reitet heim und verteidigt die Mauer der Zone 2 auf der Seite
/// des Baus. Der Boss schläft ein, obwohl die Mauer näher am Bau als an der Burg steht. Ein zweiter Spieler ist im Wald.
#[test]
fn an_der_eigenen_mauer_schlaeft_der_boss_ein() {
    let (src, data, rules) = game();
    let mut world = load_world(&src, "standard", &data, &rules).expect("Welt");
    world.islands.truncate(1);
    let def = world.islands[0].clone();
    let opts = def.create_options(&data.biomes);
    let mut isl = create_island_in(&data, &world, SEEDS[0], &def.depths, 1.0, opts).expect("Insel");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 3);
    wake(&mut isl, &data, 3);
    let w = &isl.stages[3];
    let (x, hub) = (lair_x(w).expect("Bau"), w.hub_x);
    let side = (x - hub).signum();
    let walls = w.level.sites.iter().filter(|s| s.kind == "wall" && s.zone == 2);
    let at = walls
        .map(|s| s.x)
        .find(|a| (a - hub) * side > 0.0)
        .expect("Mauer der Zone 2");
    assert!((at - x).abs() < (at - hub).abs(), "nah am Bau");
    let secs = w.lair_boss.as_ref().expect("Boss").lair.sleep_seconds;
    for _ in 0..((secs + 1.0) / DT) as usize {
        isl.stages[3].players[0].x = at - 2.0 * side;
        step(&mut isl, &data);
    }
    assert!(!isl.stages[3].enemies.iter().any(|e| e.side), "er schläft");
    assert!(!isl.endboss.iter().any(|f| f.home == 3), "der Kampf ist vorbei");
}

#[test]
fn bau_versperrt_weder_treppe_noch_hafen() {
    let worlds = world_ids(&data_dir());
    let (src, data, rules) = game();
    let mut bad = Vec::new();
    for id in &worlds {
        let world = load_world(&src, id, &data, &rules).expect("Welt");
        for def in &world.islands {
            for seed in SEEDS {
                let mut only = world.clone();
                only.islands = vec![def.clone()];
                let opts = def.create_options(&data.biomes);
                let isl = create_island_in(&data, &only, seed, &def.depths, 1.0, opts).expect("Insel");
                for w in &isl.stages {
                    let at = format!("{id}/{}/{seed}/Tiefe {}", def.id, w.biome.depth);
                    let lairs: Vec<f64> = w
                        .level
                        .entities
                        .iter()
                        .filter(|e| e.kind == "lair")
                        .map(|e| e.x)
                        .collect();
                    let (Some(b), [x]) = (w.lair_boss.as_ref(), lairs.as_slice()) else {
                        bad.push(format!("{at}: {} Baue", lairs.len()));
                        continue;
                    };
                    let things = w
                        .level
                        .entities
                        .iter()
                        .map(|e| (e.kind.as_str(), e.x))
                        .chain(w.sites.iter().map(|s| (s.kind.as_str(), s.x)))
                        .filter(|(k, _)| *k != "lair");
                    let spot = tree_at_lair(w, *x).or_else(|| wall_near(w, *x, b.lair.sleep_units));
                    bad.extend(spot.map(|e| format!("{at}: {e}")));
                    for (kind, t) in things {
                        let d = (t - x).abs();
                        // Der Bau fällt auf kein Portal, keinen Ausgang, keine Truhe und keine Ader
                        let fixed = matches!(kind, "portal" | "exit" | "chest") || kind.ends_with("Vein");
                        if fixed && d < MIN_GAP_UNITS {
                            bad.push(format!("{at}: {kind} {d} Units am Bau"));
                        }
                        // Weg vom Hub dorthin: nie durch den Auslöse-Bereich des Baus
                        let way = kind.starts_with("stairs") || kind == "harbor" || kind == "ship";
                        let beyond = (t - w.hub_x) * (x - w.hub_x) > 0.0
                            && (t - w.hub_x).abs() >= (x - w.hub_x).abs() - b.lair.trigger_units;
                        if way && beyond {
                            bad.push(format!("{at}: {kind} bei {t} hinter dem Bau {x}"));
                        }
                        if kind == "recruitCamp" && d < k3c_level::level::LAIR_CAMP_GAP_UNITS as f64 {
                            bad.push(format!("{at}: Lager {d} Units am Bau"));
                        }
                    }
                }
            }
        }
    }
    bad.truncate(30);
    assert!(bad.is_empty(), "{bad:#?}");
}
