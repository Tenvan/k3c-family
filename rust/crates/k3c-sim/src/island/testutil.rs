//! Hilfen der Tests der Gruppe `island`. Die Hilfen aus den Go-Testdateien dieser Session (`mustIsland`, `newIsland`,
//! `runIsland`, `count`, `islandJSON`, `neutralNature`, `defeatIsland`, `builtSites` …) stehen hier.
#![allow(clippy::panic)] // Testhilfen: Fehlschlag ist der Befund

use std::collections::BTreeMap;

use k3c_data::biome::Biome;
use k3c_data::hub::Stock;
use k3c_data::{Data, Source, load_all};
use k3c_level::nature::neutral_nature as level_neutral_nature;
use k3c_level::rules::Rules;
use k3c_level::types::NatureValues;

use super::{
    CreateOptions, Island, SaveTables, WorldDef, create_island, from_island_save, parse_island_save, step_island,
};
use crate::state::links::values_of;
use crate::state::{Event, IslandRef, PlayerCommand, World};

/// Go: `islandSpeed`: schneller Zyklus, Tag, Dämmerung und Nacht in Sekunden statt Minuten.
pub const ISLAND_SPEED: f64 = 60.0;

/// Go: `dt` der Tests.
pub const DT: f64 = 1.0 / 30.0;

/// Die eingebetteten Spiel-Daten (Go: die Paket-Variablen).
pub fn test_data() -> Data {
    let mut d = load_all(&Source::Embedded).expect("eingebettete Daten");
    one_island_standard(&mut d);
    d
}

/// Die Standard-Welt hat seit der Fünf-Inseln-Änderung (data/worlds/standard.json) mehrere Inseln mit eigener Größe. Die
/// Tests der Insel- und Sieglogik gehen von der früheren Welt aus: genau eine Insel, Größe nach Biom; der Hafen steht wie in den Welten auf Platz -1 (B-1584).
pub fn one_island_standard(d: &mut Data) {
    let one: serde_json::Value = serde_json::from_str(
        r#"{"id":"island1","name":"Insel 1","startGold":100,"startWood":90,"depths":[0,1,2,3,4],"depthScaling":{"hp":1.5,"damage":1.3,"speed":1.1},"plannedChunks":{"0":[{"slot":-1,"kind":"harbor"}]}}"#,
    )
    .expect("Insel");
    d.standard_world.islands = Some(vec![one]);
    // Die Geschichte der Welt (Wörterbuch, Etappen) gehört zur Fünf-Inseln-Welt: mit einer Insel lehnte `check_story` sie ab. Die Tests der Insel- und Sieglogik brauchen sie nicht.
    d.standard_world.story = serde_json::Value::Null;
    no_fixed_camps(d);
}

/// Die Tests stammen aus der Zeit der gewürfelten Lager; die festen Plätze (B-1525) prüft `lager_stehen_fest_je_seite`.
pub fn no_fixed_camps(d: &mut Data) {
    if let Some(o) = d.standard_world.overrides.as_mut() {
        o.remove("hub");
    }
}

/// Die Standard-Welt im Stand vor WL2 (B-1215, PR #821): feste Test-Welt `testdata/rust/worlds/standard-vor-wl2.json` (eine Insel
/// mit Geschichte). Takt- und Geschichten-Test brauchen sie, weil die Go-Fixture `insel-1000.json` aus ihr stammt; die Welten in
/// `data/worlds/` ändern sich mit dem Spiel, das Orakel nicht.
pub fn data_vor_wl2() -> Data {
    let mut d = load_all(&Source::Embedded).expect("eingebettete Daten");
    let path = k3c_det::golden::testdata().join("rust/worlds/standard-vor-wl2.json");
    let raw = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    d.standard_world = k3c_data::world::parse(&raw, "standard").expect("Welt vor WL2");
    // B-1389: Die eingefrorene Welt trägt noch die Texte der Flaschenpost, der Leser der Geschichte kennt sie nicht mehr.
    if let Some(story) = d.standard_world.story.as_object_mut() {
        story.remove("bottles");
    }
    // Auch der Wald-Anteil gehört zum Stand der Fixture (RU10, 2026-11-18): `data/biomes/forest.json` hat seither mehr Wald-Chunks und
    // mehr Bäume je Wald-Chunk (chunkWeights forest 5/clearing 3, tree 22–30); die Fixture bleibt Orakel, nur der Wald wird zurückgesetzt.
    let forest = d.biomes.iter_mut().find(|b| b.id == "forest").expect("Biom forest");
    for e in &mut forest.chunk_weights.0 {
        match e.key.as_str() {
            "forest" => e.value = 5.0,
            "clearing" => e.value = 3.0,
            _ => {}
        }
    }
    for e in &mut forest.resources_per_chunk.0 {
        if e.key == "forest" {
            for t in &mut e.value.0 {
                if t.key == "tree" {
                    t.value = [22, 30];
                }
            }
        }
    }
    d
}

