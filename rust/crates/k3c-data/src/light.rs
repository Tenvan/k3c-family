//! data/light.json: Plätze der Fackeln (`torches`) für Simulation und Darstellung. Farben und Stärke des Lichts stehen
//! je Ebene in `data/painted/<ebene>.json`.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{Fehler, decode};

/// Datei-Aufbau `.`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Light {
    #[serde(rename = "notes")]
    pub notes: String,
    #[serde(rename = "torches")]
    pub torches: BTreeMap<String, Vec<f64>>,
}

/// `FILE` ist der Name unter data/.
pub const FILE: &str = "light.json";

/// `load` liest light.json.
pub fn load(raw: &str) -> Result<Light, Fehler> {
    decode("data/light.json", raw)
}
