//! HB1.4 (B-1187): Lager zwischen 2 bis 3 Bäumen, Zerstörung bei Rodung.
//! B-1392: Lager nur an der Oberfläche und nur außerhalb der Mauern.

use super::camp_guard::{
    GUARD_MAX, GUARD_RADIUS, plant_camp_trees, restore_fallen, save_guards, step_native_rules,
};
use crate::state::save::HubSave;
use crate::island::testutil::*;
use crate::island::{add_island_player, create_island_in};
use crate::state::{Camp, ResourceNode, World};
use crate::world::testutil::quiet_world;
use crate::world::vals;

const CAMP_X: f64 = 40.0;

fn tree(w: &mut World, x: f64) -> i64 {
    let id = w.new_id();
    w.nodes.push(ResourceNode {
        id,
        kind: "tree".into(),
        x,
        ..ResourceNode::default()
    });
    id
}

fn forest_world() -> World {
    let mut w = quiet_world();
    w.biome.primary_resource = "wood".into();
    w.nodes.clear();
    w.camps.push(Camp {
        x: CAMP_X,
        respawn_in: 25.0,
        ..Camp::default()
    });
    w
}

fn trees_near(w: &World) -> usize {
    w.nodes
        .iter()
        .filter(|n| n.kind == "tree" && (n.x - CAMP_X).abs() <= GUARD_RADIUS)
        .count()
}

#[test]
fn lager_ohne_baeume_bekommt_zwei_bis_drei() {
    let mut w = forest_world();
    let v = vals(&w);
    plant_camp_trees(&mut w, &v);
    let n = trees_near(&w);
    assert!((2..=GUARD_MAX).contains(&n), "{n} Bäume am Lager");
    // B-1498: im Lager selbst steht keiner
    assert!(w.nodes.iter().all(|t| (t.x - CAMP_X).abs() >= 6.0));
}

#[test]
fn lager_faellt_mit_den_letzten_baeumen_und_hinterlaesst_nichts() {
    let mut w = forest_world();
    let sites = w.sites.len();
    let ids: Vec<i64> = (0..5).map(|i| tree(&mut w, CAMP_X + f64::from(i) - 2.0)).collect();
    let v = vals(&w);
    step_native_rules(&mut w, &v);
    assert_eq!(w.camps[0].guards.len(), GUARD_MAX, "nur die nächsten drei bewachen");
    let mine = w.camps[0].guards.clone();
    w.nodes.retain(|n| !mine.contains(&n.id) || n.id == mine[0]);
    let v = vals(&w);
    step_native_rules(&mut w, &v);
    assert_eq!(w.camps.len(), 1, "ein Wächter steht noch");
    w.nodes.retain(|n| n.id != mine[0]);
    assert!(
        w.nodes.iter().any(|n| ids.contains(&n.id)),
        "fremde Bäume stehen weiter"
    );
    let v = vals(&w);
    step_native_rules(&mut w, &v);
    assert!(w.camps.is_empty(), "Lager zerstört");
    assert_eq!(w.sites.len(), sites, "kein Bauplatz an seiner Stelle (B-1448)");
}

#[test]
fn unter_tage_bleibt_das_lager() {
    let mut w = forest_world();
    w.biome.primary_resource = "stone".into();
    let v = vals(&w);
    step_native_rules(&mut w, &v);
    assert_eq!(w.camps.len(), 1);
}

/// Baut die nächste freie Mauer jenseits von `x` auf dessen Seite; liefert ihre Lage.
fn wall_beyond(w: &mut World, x: f64) -> f64 {
    let (hub, side) = (w.hub_x, (x - w.hub_x).signum());
    let out = |s: &crate::state::Site| (s.x - hub) * side;
    let at = |s: &crate::state::Site| s.kind == "wall" && out(s) > (x - hub) * side;
    let far = w.sites.iter().filter(|s| at(s)).map(out).fold(f64::INFINITY, f64::min);
    let s = w
        .sites
        .iter_mut()
        .find(|s| at(s) && out(s) == far)
        .expect("Mauer dahinter");
    (s.state, s.hp, s.max_hp) = ("built".into(), 100.0, 100.0);
    s.x
}

