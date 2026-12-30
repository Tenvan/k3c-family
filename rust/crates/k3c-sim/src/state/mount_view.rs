//! Zustand des Reittier-Gatters für die Anzeige (RU62.8, B-970; Quelle `mounts/`). `World::mount_gate` trägt das Gatter
//! der Stufe (Oberfläche: Tier der Welt, Tiefen: `depthMounts` in data/mounts.json); sonst fehlt das Feld.
use serde::{Deserialize, Serialize};

/// Das Gatter einer Stufe: hier kauft ein Monarch das Welt-Reittier.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct MountGate {
    /// Ort des Gatters in Units.
    #[serde(rename = "x")]
    pub x: f64,
    /// Reichweite in Units.
    #[serde(rename = "range")]
    pub range: f64,
    /// Münzen für das Reittier.
    #[serde(rename = "price")]
    pub price: i64,
    /// ID des Welt-Reittiers im Katalog.
    #[serde(rename = "mount")]
    pub mount: String,
    /// Schlüssel der Grafik (`mounts` in data/paper.json).
    #[serde(rename = "sprite")]
    pub sprite: String,
}

/// Ein Stück Glut aus der Spur des Höllenhunds (B-1423); verbrennt nur Gegner. Steht in keinem Spielstand.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Ember {
    pub x: f64,
    pub radius: f64,
    pub damage_per_second: f64,
    pub seconds_left: f64,
}
