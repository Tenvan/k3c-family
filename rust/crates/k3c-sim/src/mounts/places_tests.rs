//! B-1423 AC-02, AC-03 und AC-06: Jedes Tier steht an seinem Ort, nie beim Endboss, und bleibt beim Wechsel der Ebene.

use std::path::PathBuf;

use super::gate::EDGE_MARGIN_UNITS;
use super::testutil::{count, tick};
use crate::boss::endboss::lair_x;
use crate::cargo::Bay;
use crate::island::create::{IslandBuild, create_island_at};
use crate::island::testutil::test_rules;
use crate::island::worlds::load_world;
use crate::island::{Island, WorldDef, add_island_player};
use crate::world::lava::off_lava;
use crate::world::ship::harbor;
use k3c_data::{Data, Source, load_game};

/// Welt und ihre Tiere an der Oberfläche, je Insel im Wechsel.
const SURFACE: [(&str, [&str; 2]); 4] = [
    ("standard", ["stag", "whiteHorse"]),
    ("britannien", ["unicorn", "pegasus"]),
    ("nil", ["camel", "elephant"]),
    ("sengoku", ["sengokuHorse", "whiteWolf"]),
];
/// Tiere je Tiefe unter der Oberfläche.
const BELOW: [Option<&str>; 4] = [Some("wolf"), None, Some("hellhound"), Some("nightmare")];

fn game() -> (Source, Data) {
    let src = Source::Dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data"));
    let data = load_game(&src).expect("Daten");
    (src, data)
}

/// Insel `n` der Welt mit allen Tiefen, wie beim Laden und beim Inselwechsel gebaut.
fn island(data: &Data, world: &WorldDef, n: usize, seed: &str) -> Island {
    let first = &world.islands[n];
    let build = IslandBuild {
        data,
        world,
        first,
        hub: None,
    };
    let opts = first.create_options(&data.biomes);
    create_island_at(&build, seed, &first.depths, 1.0, 0.0, &opts).expect("Insel")
}

/// Kein Gatter der Hafen-Stufe berührt einen Ladeplatz: Ein Druck kaufte sonst das Tier und belüde das Schiff.
fn clear_of_bays(isl: &Island) {
    let Some(cfg) = isl.cargo.cfg.as_ref() else { return };
    let Some((wi, si)) = harbor(isl) else {
        let last = isl.world.islands.last().map(|d| &d.id);
        assert_eq!(last, Some(&isl.island_id), "nur die letzte Insel hat keinen Hafen");
        return;
    };
    let w = &isl.stages[wi];
    let Some(g) = &w.mount_gate else { return };
    for bay in Bay::ALL {
        let gap = (g.x - w.sites[si].x - bay.offset(cfg)).abs();
        assert!(gap >= g.range + cfg.bay_range_units - 1e-9, "{}: {bay:?} {gap}", isl.id);
    }
}

#[test]
fn jedes_tier_steht_an_seinem_ort_und_nie_beim_endboss() {
    let (src, data) = game();
    for (id, own) in SURFACE {
        let world = load_world(&src, id, &data, &test_rules(&data)).expect(id);
        for i in 0..3 * world.islands.len() {
            let n = i % world.islands.len();
            let isl = island(&data, &world, n, &format!("tiere-{id}-{i}"));
            clear_of_bays(&isl);
            for w in &isl.stages {
                let depth = w.biome.depth as usize;
                let want = if depth == 0 { Some(own[n % 2]) } else { BELOW[depth - 1] };
                let place = format!("{id}, Insel {}, Tiefe {depth}", n + 1);
                let gate = w.mount_gate.as_ref();
                assert_eq!(gate.map(|g| g.mount.as_str()), want, "{place}");
                let Some(g) = gate else { continue };
                assert_eq!(g.price, if depth == 0 { 40 } else { 80 }, "{place}");
                assert!(g.x >= EDGE_MARGIN_UNITS && g.x <= w.width_units - EDGE_MARGIN_UNITS);
                assert!(off_lava(w, g.x), "{place}: auf Lava");
                let lair = lair_x(w).expect("Bau");
                let side = (lair - w.hub_x).signum();
                assert!(
                    (lair - g.x) * side >= 17.5 - 1e-9,
                    "{place}: Gatter {}, Bau {lair}",
                    g.x
                );
            }
        }
    }
}

/// Zu zweit in jeder Ebene: Spieler 1 kauft, Spieler 2 bleibt beim Pferd und kauft danach selbst.
#[test]
fn jedes_tier_ist_zu_zweit_getrennt_kaufbar() {
    let (src, data) = game();
    for (id, _) in SURFACE {
        let world = load_world(&src, id, &data, &test_rules(&data)).expect(id);
        for n in [0, 1] {
            let isl = island(&data, &world, n, "kauf");
            for si in 0..isl.stages.len() {
                let Some(g) = isl.stages[si].mount_gate.clone() else {
                    continue;
                };
                let mut isl = isl.clone();
                isl.stages.swap(0, si);
                for _ in 0..2 {
                    let pi = add_island_player(&mut isl, 0);
                    let p = &mut isl.stages[0].players[pi];
                    (p.x, p.gold) = (g.x, 100);
                }
                assert_eq!(
                    count(&tick(&mut isl, &data, &[0]), "mountBought"),
                    1,
                    "{id}: {}",
                    g.mount
                );
                let of =
                    |isl: &Island, pi: usize| (isl.stages[0].players[pi].mount.clone(), isl.stages[0].players[pi].gold);
                assert_eq!(of(&isl, 0), (g.mount.clone(), 100 - g.price));
                assert_eq!(of(&isl, 1), (String::new(), 100));
                tick(&mut isl, &data, &[1]);
                assert_eq!(of(&isl, 1), (g.mount.clone(), 100 - g.price));
            }
        }
    }
}

/// Das Gatter weicht jedem Ladeplatz aus, auch wenn der Würfel es genau dorthin stellt.
#[test]
fn gatter_auf_einem_ladeplatz_rueckt_weg() {
    let (src, data) = game();
    let world = load_world(&src, "nil", &data, &test_rules(&data)).expect("nil");
    let isl = island(&data, &world, 0, "steg");
    let (wi, si) = harbor(&isl).expect("Hafen");
    for bay in Bay::ALL {
        let mut isl = isl.clone();
        let x = isl.stages[wi].sites[si].x + bay.offset(isl.cargo.cfg.as_ref().expect("Fracht"));
        isl.stages[wi].mount_gate.as_mut().expect("Gatter").x = x;
        isl.clear_mount_gates(&data);
        assert!(isl.stages[wi].mount_gate.is_some());
        clear_of_bays(&isl);
    }
}