/// B-1392, AC-03: Mit zwei Königen in zwei Ebenen: Wird eine Mauer jenseits des Lagers fertig, ist es weg und
/// hinterlässt nichts (B-1448). Das bleibt so nach dem Laden, auch wenn die Mauer inzwischen fiel.
#[test]
fn lager_innerhalb_der_mauer_faellt_fuer_immer() {
    let data = test_data();
    let mut isl = must_island(&data, "lager-innen", &[0, 1]);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 1);
    run_island(&mut isl, &data, &[], 1.0);
    let w = &mut isl.stages[0];
    let hub = w.hub_x;
    let out = |x: f64| (x - hub).abs();
    let camp = w
        .camps
        .iter()
        .map(|c| c.x)
        .min_by(|a, b| out(*a).total_cmp(&out(*b)))
        .expect("Lager");
    for s in w
        .sites
        .iter_mut()
        .filter(|s| s.kind == "wall" && (s.x - hub) * (camp - hub) < 0.0)
    {
        s.state = "built".into(); // die andere Seite schützt das Lager nicht
        (s.hp, s.max_hp) = (100.0, 100.0);
    }
    run_island(&mut isl, &data, &[], 1.0);
    assert!(
        isl.stages[0].camps.iter().any(|c| c.x == camp),
        "auf seiner Seite fehlt die Mauer"
    );
    let sites = isl.stages[0].sites.len();
    let wall = wall_beyond(&mut isl.stages[0], camp);
    let ev = run_island(&mut isl, &data, &[], 1.0);
    assert_eq!(count(&ev[0], "campDestroyed"), 1);
    let w = &mut isl.stages[0];
    assert!(w.camps.iter().all(|c| c.x != camp) && w.sites.len() == sites);
    w.sites
        .iter_mut()
        .filter(|s| s.x == wall)
        .for_each(|s| s.state = "unpaid".into());
    let mut back = load_island(&data, &save_json(&isl, "2026-12-25T00:00:00Z"));
    run_island(&mut back, &data, &[], 1.0);
    let w = &back.stages[0];
    assert!(w.camps.iter().all(|c| c.x != camp), "das Lager kommt nicht wieder");
}

/// B-1392, AC-01: In keiner Welt hat eine tiefere Ebene ein Lager oder wartende Landstreicher, auch nicht nach drei Morgen;
/// oben gibt es beides. Ohne native Regeln steht unten weiter eines (Go).
#[test]
fn tiefe_ebenen_haben_weder_lager_noch_nachwuchs() {
    let data = test_data();
    let wild = |w: &World| w.troops.iter().filter(|t| t.is_wild()).count();
    for seed in ["a", "b", "c"] {
        let mut isl = must_island(&data, seed, &[0, 1, 2, 3, 4]);
        add_island_player(&mut isl, 0);
        add_island_player(&mut isl, 3);
        for day in 0..4 {
            for w in &isl.stages[1..] {
                let at = format!("Seed {seed}, Tiefe {}, Tag {day}", w.biome.depth);
                assert!(
                    w.level.entities.iter().any(|e| e.kind == "recruitCamp"),
                    "{at}: das Level bleibt gleich"
                );
                assert_eq!((w.camps.len(), wild(w)), (0, 0), "{at}");
            }
            assert!(!isl.stages[0].camps.is_empty() && wild(&isl.stages[0]) > 0);
            isl.stages.iter_mut().for_each(|w| w.enemies.clear());
            run_island(&mut isl, &data, &[], 20.0);
        }
    }
    let mut old = standard_world_legacy(&data);
    let mut v = (*crate::state::links::values_of(&old).expect("Werte")).clone();
    v.native_rules = false;
    old.values = Some(std::sync::Arc::new(v));
    let isl = create_island_in(&data, &old, "a", &[0, 1], 1.0, Default::default()).expect("Insel");
    assert!(!isl.stages[1].camps.is_empty() && wild(&isl.stages[1]) > 0);
}

#[test]
fn ohne_schalter_bleibt_alles_wie_bei_go() {
    let mut w = forest_world();
    let mut v = (*vals(&w)).clone();
    v.native_rules = false;
    plant_camp_trees(&mut w, &v);
    step_native_rules(&mut w, &v);
    assert!(w.nodes.is_empty() && w.camps.len() == 1);
}

/// B-1501: Gefällte Wächter bleiben nach dem Laden gefällt.
#[test]
fn gefaellte_waechter_bleiben_nach_dem_laden_gefaellt() {
    let mut w = forest_world();
    let near = tree(&mut w, CAMP_X - 7.0);
    let _ = tree(&mut w, CAMP_X + 7.0);
    let _ = tree(&mut w, CAMP_X + 8.0);
    let _ = tree(&mut w, CAMP_X + 8.5);
    let v = vals(&w);
    step_native_rules(&mut w, &v);
    assert!(save_guards(&w).is_empty(), "unversehrt: nichts zu merken");
    w.nodes.retain(|n| n.id != near);
    let saved = save_guards(&w);
    assert_eq!(saved.len(), 1);
    let mut fresh = forest_world();
    fresh.nodes = w.nodes.clone();
    let h = HubSave {
        camp_guards: saved,
        ..HubSave::default()
    };
    restore_fallen(&mut fresh, &h);
    step_native_rules(&mut fresh, &v);
    assert_eq!(fresh.camps[0].guards.len(), GUARD_MAX - 1);
}
