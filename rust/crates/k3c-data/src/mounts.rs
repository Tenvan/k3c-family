//! data/mounts.json: Welt-Reittiere (RU62.8, B-970, B-1423). Neue Datei neben `monarch.json`, die Go-Ladepfade kennen sie nicht;
//! die Sim liest sie in `k3c-sim/src/mounts/`.
use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::{Fehler, check, decode};

/// `FILE` ist der Name unter data/.
pub const FILE: &str = "mounts.json";

/// Der Katalog der Welt-Reittiere (vorläufige Werte).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct MountsFile {
    /// Die Reittiere des Katalogs.
    #[serde(rename = "mounts")]
    pub mounts: Vec<MountEntry>,
    /// Tier am Gatter je Tiefe unter der Oberfläche, in jeder Welt (B-1423); eine Tiefe ohne Eintrag hat keins.
    #[serde(rename = "depthMounts")]
    pub depth_mounts: BTreeMap<i64, String>,
    /// Das Gatter, an dem das Reittier gekauft wird.
    #[serde(rename = "mountGate")]
    pub mount_gate: MountGateData,
    /// Ausdauer des Galopps (AU1, B-1228): Vorgabe für alle Reittiere.
    #[serde(rename = "stamina")]
    pub stamina: StaminaData,
}

/// Ausdauer des Galopps; je Reittier überschreibt `staminaMax` das Maximum.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct StaminaData {
    /// Höchstwert.
    #[serde(rename = "max")]
    pub max: f64,
    /// Verbrauch je Sekunde Galopp.
    #[serde(rename = "drainPerSec")]
    pub drain_per_sec: f64,
    /// Aufladung je Sekunde ohne Galopp.
    #[serde(rename = "regenPerSec")]
    pub regen_per_sec: f64,
    /// Nach dem Leerlaufen ist der Galopp erst ab diesem Wert wieder möglich.
    #[serde(rename = "resumeAt")]
    pub resume_at: f64,
    /// B-1547: so viele Sekunden Grasen am Stück füllen die Ausdauer sofort; 0 = nie.
    #[serde(rename = "grazeFullSeconds")]
    pub graze_full_seconds: f64,
}

/// Rückfall ohne `stamina` in der Datei; dieselben Werte wie in data/mounts.json (der Test hält beide gleich).
impl Default for StaminaData {
    fn default() -> Self {
        StaminaData {
            max: 600.0,
            drain_per_sec: 25.0,
            regen_per_sec: 15.0,
            resume_at: 30.0,
            graze_full_seconds: 5.0,
        }
    }
}

/// Ein Reittier des Katalogs (Faktoren gelten absolut).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct MountEntry {
    #[serde(rename = "id")]
    pub id: String,
    /// Schlüssel unter `reittiere` in data/paper.json.
    #[serde(rename = "sprite")]
    pub sprite: String,
    #[serde(rename = "speedFactor")]
    pub speed_factor: f64,
    #[serde(rename = "sprintFactor")]
    pub sprint_factor: f64,
    /// Münzen für den Kauf am Gatter.
    #[serde(rename = "price")]
    pub price: i64,
    /// Höchstwert der Ausdauer dieses Reittiers; 0 = Vorgabe aus `stamina.max` (AU1).
    #[serde(rename = "staminaMax")]
    pub stamina_max: f64,
    /// Die Fähigkeit des Tiers; `None`: Seine Stärke liegt in den Faktoren oder der Ausdauer.
    #[serde(rename = "ability", skip_serializing_if = "Option::is_none")]
    pub ability: Option<MountAbility>,
}

