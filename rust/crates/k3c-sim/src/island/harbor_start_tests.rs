//! HB1.5 (B-1188), B-1584: Hafen fest je Insel mit Abstand zum Lager, Start am Steg, Hafen bewachsen.

use k3c_level::level::HARBOR_KIND;

use super::endboss::lair_place_tests::{data_dir, game, world_ids};
use super::harbor_start::harbor_x;
use super::testutil::*;
use super::{CreateOptions, add_island_player, create_island, create_island_in, load_world};

fn island(seed: &str) -> super::Island {
    let data = test_data();
    create_island(
        &data,
        &standard_world(&data),
        seed,
        &[0],
        ISLAND_SPEED,
        CreateOptions::default(),
    )
    .expect("Insel")
}

/// B-1584 AC-01, AC-02: Auf jeder Insel jeder Welt steht der Hafen bei jedem Seed auf dem Platz aus der Welt-Datei und
/// hält Abstand zu den Lagern der Landstreicher.
#[test]
fn hafen_und_lager_getrennt_auf_jeder_insel() {
    let (src, data, rules) = game();
    let mut harbors = 0;
    for id in world_ids(&data_dir()) {
        let world = load_world(&src, &id, &data, &rules).expect("Welt");
        for (i, def) in world.islands.iter().enumerate() {
            let opts = def.create_options(&data.biomes);
            let plan = def.planned_at(0);
            let Some(slot) = plan.iter().find(|c| c.kind == HARBOR_KIND).map(|c| c.slot) else {
                assert_eq!(i + 1, world.islands.len(), "{id} {}: kein Hafen", def.id);
                continue;
            };
            harbors += 1;
            for seed in ["a", "b", "c"] {
                let mut one = world.clone();
                one.islands = vec![def.clone()];
                let isl = create_island_in(&data, &one, seed, &[0], ISLAND_SPEED, opts.clone()).expect("Insel");
                let w = &isl.stages[0];
                let cw = w.biome.chunk_width_units;
                let hx = harbor_x(w).expect("Hafen");
                let want = w.hub_x + slot.signum() as f64 * (50.0 + (slot.abs() as f64 - 0.5) * cw);
                assert_eq!(hx, want, "{id} {} Seed {seed}", def.id);
                assert_eq!(w.camps.len(), 2, "{id} {}", def.id);
                for c in &w.camps {
                    let gap = (c.x - hx).abs() - cw / 2.0;
                    assert!(gap >= 30.0, "{id} {}: Lager {gap} Units am Hafen-Chunk", def.id);
                }
            }
        }
    }
    assert!(harbors > 15, "nur {harbors} Häfen geprüft");
}

#[test]
fn neue_spiele_starten_am_hafen() {
    let mut isl = island("start");
    let pi = add_island_player(&mut isl, 0);
    let w = &isl.stages[0];
    let hx = super::harbor_start::harbor_x(w).expect("Hafen");
    assert!(
        (w.players[pi].x - hx).abs() <= 3.5,
        "Start {} Hafen {}",
        w.players[pi].x,
        hx
    );
}

#[test]
fn hafen_ist_bewachsen_bis_auf_den_startstreifen() {
    let isl = island("baeume");
    let w = &isl.stages[0];
    let hx = super::harbor_start::harbor_x(w).expect("Hafen");
    let near = |r: f64| {
        w.nodes
            .iter()
            .filter(|n| n.kind == "tree" && (n.x - hx).abs() <= r)
            .count()
    };
    assert!(
        near(w.biome.chunk_width_units / 2.0) as f64 >= w.biome.chunk_width_units * 0.3,
        "dicht bewachsen"
    );
    assert_eq!(near(super::harbor_start::START_GAP - 0.1), 0, "Startstreifen frei");
}