/// Die feste Welt vor WL2 ohne die nativen Regeln des Rust-Spiels (`native_rules = false`, wie `legacy` in `k3c-balance`):
/// Wald (WD1), Hafenstart, Besorgung und Rüstung gibt es in Go nicht; nur so ist die Fixture aus Go ein gültiges Orakel.
pub fn standard_world_legacy(data: &Data) -> WorldDef {
    let mut world = standard_world(data);
    let mut v = (*values_of(&world).expect("Werte")).clone();
    v.native_rules = false;
    // B-1388: Startgold und Beutel stehen seither auf 100, die Fixture rechnet mit 14 und 30.
    (v.economy.purse.start_gold, v.economy.purse.max_gold) = (14, 30);
    world.values = Some(std::sync::Arc::new(v));
    world
}

/// Die Standard-Welt ohne native Regeln, sonst mit heutigen Werten: Hier kauft, repariert und verliert man Häuser wie in Go.
/// Eingefrorene Spielstände laden nur so (B-1448).
pub fn go_world(data: &Data) -> WorldDef {
    without_native(standard_world(data))
}

/// Dieselbe Welt ohne native Regeln.
pub fn without_native(mut world: WorldDef) -> WorldDef {
    let mut v = (*values_of(&world).expect("Werte")).clone();
    v.native_rules = false;
    world.values = Some(std::sync::Arc::new(v));
    world
}

/// Nimmt einer einzelnen Stufe die nativen Regeln.
pub fn go_rules(w: &mut World) {
    let mut v = (*crate::world::vals(w)).clone();
    v.native_rules = false;
    w.vals = Some(std::sync::Arc::new(v));
}

/// Go: `neutralNature`, die neutralen Natur-Werte je Tiefe (`level.NeutralNature`).
pub fn neutral_nature(biomes: &[Biome], depths: &[i64]) -> BTreeMap<i64, NatureValues> {
    let mut out = BTreeMap::new();
    for &d in depths {
        if let Some(b) = super::data::biome_for_depth(biomes, d) {
            out.insert(d, level_neutral_nature(b));
        }
    }
    out
}

/// Die Regeln des Level-Generators aus den eingebetteten Daten (Go: die Paket-Variablen, `Rules::from_data`).
pub fn test_rules(data: &Data) -> Rules {
    let hub = Source::Embedded.read("hub.json").expect("hub.json");
    Rules::from_data(data, &hub).expect("Regeln")
}

/// Go: `standardWorld` (island_worlds.go): die Standard-Welt als `WorldDef`.
pub fn standard_world(data: &Data) -> WorldDef {
    super::worlds::standard_world(data, &test_rules(data)).expect("Standard-Welt")
}

/// Go: `parseTestWorld` (island_worlds_test.go): liest eine Test-Welt mit einer Insel „a“; `fields` wie bei `test_island`.
pub fn parse_test_world(fields: &str) -> Result<WorldDef, String> {
    use super::switch_testutil::{test_island, test_world};
    parse_world_in(&test_world(&test_island("a", fields)), "test")
}

/// Go: `ParseWorld` (island_worlds.go) mit den eingebetteten Daten.
pub fn parse_world_in(raw: &str, id: &str) -> Result<WorldDef, String> {
    let data = test_data();
    super::worlds::parse_world(raw, id, &data, &test_rules(&data))
}

/// Go: `newIsland`: `create_island` mit Startvorrat, wie ein neues Spiel, mit neutraler Natur (B-891): Die Tests prüfen
/// Mechanik, nicht die gewürfelte Dichte des Seeds.
pub fn new_island(data: &Data, seed: &str, depths: &[i64]) -> Island {
    let opts = CreateOptions {
        nature: Some(neutral_nature(&data.biomes, depths)),
        ..CreateOptions::default()
    };
    match create_island(data, &standard_world(data), seed, depths, ISLAND_SPEED, opts) {
        Ok(isl) => isl,
        Err(e) => panic!("{e}"),
    }
}

/// Go: `mustIsland`: wie `new_island`, mit leerem Vorrat; den Startvorrat prüft `start_tests.rs`.
pub fn must_island(data: &Data, seed: &str, depths: &[i64]) -> Island {
    let mut isl = new_island(data, seed, depths);
    isl.stock = Stock::default();
    isl.sync_stock(); // Go: alle Stufen zeigen auf denselben Vorrat
    isl
}