/// Fähigkeit eines Reittiers (B-1423), wirkt nur beim Reiter; Weiten in Units.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(
    tag = "type",
    rename_all = "camelCase",
    rename_all_fields = "camelCase",
    deny_unknown_fields
)]
pub enum MountAbility {
    /// Hirsch: Im Wald lädt die Ausdauer `factor`-mal so schnell.
    ForestRest { factor: f64 },
    /// Einhorn: heilt Leute in der Nähe.
    Heal { per_second: f64, range: f64 },
    /// Elefant: Im Galopp wirft er Gegner um; Bosse bleiben stehen.
    Trample { damage: f64, stun_seconds: f64, range: f64 },
    /// Weißer Wolf: Gegner vor ihm laufen mit `factor` ihres Tempos.
    Chill { factor: f64, seconds: f64, range: f64 },
    /// Reitwolf: Nachts läuft er `factor`-mal so schnell, im Schritt wie im Galopp.
    NightRun { factor: f64 },
    /// Höllenhund: Der Galopp hinterlässt Glut, die nur Gegner verbrennt.
    Embers {
        damage_per_second: f64,
        seconds: f64,
        radius: f64,
    },
    /// Albtraum: Nachts kostet der Galopp keine Ausdauer.
    TirelessNight {},
}

impl MountAbility {
    /// Sind die Werte brauchbar? Alle größer 0, das Bremsen unter 1, die Erholung mindestens 1.
    fn valid(&self) -> bool {
        match *self {
            Self::ForestRest { factor } | Self::NightRun { factor } => at_least_one(factor),
            Self::Heal { per_second, range } => positive(per_second) && positive(range),
            Self::Trample {
                damage,
                stun_seconds,
                range,
            } => [damage, stun_seconds, range].into_iter().all(positive),
            Self::Chill { factor, seconds, range } => {
                [factor, seconds, range].into_iter().all(positive) && factor < 1.0
            }
            Self::Embers {
                damage_per_second,
                seconds,
                radius,
            } => [damage_per_second, seconds, radius].into_iter().all(positive),
            Self::TirelessNight {} => true,
        }
    }
}

/// Lage und Reichweite des Gatters.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct MountGateData {
    /// Mindestabstand zum Hub in Units.
    #[serde(rename = "minHubDistanceUnits")]
    pub min_hub_distance_units: f64,
    /// Reichweite des Gatters in Units.
    #[serde(rename = "rangeUnits")]
    pub range_units: f64,
}

impl MountsFile {
    /// Das Reittier mit der ID `id`.
    pub fn entry(&self, id: &str) -> Option<&MountEntry> {
        self.mounts.iter().find(|m| m.id == id)
    }
}

/// Liest und prüft mounts.json: Faktoren >= 1, Preis > 0, IDs eindeutig, Abstand und Reichweite größer 0.
pub fn load(raw: &str) -> Result<MountsFile, Fehler> {
    let f: MountsFile = decode("data/mounts.json", raw)?;
    check("data/mounts.json", validate(&f))?;
    Ok(f)
}

fn at_least_one(x: f64) -> bool {
    x.partial_cmp(&1.0).is_some_and(|o| o.is_ge())
}

fn positive(x: f64) -> bool {
    x.partial_cmp(&0.0) == Some(std::cmp::Ordering::Greater)
}

