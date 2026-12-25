//! data/paper.json: Zuordnung Spielrolle → Bild (`gruppe/id`) mit Höhen der Figuren. Das Spiel liest sie in Teilen
//! (`k3c-game`: `actors/catalog.rs`, `props/plan_sites_gate.rs`; `art/worldview.rs` liest `gemalteWeltbilder` selbst).
//! `weltbilder`, `leitmotive` und `seekarte` liest nur das Studio. Fehlende Schlüssel bleiben weg.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{Fehler, decode};

/// Datei-Aufbau `.`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Paper {
    #[serde(rename = "_hinweis")]
    pub hinweis: String,
    #[serde(rename = "spieler")]
    pub spieler: Vec<String>,
    #[serde(rename = "reittiere")]
    pub reittiere: BTreeMap<String, String>,
    #[serde(rename = "truppen")]
    pub truppen: BTreeMap<String, String>,
    #[serde(rename = "gegner")]
    pub gegner: BTreeMap<String, String>,
    #[serde(rename = "figuren")]
    pub figuren: PaperFiguren,
    #[serde(rename = "skalierung")]
    pub skalierung: BTreeMap<String, f64>,
    #[serde(rename = "weltbilder")]
    pub weltbilder: BTreeMap<String, PaperWeltbilder>,
    #[serde(rename = "seekarte")]
    pub seekarte: PaperSeekarte,
    /// Leitmotive je Welt-ID `gruppe/id` (BB1.4, B-1146); fehlt der Schlüssel, gibt es keine.
    #[serde(rename = "leitmotive")]
    pub leitmotive: BTreeMap<String, String>,
}

/// Datei-Aufbau `.seekarte`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PaperSeekarte {
    #[serde(rename = "inseln")]
    pub inseln: BTreeMap<String, String>,
    /// Trophäen-Asset `gruppe/id` je Welt-ID (B-1262).
    #[serde(rename = "trophaeen")]
    pub trophaeen: BTreeMap<String, String>,
}

/// Datei-Aufbau `.weltbilder.*`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PaperWeltbilder {
    #[serde(rename = "gross")]
    pub gross: String,
    #[serde(rename = "klein")]
    pub klein: String,
}

/// Datei-Aufbau `.figuren`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PaperFiguren {
    #[serde(rename = "_hinweis")]
    pub hinweis: String,
    #[serde(rename = "spieler")]
    pub spieler: Vec<PaperFigurenSpieler>,
    #[serde(rename = "truppen")]
    pub truppen: BTreeMap<String, PaperFigurenTruppen>,
    #[serde(rename = "gegner")]
    pub gegner: BTreeMap<String, PaperFigurenGegner>,
}

/// Datei-Aufbau `.figuren.gegner.*`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PaperFigurenGegner {
    #[serde(rename = "hoehe")]
    pub hoehe: f64,
    #[serde(rename = "y", skip_serializing_if = "Option::is_none")]
    pub y: Option<i64>,
    #[serde(rename = "alpha", skip_serializing_if = "Option::is_none")]
    pub alpha: Option<f64>,
}

/// Datei-Aufbau `.figuren.truppen.*`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PaperFigurenTruppen {
    #[serde(rename = "hoehe")]
    pub hoehe: f64,
}

/// Datei-Aufbau `.figuren.spieler.[]`.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct PaperFigurenSpieler {
    #[serde(rename = "hoehe")]
    pub hoehe: f64,
    #[serde(rename = "tint", skip_serializing_if = "Option::is_none")]
    pub tint: Option<String>,
}

/// `FILE` ist der Name unter data/.
pub const FILE: &str = "paper.json";

/// `load` liest paper.json.
pub fn load(raw: &str) -> Result<Paper, Fehler> {
    decode("data/paper.json", raw)
}
