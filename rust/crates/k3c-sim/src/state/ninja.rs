//! Werte des Ninja-Dojos (B-1431): `ninja.ambush` in data/troops.json und `hubSite` in data/buildings.json. Nur mit nativen
//! Regeln gelesen; die Lese-Typen in `k3c_data` kennen beides nicht, weil es nur die Sim braucht. Alle Werte sind vorläufig.

use std::collections::BTreeMap;

use k3c_data::hub::{HubData, HubSite};
use serde::Deserialize;

/// Der Hinterhalt des Ninjas. Fehlt das Objekt, ist alles 0 und niemand versteckt sich.
#[derive(Debug, Clone, PartialEq, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct AmbushValues {
    /// Schaden des ersten Schlags aus dem Versteck, als Vielfaches.
    pub strike_factor: f64,
    /// Abstand des Verstecks vor der äußersten Mauer.
    pub min_units: f64,
    pub max_units: f64,
    /// So weit muss jeder Gegner weg sein, damit er ungesehen verschwindet.
    pub quiet_units: f64,
    /// Unter diesem Anteil der Lebenspunkte bleibt er hinter der Mauer.
    pub hurt_below: f64,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct TroopFile {
    ambush: AmbushValues,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct BuildingFile {
    #[serde(rename = "hubSite")]
    hub_site: Option<HubSite>,
}

/// Liest `ninja.ambush` aus dem (übersteuerten) Inhalt von troops.json.
pub fn read_ambush(troops_json: &str) -> Result<AmbushValues, String> {
    let mut all: BTreeMap<String, TroopFile> =
        serde_json::from_str(troops_json).map_err(|e| format!("data/troops.json: {e}"))?;
    Ok(all.remove("ninja").unwrap_or_default().ambush)
}

/// Hängt den Hub-Platz jedes Gebäudes an, dem buildings.json einen eigenen gibt (`hubSite`). So bekommt eine Welt ein
/// eigenes Haus, ohne die ganze Platzliste aus hub.json zu wiederholen.
pub fn add_own_sites(hub: &mut HubData, buildings_json: &str) -> Result<(), String> {
    let all: BTreeMap<String, BuildingFile> =
        serde_json::from_str(buildings_json).map_err(|e| format!("data/buildings.json: {e}"))?;
    for (kind, b) in all {
        if let Some(site) = b.hub_site {
            hub.sites.push(HubSite { kind, ..site });
        }
    }
    Ok(())
}
