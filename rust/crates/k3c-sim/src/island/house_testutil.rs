//! Hilfen der Tests zu den Häusern im Hub (B-1437, B-1448).

use std::path::PathBuf;

use k3c_data::{Data, Source};
use k3c_level::rules::Rules;

use super::houses::{SIDES, is_house};
use super::testutil::{must_island, test_data};
use super::{Island, WorldDef, add_island_player, create_island_in, load_world};
use crate::state::common::sign;
use crate::state::{Job, Site, Troop, World};
use crate::world::values_room::resolve_world;

pub const WORLDS: [&str; 4] = ["standard", "britannien", "sengoku", "nil"];

/// Daten und Welt wie im Raum des Spiels: aus `load_game`, der Wertesatz über `resolve_world`.
pub fn game_world(id: &str) -> (Data, WorldDef) {
    let src = Source::Dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data"));
    let data = k3c_data::load_game(&src).expect("Daten");
    let rules = Rules::from_data(&data, &src.read("hub.json").expect("hub.json")).expect("Regeln");
    let lookup = |parent: &str| load_world(&src, parent, &data, &rules);
    let world = resolve_world(&lookup(id).expect(id), &src, &data, &rules, &lookup).expect(id);
    (data, world)
}

/// Die erste Insel der Welt mit allen Tiefen.
pub fn game_island(data: &Data, world: &WorldDef, seed: &str) -> Island {
    let first = &world.islands[0];
    let opts = first.create_options(&data.biomes);
    create_island_in(data, world, seed, &first.depths, 1.0, opts).expect(seed)
}

/// Eine Insel mit drei Stufen, je ein König in Stufe 1 und 2, ohne Leute und mit langen Tagen.
pub fn island() -> Island {
    let mut isl = must_island(&test_data(), "lager", &[0, 1, 2]);
    for w in &mut isl.stages {
        w.troops.clear();
        w.drops.clear();
        w.camps.clear();
        w.cycle_speed = 1.0;
        w.nodes.iter_mut().for_each(|n| n.marked = false);
    }
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 1);
    isl
}

/// Abstand von der Burg auf der Seite `side`.
pub fn out(w: &World, side: f64, x: f64) -> f64 {
    (x - w.hub_x) * side
}

/// Die Plätze der Art auf der Seite (IDs), von innen nach außen.
pub fn plots(w: &World, kind: &str, side: f64) -> Vec<i64> {
    let own = |s: &&Site| s.kind == kind && !s.ruin && sign(s.x - w.hub_x) == side;
    let mut v: Vec<&Site> = w.sites.iter().filter(own).collect();
    v.sort_by(|a, b| out(w, side, a.x).total_cmp(&out(w, side, b.x)));
    v.iter().map(|s| s.id).collect()
}

pub fn build(w: &mut World, id: i64) {
    let s = w.site_mut(id).expect("Platz");
    s.state = "built".into();
    (s.hp, s.max_hp) = (200.0, 200.0);
}

/// Stellt eine gebaute Mauer im Abstand `d` von der Burg hin.
pub fn wall_at(w: &mut World, side: f64, d: f64) -> i64 {
    let x = w.hub_x + side * d;
    let s = crate::world::empty_site(w, "wall", x);
    let id = s.id;
    w.sites.push(s);
    build(w, id);
    id
}

/// Das Haus der Art auf der Seite, falls es steht.
pub fn house<'a>(w: &'a World, kind: &str, side: f64) -> Option<&'a Site> {
    let own = |s: &&Site| s.kind == kind && sign(s.x - w.hub_x) == side;
    w.sites.iter().find(own)
}

/// Art, Seite und Ort aller Häuser, die gerade stehen.
pub fn standing(w: &World) -> Vec<(String, f64)> {
    let mut v: Vec<_> = w.sites.iter().filter(|s| is_house(&s.kind)).collect();
    v.sort_by(|a, b| a.x.total_cmp(&b.x));
    v.iter().map(|s| (s.kind.clone(), s.x - w.hub_x)).collect()
}

/// Ein Handwerker bei `x` mit dem Auftrag `job`; liefert seinen Index.
pub fn worker(w: &mut World, x: f64, job: Job) -> usize {
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "citizen".into(),
        x,
        hp: 40.0,
        max_hp: 40.0,
        anchor_x: x,
        target_x: x,
        hammer: true,
        job: Some(job),
        ..Troop::default()
    });
    w.troops.len() - 1
}

pub fn both_sides(w: &World, kind: &str) -> [Vec<i64>; 2] {
    SIDES.map(|side| plots(w, kind, side))
}
