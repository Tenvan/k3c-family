//! Jeder Typ aus den Daten hat ein Bild, und jedes Bild, das die Auswahl-Regeln nennen, ist gemalt.

use std::collections::BTreeSet;

use k3c_data::Source;
use serde_json::Value;

use super::buildings::{HUB_SCAFFOLD, Look, back_wall_look, hub_look_of, scaffold_look, site_look, stairs_gate};
use super::coin_heap::HEAPS;
use super::nature::*;
use super::plan_combat::{BANNER_LOOK, CROWN_LOOK, RACK_LOOK, SHIELD_LOOK, TRIGGER_LOOK};
use super::plan_cost::{item_icon, resource_icon};
use super::plan_hermit::{HUT_ASSET, building_asset, figure_asset};
use super::plan_objects::{double_chest_look, double_chest_open_look};
use super::plan_sites::SITE_SIZE;
use super::plan_sites_cargo::{bay_asset, deck_crew, load_asset};
use super::plan_sites_gate::mount_look;

const NODES: [&str; 8] = [
    "tree",
    "rock",
    "copperOre",
    "bush",
    "stoneVein",
    "copperVein",
    "ironVein",
    "crystalVein",
];

/// AC-03: Jeder Natur- und Objekt-Typ aus data/ hat ein Bild (Knoten-Arten aus data/economy.json und den Biomen,
/// Ereignis-Chunks als Entität oder Pickup).
#[test]
fn jeder_typ_aus_den_daten_hat_ein_bild() {
    let src = Source::from_env();
    let read = |name: &str| -> Value { serde_json::from_str(&src.read(name).expect(name)).expect(name) };
    let eco = read("economy.json");
    let keys = |v: &Value, k: &str| -> Vec<String> {
        let map = v.get(k).and_then(Value::as_object);
        map.map(|m| m.keys().cloned().collect()).unwrap_or_default()
    };
    let eco_kinds = [keys(&eco, "gatherables"), keys(&eco, "veins")].concat();
    for id in k3c_data::data::biome_ids(&src).expect("biome_ids") {
        let b = read(&format!("biomes/{id}.json"));
        let mut kinds = eco_kinds.clone();
        if let Some(chunks) = b.get("resourcesPerChunk").and_then(Value::as_object) {
            for res in chunks.values().filter_map(Value::as_object) {
                kinds.extend(res.keys().cloned());
            }
        }
        for k in &kinds {
            assert!(node_look(k, 3.0, &id).ok(), "{id}: Knoten {k}");
        }
        for k in keys(&b, "eventChunks") {
            assert!(
                entity_look(&k, &id).is_some() || pickup_look(&k).0.ok(),
                "{id}: Ereignis {k}"
            );
        }
    }
}

/// Bauten: Plätze in jeder Stufe, Gerüste, Mauern, Treppentore und die Burg.
fn buildings(out: &mut Vec<Look>) {
    for (kind, _) in SITE_SIZE {
        out.push(scaffold_look(kind));
        out.extend((1..=5).map(|s| site_look(kind, "built", s)));
    }
    for biome in ["forest", "cave", "mine", "ironhold", "crystal"] {
        out.extend(["stairsUp", "stairsDown"].iter().filter_map(|k| stairs_gate(k, biome)));
    }
    for lv in 1..=5 {
        out.push(back_wall_look(lv));
        for step in 1..=3 {
            let h = hub_look_of(lv, step, "");
            out.extend([h.main, h.overlay]);
        }
    }
    out.push(HUB_SCAFFOLD);
}

/// Natur, feste Dinge und Funde der Ebene `biome`.
fn nature(out: &mut Vec<Look>, biome: &str) {
    for kind in NODES {
        out.push(mine_sign_look(kind));
        out.extend((0..60).map(|x| node_look(kind, f64::from(x), biome)));
    }
    for k in ["portal", "exit", "harbor", "recruitCamp", "bush"] {
        out.push(entity_look(k, biome).expect(k).0);
    }
}

