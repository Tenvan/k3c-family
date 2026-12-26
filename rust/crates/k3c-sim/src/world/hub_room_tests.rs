//! B-1437: In allen vier Welten und jeder Tiefe steht jedes Haus frei, und Spielstände mit den alten Plätzen laden.

use k3c_data::Data;

use super::*;
use crate::island::create::create_island_at;
use crate::island::create::{CreateOptions, IslandBuild};
use crate::island::data::IslandDef;
use crate::island::save::SaveTables;
use crate::island::save_load::from_island_save_in;
use crate::island::save_parse::parse_island_save;
use crate::island::storage_place::{storage_on, with_storages};
use crate::island::testutil::*;
use crate::island::{Island, WorldDef, load_world};
use crate::state::Site;
use crate::state::save::Fresh;
use crate::world::lines::site_cleared;
use crate::world::values_room::resolve_world;
use crate::world::{Options, create_world, vals};

const WORLDS: [&str; 4] = ["standard", "britannien", "sengoku", "nil"];
const AT: &str = "2026-12-26T00:00:00Z";

/// Die Welten liegen nicht im eingebetteten Satz.
fn src() -> Source {
    Source::Dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../data").into())
}

fn world_of(data: &Data, id: &str) -> WorldDef {
    let rules = test_rules(data);
    let lookup = |parent: &str| load_world(&src(), parent, data, &rules);
    resolve_world(&lookup(id).expect(id), &src(), data, &rules, &lookup).expect(id)
}

fn island_of(data: &Data, world: &WorldDef, def: &IslandDef, seed: &str) -> Island {
    let build = IslandBuild {
        data,
        world,
        first: def,
        hub: None,
    };
    let opts: CreateOptions = def.create_options(&data.biomes);
    create_island_at(&build, seed, &def.depths, 1.0, 0.0, &opts).expect(&world.id)
}

/// Ruft `f` für jede Stufe jeder Insel aller vier Welten auf.
fn each_stage(seeds: &[&str], f: &mut dyn FnMut(&str, &mut World)) {
    let data = test_data();
    for id in WORLDS {
        let world = world_of(&data, id);
        for def in &world.islands {
            for seed in seeds {
                let mut isl = island_of(&data, &world, def, seed);
                for w in &mut isl.stages {
                    let label = format!("{id} {} {seed} Tiefe {}", def.id, w.biome.depth);
                    f(&label, w);
                }
            }
        }
    }
}

fn is_house(s: &Site) -> bool {
    !s.ruin && widths().widths.get(&s.kind).is_some_and(|w| *w > 0.0)
}

/// Kein Haus, Turm und keine Mauer überdeckt ein anderes oder die Burg.
fn check_free(label: &str, w: &World) {
    let half = |s: &Site| widths().widths[&s.kind] / 2.0;
    let mut spots: Vec<(f64, f64, &str)> = w
        .sites
        .iter()
        .filter(|s| is_house(s))
        .map(|s| (s.x - w.hub_x, half(s), s.kind.as_str()))
        .collect();
    spots.push((0.0, widths().castle / 2.0, "Burg"));
    spots.sort_by(|a, b| a.0.total_cmp(&b.0));
    for p in spots.windows(2) {
        let gap = (p[1].0 - p[1].1) - (p[0].0 + p[0].1);
        assert!(gap >= -1e-9, "{label}: {:?} und {:?} überdecken sich", p[0], p[1]);
    }
}

/// AC-01: ohne Mauern und mit der ersten Mauer beider Seiten; sie ist sofort zu bauen.
#[test]
fn haeuser_ueberdecken_sich_in_keiner_welt_und_tiefe() {
    let mut stages = 0;
    each_stage(&["eins", "zwei"], &mut |label, w| {
        stages += 1;
        check_free(label, w);
        for side in [-1.0, 1.0] {
            let out = |s: &Site| (s.x - w.hub_x) * side;
            let of = |kind: &'static str| w.sites.iter().filter(move |s| s.kind == kind && !s.ruin);
            let first = of("wall")
                .filter(|s| out(s) > 0.0)
                .min_by(|a, b| out(a).total_cmp(&out(b)));
            let wall = first.expect("Mauer");
            assert!(site_cleared(w, wall.x), "{label}: erste Mauer sofort baubar");
            let houses = w
                .sites
                .iter()
                .filter(|s| is_house(s) && s.kind != "wall" && s.kind != "tower");
            let near = houses.filter(|s| (s.x - w.hub_x).abs() < 70.0 && out(s) > 0.0);
            let last = near.map(out).fold(0.0, f64::max);
            let tower = of("tower").map(out).filter(|d| *d > 0.0).fold(f64::INFINITY, f64::min);
            assert!(last < tower && tower < out(wall), "{label}: {last} {tower}");
            assert!(storage_on(w, side).is_some_and(|i| out(&w.sites[i]) >= last - 1e-9));
        }
        let walls: Vec<usize> = (0..w.sites.len())
            .filter(|&i| w.sites[i].kind == "wall" && w.level.free_ground.contains(&w.sites[i].x))
            .collect();
        assert_eq!(walls.len(), 2, "{label}");
        for i in walls {
            (w.sites[i].state, w.sites[i].hp) = ("built".into(), 100.0);
        }
        crate::island::storage_place::settle(w);
        check_free(label, w);
    });
    assert_eq!(stages, 2 * 5 * 26, "Stufen aller Inseln");
}