/// Go: `runIsland` tickt die Insel `seconds` lang und liefert alle Ereignisse je Stufe.
pub fn run_island(isl: &mut Island, data: &Data, cmds: &[PlayerCommand], seconds: f64) -> Vec<Vec<Event>> {
    let mut events: Vec<Vec<Event>> = vec![Vec::new(); isl.stages.len()];
    let mut tm = 0.0;
    while tm < seconds {
        step_island(isl, cmds, &data.difficulty, DT);
        for (i, w) in isl.stages.iter().enumerate() {
            events[i].extend(w.events.iter().cloned());
        }
        tm += DT;
    }
    events
}

/// Go: `count`, die Zahl der Ereignisse einer Art.
pub fn count(events: &[Event], typ: &str) -> usize {
    events
        .iter()
        .filter(|e| e.get("type").and_then(|t| t.as_str()) == Some(typ))
        .count()
}

/// Go: `islandJSON`, der Zustand jeder Stufe als JSON-Text.
pub fn island_json(isl: &Island) -> Vec<String> {
    isl.stages
        .iter()
        .map(|w| serde_json::to_string(w).expect("Stufe als JSON"))
        .collect()
}

/// Go: `islandState`, alle Stufen als ein Text.
pub fn island_state(isl: &Island) -> String {
    island_json(isl).join("\n")
}

/// Hebt die Stufe auf die Hub-Stufe `level` mit einer Mauer ganz außen je Seite, so steht jedes freigeschaltete Haus (B-1448).
pub fn raise_to(w: &mut World, level: i64) {
    w.hub_level = level;
    for side in [-1.0, 1.0] {
        let walls = super::house_testutil::plots(w, "wall", side);
        super::house_testutil::build(w, *walls.last().expect("Mauern"));
    }
    super::house_move::settle(w);
}

/// Wie `must_island`, ohne native Regeln.
pub fn go_island(data: &Data, seed: &str, depths: &[i64]) -> Island {
    let opts = CreateOptions {
        nature: Some(neutral_nature(&data.biomes, depths)),
        ..CreateOptions::default()
    };
    let mut isl = create_island(data, &go_world(data), seed, depths, ISLAND_SPEED, opts).expect("Insel");
    isl.stock = Stock::default();
    isl.sync_stock();
    isl
}

/// Go: `builtSites`, die Zahl der gebauten Plätze der Stufe, ohne die Häuser, die von selbst stehen (B-1448).
pub fn built_sites(w: &World) -> usize {
    let own = |s: &&crate::state::Site| crate::world::vals(w).native_rules && super::houses::is_house(&s.kind);
    w.sites.iter().filter(|s| s.state == "built" && !own(s)).count()
}

/// Go: `vagrants`, die Zahl der Landstreicher der Stufe.
pub fn vagrants(w: &World) -> usize {
    w.troops.iter().filter(|t| t.is_wild()).count()
}

/// Go: `defeatIsland` (island_defeat_test.go): Insel mit Wald und Höhle, je ein Spieler (Gold 40 bzw. 30), Vorrat 20 Holz
/// und 10 Stein, im Wald ein gebauter Turm und ein Bogenschütze.
pub fn defeat_island(data: &Data, defeat: &str) -> Island {
    let mut isl = must_island(data, "niederlage", &[0, 1]);
    let o = super::options::IslandOptions {
        grade: "normal".into(),
        goal: "endboss".into(),
        defeat: defeat.into(),
    };
    super::options::set_options(&mut isl, o, false).expect("Optionen");
    for (stage, gold) in [(0, 40), (1, 30)] {
        let pi = super::add_island_player(&mut isl, stage);
        isl.stages[stage].players[pi].gold = gold;
    }
    isl.stock = Stock {
        wood: 20,
        stone: 10,
        ..Stock::default()
    };
    let w = &mut isl.stages[0];
    crate::enemies::testutil::build_site(w, "tower");
    let (id, x) = (w.new_id(), w.hub_x);
    w.troops.push(crate::state::Troop {
        id,
        kind: "archer".into(),
        x,
        hp: 10.0,
        max_hp: 10.0,
        ..crate::state::Troop::default()
    });
    isl
}

/// Go: `saveJSON`: der Spielstand der Insel als JSON-Text.
pub fn save_json(isl: &Island, saved_at: &str) -> String {
    serde_json::to_string(&isl.to_save(saved_at).expect("Spielstand")).expect("Spielstand als JSON")
}