/// Fracht, Reittiere, Einsiedler, Händler, Zahlstellen, Preise und Schilder.
fn objects(out: &mut Vec<Look>) {
    out.extend(
        ["coins", "troops", "crates"]
            .iter()
            .filter_map(|k| bay_asset(k))
            .map(object),
    );
    out.extend(["coins", "crate"].iter().filter_map(|k| load_asset(k)).map(object));
    let crew = ["archer", "warrior", "eliteArcher", "eliteWarrior"];
    out.extend(crew.map(|id| deck_crew("troop", id).expect(id)));
    out.push(object("gatter"));
    out.extend(["camel", "sengokuHorse"].map(|m| mount_look(m).expect(m)));
    out.push(Look::new(HUT_ASSET, "stand"));
    out.extend(["dojo", "shrine"].map(|b| Look::new(building_asset(b).expect(b), "stand")));
    out.extend(["swordsmith", "priestess"].map(|f| Look::new(figure_asset(f).expect(f), IDLE)));
    out.extend(["objekte/haendlerstand-kauf", "objekte/haendlerstand-verkauf"].map(|a| Look::new(a, IDLE)));
    out.push(Look::new("truppen/haendler", IDLE));
    out.extend([BANNER_LOOK, CROWN_LOOK, RACK_LOOK, SHIELD_LOOK, TRIGGER_LOOK, COIN_LOOK]);
    out.extend([seedling_look(), painted_tree_look(false), painted_tree_look(true)]);
    out.extend([pickup_look("chest").0, pickup_look("skillPoint").0, chest_open_look()]);
    out.extend([None, Some(0), Some(1)].map(double_chest_look));
    out.push(double_chest_open_look());
    out.extend(HEAPS.map(|h| h.1));
    out.extend(["wood", "stone", "copper", "iron", "crystal"].map(|r| Look::new(resource_icon(r), IDLE)));
    out.extend(["workshop", "bowyer", "smithy", "armory"].map(|k| Look::new(item_icon(k), IDLE)));
    out.extend([IDLE, "voll"].map(|a| Look::new("icons/muenze-platz", a)));
    out.push(object("schutt"));
    for vein in ["ader-stein", "ader-kupfer", "ader-eisen", "ader-kristall"] {
        out.push(Look::new(object(vein).asset, super::veins::MARKED));
    }
    for i in 1..=3 {
        out.extend(["riss", "riss-holz"].map(|r| object(&format!("{r}-{i}"))));
    }
}

/// Schilder an Gebäuden und Gattern samt Zeichen der Bauart und Ziffern, je Welt und Tiefe.
fn signs(out: &mut Vec<Look>) {
    for world in ["standard", "nil", "sengoku", "britannien"] {
        for biome in ["forest", "cave", "mine", "ironhold", "crystal"] {
            let a = super::signs::sign_asset(world, biome);
            out.extend(["idle", "offen"].map(|n| Look::new(a, n)));
            for kind in ["tower", "workshop", "stairsDown"] {
                out.extend([false, true].map(|p| Look::new(a, super::buildings::trade_mark(kind, p))));
            }
            let g = super::signs_gate::gate_sign_asset(world, biome);
            out.extend(["idle", "offen", "hufeisen"].map(|n| Look::new(g, n)));
            let digits = super::signs_gate::price_marks(1_234_567_890);
            out.extend(digits.into_iter().map(|(n, _)| Look::new(g, n)));
        }
    }
}

#[test]
fn jedes_gewaehlte_bild_ist_gemalt() {
    let mut out = Vec::new();
    signs(&mut out);
    buildings(&mut out);
    for biome in ["forest", "cave", "mine", "ironhold", "crystal"] {
        nature(&mut out, biome);
    }
    objects(&mut out);
    out.extend(["bau", "felsen-b", "felsen-c"].map(object));
    out.retain(Look::ok);
    let ids: BTreeSet<&str> = out.iter().map(|l| l.asset).collect();
    let Some(art) = crate::art::dry::sheets(&ids.into_iter().collect::<Vec<_>>()) else {
        return;
    };
    let missing: BTreeSet<String> = out
        .iter()
        .filter(|l| art.clip(l.asset, l.anim).is_none())
        .map(|l| format!("{} {}", l.asset, l.anim))
        .collect();
    assert!(missing.is_empty(), "nicht gemalt: {missing:?}");
}