fn validate(f: &MountsFile) -> Result<(), String> {
    for (i, m) in f.mounts.iter().enumerate() {
        if m.id.is_empty() || m.sprite.is_empty() {
            return Err(format!("mounts[{i}]: id und sprite dürfen nicht leer sein"));
        }
        if f.mounts[..i].iter().any(|o| o.id == m.id) {
            return Err(format!("mounts[{i}]: id {:?} doppelt", m.id));
        }
        if !at_least_one(m.speed_factor) {
            return Err(format!("Reittier {:?}: speedFactor muss mindestens 1 sein", m.id));
        }
        if !at_least_one(m.sprint_factor) {
            return Err(format!("Reittier {:?}: sprintFactor muss mindestens 1 sein", m.id));
        }
        if m.price <= 0 {
            return Err(format!("Reittier {:?}: price muss größer 0 sein", m.id));
        }
        if m.ability.as_ref().is_some_and(|a| !a.valid()) {
            return Err(format!("Reittier {:?}: ability mit unbrauchbaren Werten", m.id));
        }
    }
    for (depth, id) in &f.depth_mounts {
        if *depth < 1 || f.entry(id).is_none() {
            return Err(format!("depthMounts: Tiefe {depth} mit unbekanntem Reittier {id:?}"));
        }
    }
    let s = &f.stamina;
    if !positive(s.max)
        || s.drain_per_sec < 0.0
        || s.regen_per_sec < 0.0
        || s.resume_at < 0.0
        || s.resume_at > s.max
        || (s.regen_per_sec <= 0.0 && s.resume_at > 0.0)
    {
        return Err("stamina: max > 0, Faktoren >= 0 und resumeAt höchstens max".to_string());
    }
    for m in &f.mounts {
        if m.stamina_max < 0.0 || (m.stamina_max > 0.0 && s.resume_at > m.stamina_max) {
            return Err(format!("Reittier {:?}: staminaMax negativ oder unter resumeAt", m.id));
        }
    }
    if !positive(f.mount_gate.min_hub_distance_units) {
        return Err("mountGate.minHubDistanceUnits muss größer 0 sein".to_string());
    }
    if !positive(f.mount_gate.range_units) {
        return Err("mountGate.rangeUnits muss größer 0 sein".to_string());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const RAW: &str = include_str!("../../../../data/mounts.json");

    /// AC-04 `mounts_load`: die Datei lädt, Faktoren und Preise stimmen.
    #[test]
    fn mounts_load() {
        let f = load(RAW).expect("mounts.json");
        assert_eq!(f.mounts.len(), 11);
        assert_eq!(f.depth_mounts.len(), 3);
        assert!(
            f.mounts
                .iter()
                .all(|m| m.price > 0 && m.sprint_factor >= 1.0 && m.speed_factor >= 1.0)
        );
        assert_eq!(f.mount_gate.min_hub_distance_units, 40.0);
    }

    #[test]
    fn mounts_lehnt_ungueltige_werte_ab() {
        for (from, to) in [
            ("\"sprintFactor\": 1.3", "\"sprintFactor\": 0.9"),
            (
                "\"speedFactor\": 1.0, \"sprintFactor\": 1.5",
                "\"speedFactor\": 0.5, \"sprintFactor\": 1.5",
            ),
            (
                "\"sprintFactor\": 1.3, \"price\": 40",
                "\"sprintFactor\": 1.3, \"price\": 0",
            ),
            ("\"minHubDistanceUnits\": 40", "\"minHubDistanceUnits\": 0"),
            (
                "\"type\": \"chill\", \"factor\": 0.6",
                "\"type\": \"chill\", \"factor\": 1",
            ),
            (
                "\"type\": \"nightRun\", \"factor\": 1.25",
                "\"type\": \"nightRun\", \"factor\": 0.9",
            ),
            ("\"type\": \"nightRun\"", "\"type\": \"gestank\""),
            ("\"perSecond\": 1", "\"perSecond\": 0"),
            ("\"1\": \"wolf\"", "\"1\": \"drache\""),
        ] {
            assert!(RAW.contains(from), "Vorlage fehlt: {from}");
            assert!(load(&RAW.replace(from, to)).is_err(), "{to}");
        }
    }

    /// AU1 (B-1228): Ausdauer aus den Daten, ungültige Werte lehnt die Prüfung ab.
    #[test]
    fn mounts_ausdauer_aus_daten_und_pruefung() {
        let f = load(RAW).expect("mounts.json");
        assert_eq!(f.stamina.max, 600.0);
        assert_eq!(f.stamina, StaminaData::default(), "Rückfall im Code wie die Daten");
        assert_eq!(f.entry("sengokuHorse").map(|m| m.stamina_max), Some(780.0));
        assert_eq!(f.entry("camel").map(|m| m.stamina_max), Some(0.0), "Kamel: Vorgabe");
        for (from, to) in [
            ("\"drainPerSec\": 25", "\"drainPerSec\": -1"),
            ("\"regenPerSec\": 15", "\"regenPerSec\": -1"),
            ("\"resumeAt\": 30", "\"resumeAt\": 601"),
            ("\"max\": 600", "\"max\": 0"),
            ("\"staminaMax\": 780", "\"staminaMax\": -5"),
            ("\"staminaMax\": 780", "\"staminaMax\": 20"),
        ] {
            assert!(RAW.contains(from), "Vorlage fehlt: {from}");
            assert!(load(&RAW.replace(from, to)).is_err(), "{to}");
        }
    }
}
