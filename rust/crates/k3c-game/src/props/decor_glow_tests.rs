//! Licht der Kristall-Adern (B-906, B-1395). Die Welt entsteht als Literal aus einem Biom der Daten
//! (`data/biomes/<id>.json`) mit 400 Units Breite und den gesetzten Werten.

use k3c_data::biome;
use k3c_sim::state::{ResourceNode, World};

use super::decor_glow::{SHINES, Shine, vein_glow};
use super::plan::Planner;
use super::testutil::StubSheets;
use crate::view::cell::Camera;

/// `biome_world` baut eine Stufe des Bioms `id` (Daten aus data/biomes) mit 400 Units Breite und den Werten `traits`.
fn biome_world(id: &str, traits: &[(&str, i64)]) -> World {
    let path = format!("{}/../../../data/biomes/{id}.json", env!("CARGO_MANIFEST_DIR"));
    let raw = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("{path}: {e}"));
    let mut w = World {
        biome: biome::load(id, &raw).expect("Biom"),
        width_units: 400.0,
        ..Default::default()
    };
    for (k, v) in traits {
        w.level.nature.traits.insert((*k).to_string(), *v);
    }
    w
}

/// Die Lichter der ganzen Welt.
fn shines(w: &World) -> Vec<Shine> {
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.crystal_glow(w, &Camera::default(), 0.0);
    p.shine
}

/// `crystal_world` ist eine Kristallhöhle mit je einer Ader je Farbe (rot = unbekannt), einem Fels und Leuchtstärke `v`.
fn crystal_world(v: i64) -> World {
    let mut w = biome_world("crystal", &[("brightness", v)]);
    for (i, c) in ["blau", "violett", "gruen", "rot"].into_iter().enumerate() {
        w.nodes.push(ResourceNode {
            id: i as i64,
            kind: "crystalVein".to_string(),
            x: (20 + 10 * i) as f64,
            variant: c.to_string(),
            ..Default::default()
        });
    }
    w.nodes.push(ResourceNode {
        id: 9,
        kind: "rock".to_string(),
        x: 80.0,
        ..Default::default()
    });
    w
}

/// B-906/AC-01: je Kristall-Ader ein Licht in ihrer Farbe, unbekannte leuchten blau; am Fels und ohne brightness keins.
#[test]
fn schein_je_kristall_ader() {
    let mut w = crystal_world(2);
    let got = shines(&w);
    assert_eq!(got.iter().map(|s| s.x).collect::<Vec<_>>(), [20.0, 30.0, 40.0, 50.0]);
    for (s, c) in got.iter().zip(["blau", "violett", "gruen", "blau"]) {
        let [r, g, b, _] = vein_glow(c).expect("Farbe");
        assert_eq!(s.color, [r, g, b].map(|v| f32::from(v) / 255.0), "Ader bei {}", s.x);
    }
    w.biome.traits = Default::default();
    assert!(shines(&w).is_empty(), "ohne brightness kein Licht");
}

/// B-906/AC-02: Die Reichweite des Lichts steigt mit dem Wert.
#[test]
fn schein_nach_wert() {
    let mut before = 0.0;
    for v in 1..=3 {
        let s = &shines(&crystal_world(v))[0];
        assert!(s.r > before && s.k > 0.0, "Wert {v}: Reichweite {}", s.r);
        before = s.r;
    }
}

/// Höchstens vier Lichter, die nächsten; ohne Blatt leuchtet nichts.
#[test]
fn hoechstens_vier_adern_leuchten() {
    let mut w = crystal_world(2);
    for x in 0..6 {
        w.nodes.push(ResourceNode {
            kind: "crystalVein".to_string(),
            x: 100.0 + f64::from(x),
            ..Default::default()
        });
    }
    assert_eq!(shines(&w).len(), SHINES);
    let mut bare = Planner::new(None);
    bare.crystal_glow(&w, &Camera::default(), 0.0);
    assert!(bare.shine.is_empty(), "ohne Blatt");
}