/// Die Plätze der Standard-Welt oben und in der Höhle stehen fest (Units zur Burg).
#[test]
fn plaetze_stehen_fest() {
    let data = test_data();
    let at = |id: &str, stage: usize| -> Vec<(String, f64)> {
        let world = world_of(&data, id);
        let isl = island_of(&data, &world, &world.islands[0], "fest");
        let w = &isl.stages[stage];
        let known = |s: &&Site| is_house(s) || s.kind.starts_with("stairs");
        let near = w.sites.iter().filter(known).map(|s| (s, s.x - w.hub_x));
        let ground = |s: &Site| !matches!(s.kind.as_str(), "wall" | "tower") || w.level.free_ground.contains(&s.x);
        let mut v: Vec<_> = near
            .filter(|(s, _)| ground(s))
            .map(|(s, d)| (s.kind.clone(), (d * 100.0).round() / 100.0))
            .collect();
        v.sort_by(|a, b| a.1.total_cmp(&b.1));
        v
    };
    let left = [
        ("wall", -59.05),
        ("tower", -54.6),
        ("storage", -47.85),
        ("tavern", -39.65),
        ("bowyer", -32.0),
        ("healer", -24.2),
        ("workshop", -16.0),
    ];
    let right = [
        ("stairsDown", 8.0),
        ("barracks", 24.0),
        ("smithy", 32.1),
        ("armory", 40.7),
    ];
    let plain = [("storage", 49.55), ("tower", 56.3), ("wall", 60.75)];
    let hermit = [
        ("hermitHall", 49.0),
        ("storage", 57.05),
        ("tower", 63.8),
        ("wall", 68.25),
    ];
    let deep = [
        ("wall", -44.0),
        ("tower", -39.1),
        ("storage", -32.35),
        ("healer", -24.0),
        ("stairsUp", 16.0),
        ("barracks", 24.0),
        ("storage", 32.35),
        ("tower", 39.1),
        ("wall", 44.0),
    ];
    let own = |parts: &[&[(&str, f64)]]| -> Vec<(String, f64)> {
        parts.concat().into_iter().map(|(k, x)| (k.to_string(), x)).collect()
    };
    assert_eq!(at("standard", 0), own(&[&left, &right, &plain]));
    assert_eq!(at("nil", 0), own(&[&left, &right, &hermit]));
    assert_eq!(at("standard", 4), own(&[&deep]));
}

fn load_in(data: &Data, world: &WorldDef, raw: &str) -> Island {
    let standard = standard_world(data);
    let defaults = crate::world::values_room::values_of(world).expect("Werte");
    let t = SaveTables {
        data,
        defaults: &defaults,
        standard_world: &standard,
    };
    let s = parse_island_save(raw, &t).expect("Spielstand lesen");
    from_island_save_in(&t, &s, 1.0, world).expect("Insel laden")
}

/// Der Ort eines Platzes vor B-1437.
fn old_x(w: &World, s: &Site, old: &HubData) -> f64 {
    if let Some(m) = w.level.moved.iter().find(|m| m.kind == s.kind && m.to == s.x) {
        return m.from;
    }
    if s.kind == "hermitHall" {
        return w.hub_x + 48.0;
    }
    let side = sign(s.x - w.hub_x);
    let mut sites = old.sites.iter().chain(&old.island_sites);
    let hs = sites.find(|h| h.kind == s.kind && h.offset_units * side > 0.0);
    match hs {
        Some(h) if !s.ruin && s.kind != "nursery" => w.hub_x + h.offset_units,
        _ => s.x,
    }
}

