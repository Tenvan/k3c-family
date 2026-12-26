//! Port von `native/k3c-game/world/light.go`.
//!
//! Fackeln und Tageslicht (B-795/AC-03): Plätze der Fackeln aus data/light.json (gebaute Mauer, Turm und Hub-Gebäude, dazu
//! die Burg), ihr Flackern, ihr Bild je Welt und die Helligkeit der Phase. Reine Rechnung, ohne Allokation je Aufruf.

use std::collections::BTreeMap;

use k3c_data::Source;
use k3c_sim::state::{CycleInfo, World as SimWorld};
use serde::Deserialize;

use crate::view::frame::Frame;

/// Mitte der Flamme über dem Boden (Units).
pub const TORCH_LIFT: f64 = 40.0 / 32.0;

/// LightData sind die Fackelplätze aus data/light.json: je Art des Platzes die Versätze zur Mitte (Units).
#[derive(Clone, Debug, Default, PartialEq, Deserialize)]
#[serde(default)]
pub struct LightData {
    #[serde(rename = "torches")]
    pub torches: BTreeMap<String, Vec<f64>>,
}

/// LoadLight liest data/light.json; ein Fehler steht im Log, dann stehen nur an der Burg Fackeln.
pub fn load_light() -> LightData {
    let res = Source::from_env()
        .read("light.json")
        .map_err(|e| e.to_string())
        .and_then(|raw| serde_json::from_str::<LightData>(&raw).map_err(|e| e.to_string()));
    match res {
        Ok(d) => d,
        Err(e) => {
            k3c_platform::log::error("❌ data/light.json nicht lesbar, Fackeln fehlen", &[("err", &e)]);
            LightData::default()
        }
    }
}

/// Daylight ist die Helligkeit der Phase: 1 = Tag, 0 = tiefste Nacht; Dämmerung fällt, Morgengrauen steigt linear,
/// unbekannte Phasen gelten als Nacht.
pub fn daylight(c: &CycleInfo) -> f64 {
    match c.phase.as_str() {
        "day" => 1.0,
        "dusk" => 1.0 - c.progress,
        "dawn" => c.progress,
        _ => 0.0,
    }
}

/// FlickerPatterns sind die Muster des Flackerns: Frequenzen (1/s) zweier Wellen und Phase; jede Fackel nimmt eines
/// (fünf verschiedene) und eine eigene Verschiebung, damit keine zwei im Gleichtakt flackern.
const FLICKER_PATTERNS: [(f64, f64, f64); 5] = [
    (7.0, 13.0, 0.0),
    (9.5, 17.0, 1.3),
    (5.5, 11.0, 2.1),
    (11.0, 19.0, 0.7),
    (8.0, 15.5, 2.9),
];

/// TorchFlicker ist die Helligkeit 0 … 1 der Fackel `n` zur Spielzeit `t` (Mittel etwa 0,6): zwei Wellen aus dem
/// Muster `n mod 5`, je Fackel verschoben. Reine Funktion.
pub fn torch_flicker(t: f64, n: usize) -> f64 {
    let (a, b, p) = FLICKER_PATTERNS[n % FLICKER_PATTERNS.len()];
    let shift = n as f64 * 0.83 + p;
    0.6 + 0.25 * (t * a + shift).sin() + 0.15 * (t * b + shift * 1.7).sin()
}

/// HasCampfire meldet, ob die Burg der Welt das Lagerfeuer ist (Hub-Stufe 1).
pub fn has_campfire(w: &SimWorld) -> bool {
    w.hub_level <= 1
}

/// TorchSide ist die Richtung der Fackel-Versätze: von der Hub-Mitte weg, in der Mitte nach rechts (engine/sim/torches.go).
pub fn torch_side(x: f64, hub_x: f64) -> f64 {
    if x < hub_x { -1.0 } else { 1.0 }
}

impl LightData {
    /// ForEachTorchAt ruft `f` mit Nummer, x und Art des Platzes (bei der Burg `"castle"`) für jede Fackel der Welt: gebaute
    /// Plätze mit den Versätzen aus `torches`, geweitet um `glow.torchSpread` (nur Darstellung), dazu die zwei der Burg
    /// (`glow.castleTorches`). Ohne Allokation.
    pub fn for_each_torch_at(&self, w: &SimWorld, mut f: impl FnMut(usize, f64, &str)) {
        let mut n = 0usize;
        let g = k3c_data::look::current().glow;
        for s in w.sites.iter().filter(|s| s.state == "built") {
            let side = torch_side(s.x, w.hub_x);
            for o in self.torches.get(&s.kind).into_iter().flatten() {
                f(n, s.x + side * o * g.torch_spread, &s.kind);
                n += 1;
            }
        }
        if g.castle_torches > 0.0 && w.hub_level >= 1 && !w.unfounded {
            f(n, w.castle.x - g.castle_torches, "castle");
            f(n + 1, w.castle.x + g.castle_torches, "castle");
        }
    }
}

/// LIGHT_ASSETS sind die Licht-Assets (LA2.3) je Welt (Standard, Sengoku, Nil, Britannien) und Art (Fackel, Laterne,
/// Feuerschale).
const LIGHT_ASSETS: [[&str; 3]; 4] = [
    [
        "objekte/licht-fackel-standard",
        "objekte/licht-laterne-standard",
        "objekte/licht-schale-standard",
    ],
    [
        "objekte/licht-fackel-sengoku",
        "objekte/licht-laterne-sengoku",
        "objekte/licht-schale-sengoku",
    ],
    [
        "objekte/licht-fackel-nil",
        "objekte/licht-laterne-nil",
        "objekte/licht-schale-nil",
    ],
    [
        "objekte/licht-fackel-britannien",
        "objekte/licht-laterne-britannien",
        "objekte/licht-schale-britannien",
    ],
];

/// light_asset wählt das Bild: Die Burg trägt Feuerschalen, Taverne und Heilplatz Laternen, alles andere Fackeln; unbekannte
/// Welten zeigen die der Standard-Welt.
pub(super) fn light_asset(wid: &str, kind: &str) -> &'static str {
    let w = match wid {
        "sengoku" => 1,
        "nil" => 2,
        "britannien" => 3,
        _ => 0,
    };
    match kind {
        "castle" => LIGHT_ASSETS[w][2],
        "tavern" | "healer" => LIGHT_ASSETS[w][1],
        _ => LIGHT_ASSETS[w][0],
    }
}

/// world_of ist die Welt-ID der Insel im Bild (leer = Standard).
pub(super) fn world_of(f: &Frame) -> &str {
    f.route
        .iter()
        .find(|r| r.id == f.campaign.island)
        .map_or("", |r| r.world.as_str())
}

#[cfg(test)]
#[path = "light_tests.rs"]
mod light_tests;
