//! B-1394: Wahrzeichen stehen in jeder Ebene, wechseln sich ab und lassen frei, was der Spieler braucht.

use std::collections::BTreeSet;

use k3c_data::painted_tables::table;
use k3c_platform::Frame as Batch;
use k3c_sim::campaign::new_world;
use k3c_sim::state::Site as Lot;
use k3c_sim::world::Options;

use super::*;
use crate::world::painted::painted_world_tests::stand_ins_in;
use crate::world::painted::pieces::Pieces;
use crate::world::painted::{Keep, ready};

/// Ebene, Tiefe und Welt (leer = Königswald) aller Tabellen.
const SHEETS: [(&str, i64, &str); 8] = [
    ("forest", 0, ""),
    ("forest", 0, "nil"),
    ("forest", 0, "sengoku"),
    ("forest", 0, "britannien"),
    ("cave", 1, ""),
    ("mine", 2, ""),
    ("ironhold", 3, ""),
    ("crystal", 4, ""),
];

fn pieces(level: &str, world: &str) -> Pieces {
    let mut batch = Batch::new();
    let art = stand_ins_in(level, world, &mut batch);
    ready::pieces(level, &ready::table_in(level, world).expect("Tabelle"), &art).expect("Stücke")
}

/// Verteilt Orte und Wahrzeichen wie das Spiel.
fn settled(wd: &SimWorld, p: &Pieces) -> Places {
    let (mut keep, mut places, mut out) = (Keep::default(), Places::default(), Places::default());
    keep.update(wd);
    places.update(wd, &p.places, &keep.places);
    out.landmarks(wd, &p.landmarks, || places.beside(&p.places, &keep.fixed));
    out
}

/// Was frei bleiben muss, unabhängig von [`Keep`] gesammelt: Bauplätze, Portale, Adern, Gatter, Lager, Treppen und Burg.
/// Bäume zählen nicht, im Wald steht ein Wahrzeichen zwischen und hinter ihnen.
fn needed(wd: &SimWorld) -> Vec<f64> {
    let lots = wd.sites.iter().chain(&wd.reserved).map(|s: &Lot| s.x);
    let veins = wd.nodes.iter().filter(|n| n.kind != "tree").map(|n| n.x);
    let gates = wd
        .mount_gate
        .iter()
        .map(|g| g.x)
        .chain(wd.cargo_bays.iter().map(|b| b.x));
    let ways = wd.level.entities.iter().filter(|e| e.kind != "tree").map(|e| e.x);
    lots.chain(veins)
        .chain(gates)
        .chain(ways)
        .chain(wd.portals.iter().copied())
        .chain(wd.camps.iter().map(|c| c.x))
        .chain([wd.castle.x])
        .collect()
}

/// Verzeichnis der gemalten Stücke; künstliche Stücke kennen je Familie nur eine Fassung.
fn packs() -> serde_json::Value {
    let file = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../data/painted-packs.json");
    serde_json::from_slice(&std::fs::read(file).expect("painted-packs.json")).expect("JSON")
}

fn pieces_of<'a>(packs: &'a serde_json::Value, group: &str) -> impl Iterator<Item = &'a str> {
    let list = packs["pieces"][group].as_array().into_iter().flatten();
    list.filter_map(serde_json::Value::as_str)
}

/// AC-01 und AC-02 über sechs Welten je Tabelle.
#[test]
fn wahrzeichen_wechseln_und_lassen_frei_was_gebraucht_wird() {
    let packs = packs();
    for (level, depth, world) in SHEETS {
        let p = pieces(level, world);
        assert!(p.landmarks.len() >= 4, "{level} {world}: zu wenige Arten");
        for d in p.landmarks.iter().flat_map(Site::placed) {
            let first = format!("{}-", d.row.family);
            let (group, name) = first.split_once('/').expect("Gruppe");
            let made = pieces_of(&packs, group).filter(|n| n.starts_with(name)).count();
            assert!(made >= 2, "{level} {world}: {first} nur eine Fassung");
        }
        for n in 0..6 {
            let wd = new_world(depth, &format!("zeichen-{n}"), Options::default()).expect("Welt");
            assert_eq!(wd.biome.id, level);
            let spots = settled(&wd, &p).spots;
            let kinds: BTreeSet<usize> = spots.iter().map(|s| s.site).collect();
            assert!(kinds.len() >= 4, "{level} {world} {n}: {kinds:?} von {}", spots.len());
            for pair in spots.windows(2) {
                assert_ne!(pair[0].site, pair[1].site, "{level} {world} {n}: Nachbarn gleich");
                assert!(pair[1].x - pair[0].x >= APART, "{level} {world} {n}: zu dicht");
            }
            let taken = needed(&wd);
            for s in &spots {
                let need = p.landmarks[s.site].need().expect("Breite");
                let near = taken.iter().find(|x| (**x - s.x).abs() < need);
                assert!(
                    near.is_none(),
                    "{level} {world} {n}: Stück bei {} steht vor {near:?}",
                    s.x
                );
            }
        }
    }
}

/// Wo alles belegt ist, entfällt das Stück, statt sich dazwischen zu drängen.
#[test]
fn ohne_freien_platz_entfaellt_das_stueck() {
    let p = pieces("cave", "");
    let wd = SimWorld {
        seed: "voll".into(),
        width_units: 400.0,
        ..SimWorld::default()
    };
    let full: Vec<f64> = (0..200).map(|i| f64::from(i) * 2.0).collect();
    let mut out = Places::default();
    out.landmarks(&wd, &p.landmarks, || full);
    assert!(out.spots.is_empty(), "{:?}", out.spots);
    let mut free = Places::default();
    free.landmarks(&wd, &p.landmarks, Vec::new);
    assert_eq!(free.spots.len(), 10, "ohne Hindernis steht an jedem Sollplatz eines");
}

/// Steht die Welt schon fest, sammelt kein Bild mehr, was frei bleiben muss.
#[test]
fn hindernisse_sammelt_nur_eine_neue_welt() {
    let p = pieces("cave", "");
    let mut wd = SimWorld {
        seed: "erste".into(),
        width_units: 400.0,
        ..SimWorld::default()
    };
    let (mut out, asked) = (Places::default(), std::cell::Cell::new(0));
    let mut frame = |wd: &SimWorld| {
        out.landmarks(wd, &p.landmarks, || {
            asked.set(asked.get() + 1);
            Vec::new()
        });
    };
    (0..5).for_each(|_| frame(&wd));
    assert_eq!(asked.get(), 1, "fünf Bilder, eine Suche");
    wd.seed = "zweite".into();
    frame(&wd);
    assert_eq!(asked.get(), 2, "neue Welt, neue Suche");
}

/// Die Lage hängt nur am Seed, und jede Tabelle nennt ihre Wahrzeichen selbst.
#[test]
fn lage_steht_je_welt_fest() {
    let p = pieces("mine", "");
    let wd = new_world(2, "fest", Options::default()).expect("Welt");
    assert_eq!(settled(&wd, &p).spots, settled(&wd, &p).spots);
    for name in ["nil", "sengoku", "britannien"] {
        let own = table(name).expect(name);
        assert!(
            own.landmarks
                .keys()
                .all(|k| !table("forest").expect("Wald").landmarks.contains_key(k)),
            "{name}"
        );
    }
}