/// Go: `loadIsland`: liest einen Spielstand (`parse_island_save`) und baut die Insel (`from_island_save`). Braucht
/// `standard_world` (RU10.5) und `create_world_with` (RU14).
pub fn load_island(data: &Data, raw: &str) -> Island {
    try_load(data, raw).expect("Insel laden")
}

/// Wie `load_island`, mit dem Fehler des Ladens.
pub fn try_load(data: &Data, raw: &str) -> Result<Island, crate::state::Fehler> {
    load_into(data, raw, standard_world(data))
}

/// Wie `load_island`, ohne native Regeln (`go_world`).
pub fn load_go(data: &Data, raw: &str) -> Island {
    load_into(data, raw, go_world(data)).expect("Insel laden")
}

pub fn load_into(data: &Data, raw: &str, world: WorldDef) -> Result<Island, crate::state::Fehler> {
    let defaults = values_of(&world).expect("Basis-Wertesatz");
    let t = SaveTables {
        data,
        defaults: &defaults,
        standard_world: &world,
    };
    let s = parse_island_save(raw, &t)?;
    from_island_save(&t, &s, ISLAND_SPEED)
}

/// Go: `storageSite` (island_storage_test.go): Index des Lager-Bauplatzes der Stufe.
pub fn storage_site(w: &World) -> Option<usize> {
    w.sites.iter().position(|s| s.kind == "storage")
}

/// Ruft `f` auf der Stufe `i` wie `step_island` (Entscheidung 4 und 5): der Vorrat der Insel liegt per `swap` in der Stufe,
/// der `IslandRef` kommt aus der Insel; danach geht beides zurück.
pub fn on_stage<R>(isl: &mut Island, data: &Data, i: usize, f: impl FnOnce(&mut World, &mut IslandRef) -> R) -> R {
    let mut r = isl.stage_ref(i, &data.difficulty);
    std::mem::swap(&mut isl.stock, &mut isl.stages[i].stock);
    let out = f(&mut isl.stages[i], &mut r);
    std::mem::swap(&mut isl.stock, &mut isl.stages[i].stock);
    isl.put_stage_ref(r);
    out
}

/// Go: `mustLearn` (monarch_test.go): lässt Spieler `pi` die Skills lernen; bricht bei einem Fehler ab wie Gos `t.Fatal`.
pub fn must_learn(w: &mut World, pi: usize, ids: &[&str]) {
    let v = crate::world::vals(w);
    for id in ids {
        if let Err(e) = crate::monarch::learn_skill(w, &v, pi, id) {
            panic!("{e}");
        }
    }
}

/// Go: `addPoolPoints` (monarch_test.go) ohne Insel: legt Punkte in den Zähler der Welt. Für eine Stufe in einer Insel gilt
/// `add_island_pool`.
pub fn add_pool_points(w: &mut World, n: i64) {
    crate::monarch::add_pool_points(w, None, n);
}

/// Go: `addPoolPoints(isl.Stages[i], n)`: legt Punkte in den Fund-Pool der Insel; alle Stufen spiegeln ihn nach `skill_points`.
pub fn add_island_pool(isl: &mut Island, i: usize, n: i64) {
    let mut r = isl.stage_ref(i, &Default::default());
    crate::monarch::add_pool_points(&mut isl.stages[i], Some(&mut r), n);
    isl.put_stage_ref(r);
}

/// Go: `AvailablePoints` (monarch.go): freie Skill-Punkte des Spielers `pi`.
pub fn available_points(w: &World, pi: usize) -> i64 {
    crate::monarch::available_points(w, pi)
}

/// Go: `nordmeer` (island_save_v8_test.go): die Test-Welt mit zwei Inseln, aus dem Text gelesen (nicht aus data/worlds/).
pub fn nordmeer_loaded(data: &Data) -> WorldDef {
    let raw = concat!(
        r#"{"id":"nordmeer","name":"Nordmeer","islands":["#,
        r#"{"id":"island1","name":"Insel 1","startGold":100,"startWood":90,"depths":[0,4],"depthScaling":{"hp":1.5,"damage":1.3,"speed":1.1},"plannedChunks":{"0":[{"slot":-7,"kind":"harbor"}]}},"#,
        r#"{"id":"eisinsel","name":"Eisinsel","depths":[0,4],"depthScaling":{"hp":1.6,"damage":1.4,"speed":1.15}}]}"#
    );
    super::worlds::parse_world(raw, "nordmeer", data, &test_rules(data)).expect("Welt nordmeer")
}