/// AC-02: Jeder Platz bekommt eigene Werte und den alten Ort, auch halb gebaute, Ausbauten und alle Mauern und Türme; ein
/// Bürger hat dort seinen Arbeitsplatz. Nach dem Laden steht alles am neuen Ort und behält seine Werte.
#[test]
fn alter_spielstand_behaelt_stufe_und_hp() {
    let data = test_data();
    for id in WORLDS {
        let world = world_of(&data, id);
        let def = &world.islands[0];
        let mut isl = island_of(&data, &world, def, "alt");
        let old = with_storages(&vals(&isl.stages[0]).hub, &test_rules(&data));
        let mut want = Vec::new();
        let mut xs = Vec::new();
        for w in &mut isl.stages {
            w.hub_level = 3;
            for i in 0..w.sites.len() {
                let x = old_x(w, &w.sites[i], &old);
                xs.push((w.biome.depth, i, x));
                let s = &mut w.sites[i];
                if !is_house(s) {
                    continue;
                }
                s.hp = 10.0 + i as f64;
                match i % 4 {
                    0 => s.state = "waitingMaterial".into(),
                    1 => (s.state, s.build_progress) = ("waitingWorker".into(), 0.5),
                    2 => (s.state, s.level) = ("built".into(), 2),
                    _ => (s.state, s.upgrade) = ("built".into(), "waitingWorker".into()),
                }
            }
            for s in w.sites.iter().filter(|s| is_house(s)) {
                want.push((w.biome.depth, s.clone()));
            }
        }
        let shop = isl.stages[0]
            .sites
            .iter()
            .position(|s| s.kind == "smithy")
            .expect("Schmiede");
        let (shop_id, new_x) = (isl.stages[0].sites[shop].id, isl.stages[0].sites[shop].x);
        let t = &mut isl.stages[0].troops[0];
        t.serve();
        (t.profession, t.work_site) = ("craftsman".into(), shop_id);
        for (d, i, x) in &xs {
            isl.stages[*d as usize].sites[*i].x = *x;
        }
        let loaded = load_in(&data, &world, &save_json(&isl, AT));
        for (d, s) in &want {
            let w = &loaded.stages[*d as usize];
            let got = w
                .sites
                .iter()
                .find(|n| n.kind == s.kind && (n.x - s.x).abs() < 1e-9 || same_storage(w, n, s));
            let got = got.unwrap_or_else(|| panic!("{id} Tiefe {d}: {} bei {} fehlt", s.kind, s.x - w.hub_x));
            let values = |s: &Site| (s.state.clone(), s.level.max(1), s.hp, s.upgrade.clone());
            assert_eq!(values(got), values(s), "{id} Tiefe {d}: {}", s.kind);
        }
        let w = &loaded.stages[0];
        let home = w.troops.iter().find_map(|t| w.site(t.work_site)).expect("Arbeitsplatz");
        assert_eq!((home.kind.as_str(), home.x), ("smithy", new_x));
    }
}

/// Das Lager steht nach dem Laden dort, wo die gebauten Mauern es hinstellen.
fn same_storage(w: &World, n: &Site, s: &Site) -> bool {
    n.kind == "storage" && s.kind == "storage" && !n.ruin && (n.x > w.hub_x) == (s.x > w.hub_x)
}

/// Kein Baum, Fels oder Fund kommt gegenüber alten Spielständen dazu: Gefälltes bleibt gefällt.
#[test]
fn nichts_waechst_in_alten_spielstaenden_nach() {
    let data = test_data();
    for id in WORLDS {
        let world = world_of(&data, id);
        let isl = island_of(&data, &world, &world.islands[0], "wald");
        for w in &isl.stages {
            let v = vals(w);
            let opts = |spread: bool| Options {
                nature: w.level.nature.clone(),
                planned: w.planned.clone(),
                chunk_count: w.chunk_count,
                lair: Some(w.level.entities.iter().any(|e| e.kind == "lair")),
                hub: if spread {
                    w.hub_data.clone()
                } else {
                    Some(std::sync::Arc::new(with_storages(&v.hub, &test_rules(&data))))
                },
                spread,
                vals: Some(std::sync::Arc::clone(&v)),
                ..Options::default()
            };
            let list = |spread: bool| {
                let mut n = create_world(&w.biome, "wald", &opts(spread)).expect("Stufe");
                crate::island::create::finish_stage(&mut n, &v);
                Fresh::of(&n)
            };
            let (old, new) = (list(false), list(true));
            assert!(
                new.nodes.iter().all(|k| old.nodes.contains(k)),
                "{id} {}",
                w.biome.depth
            );
            assert_eq!(new.pickups, old.pickups);
        }
    }
}
