//! Metadaten je Feld der Ansicht „Werte“ (B-1177, docs/rules/welten.md § 1.4): die eine Quelle für Einheit, Min und Max.
//! Die Einheit folgt den Feldnamen der Dateien unter `data/`. Grenzen stehen hier nur, wo die Spiel-EXE sie beim
//! Schreiben ohnehin prüft (`value_meta_tests` hält beide Seiten gleich); ihre Prüfung bleibt maßgeblich. Wo die Engine
//! keine Grenze kennt, gibt es keine.

use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

use serde::Serialize;
use serde_json::Value;
use serde_json::value::RawValue;

use super::values::ValueEntry;

/// Eine Grenze; `exclusive`: der Wert selbst ist schon ungültig (`> 0` statt `>= 0`).
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
pub struct Limit {
    pub value: f64,
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub exclusive: bool,
}

/// Einheit und zulässiger Bereich eines Zahlenfelds; jede Angabe nur, wenn sie bekannt ist.
#[derive(Clone, Debug, Default, PartialEq, Serialize)]
pub struct ValueMeta {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unit: Option<&'static str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub min: Option<Limit>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub max: Option<Limit>,
}

/// Grenzen, die vom Stand der Daten abhängen: Zahl der Hub-Stufen und halbe Hub-Breite des schmalsten Bioms.
#[derive(Default)]
struct Context {
    hub_levels: Option<usize>,
    half_hub: Option<f64>,
}

/// Hängt jedem Zahlenfeld (auch Listen von Zahlen) seine Metadaten an; `base` sind die Basis-Dateien der Ansicht,
/// `root` der Checkout (Biome).
pub(super) fn annotate(entries: &mut [ValueEntry], base: &BTreeMap<String, Box<RawValue>>, root: &Path) {
    let context = Context {
        hub_levels: base
            .get("hub")
            .and_then(|raw| hub_levels(raw.get()))
            .map(|n| n.max(listed_levels(entries))),
        half_hub: half_hub(&root.join("data").join("biomes")),
    };
    for entry in entries {
        let value = match entry.base.get() {
            "null" => entry.override_value.as_deref().map_or("null", RawValue::get),
            text => text,
        };
        if !numeric(value) {
            continue;
        }
        let (min, max) = bounds(&entry.file, &entry.path, &context);
        let meta = ValueMeta {
            unit: unit_of(&entry.path),
            min,
            max,
        };
        entry.meta = (meta != ValueMeta::default()).then_some(meta);
    }
}

/// Eine Zahl oder eine Liste von Zahlen.
fn numeric(text: &str) -> bool {
    match serde_json::from_str::<Value>(text) {
        Ok(Value::Number(_)) => true,
        Ok(Value::Array(items)) => !items.is_empty() && items.iter().all(Value::is_number),
        _ => false,
    }
}

/// Einheit nach dem Feldnamen; Materialien nur unter `cost` und `gate`.
fn unit_of(path: &[String]) -> Option<&'static str> {
    let leaf = path.last()?.as_str();
    let parent = path.len().checked_sub(2).map(|i| path[i].as_str());
    if matches!(parent, Some("cost" | "gate"))
        && let Some(material) = material(leaf)
    {
        return Some(material);
    }
    let exact = match leaf {
        "gold" | "startGold" | "maxGold" | "rewardGold" | "chestGold" | "treeGold" | "stealGold" => "Gold",
        "hp" | "hpBonus" => "HP",
        "everyNights" => "Nächte",
        "everyVisits" => "Besuche",
        "days" | "stayDays" | "everyDays" | "everyDaysWithTavern" => "Tage",
        _ => "",
    };
    if !exact.is_empty() {
        return Some(exact);
    }
    let ends = |suffix: &str| leaf.ends_with(suffix);
    if ends("Units") {
        Some("Units")
    } else if ends("Seconds") || leaf == "seconds" {
        Some("Sekunden")
    } else if ends("Factor") || ends("Multiplier") || leaf == "factor" {
        Some("Faktor")
    } else if ends("Share") || leaf == "share" {
        Some("Anteil")
    } else {
        None
    }
}

fn material(leaf: &str) -> Option<&'static str> {
    Some(match leaf {
        "gold" => "Gold",
        "wood" => "Holz",
        "stone" => "Stein",
        "copper" => "Kupfer",
        "iron" => "Eisen",
        "crystal" => "Kristall",
        _ => return None,
    })
}

const fn from(value: f64) -> Option<Limit> {
    Some(Limit {
        value,
        exclusive: false,
    })
}

const fn beyond(value: f64) -> Option<Limit> {
    Some(Limit { value, exclusive: true })
}

/// Die Grenzen der Engine-Prüfung: `waves.json` (Zuschläge), Events und Hub-Plätze.
fn bounds(file: &str, path: &[String], context: &Context) -> (Option<Limit>, Option<Limit>) {
    let path: Vec<&str> = path.iter().map(String::as_str).collect();
    match (file, path.as_slice()) {
        ("waves", ["perExtraPlayer" | "bossHpPerExtraPlayer"]) => (from(0.0), None),
        ("events" | "welt-events", ["events", id, field]) => (event_min(id, field), None),
        ("hub", ["sites" | "islandSites", _, "hubLevel"]) => match context.hub_levels {
            Some(n) => (from(1.0), from(n as f64)),
            None => (None, None),
        },
        ("hub", ["sites" | "islandSites", _, "offsetUnits"]) => match context.half_hub {
            Some(half) => (beyond(-half), beyond(half)),
            None => (None, None),
        },
        _ => (None, None),
    }
}

/// Untergrenze eines Event-Felds (`check_night_events`).
fn event_min(id: &str, field: &str) -> Option<Limit> {
    match (id, field) {
        (_, "everyNights" | "everyVisits") | ("fullMoon", "wolfShare" | "rewardGold") => from(0.0),
        ("merchantRaid", "rewardMaterial") => from(0.0),
        ("bloodMoon", "damageFactor" | "dropFactor")
        | ("raid", "share" | "speedFactor")
        | ("sandstorm", "speedFactor" | "rangeFactor")
        | ("fog", "rangeFactor") => beyond(0.0),
        _ => None,
    }
}

/// Zahl der Hub-Stufen in der Basis `hub`.
fn hub_levels(raw: &str) -> Option<usize> {
    let hub: Value = serde_json::from_str(raw).ok()?;
    let n = hub.get("levels")?.as_array()?.len();
    (n > 0).then_some(n)
}

/// Zahl der Hub-Stufen in den Feldern der Ansicht: auch Stufen, die erst ein Override der Welt anfügt.
fn listed_levels(entries: &[ValueEntry]) -> usize {
    entries
        .iter()
        .filter(|e| e.file == "hub" && e.path.len() > 1 && e.path[0] == "levels")
        .map(|e| &e.path[1])
        .collect::<BTreeSet<_>>()
        .len()
}

/// Halbe `hubWidthUnits` des schmalsten Bioms unter `dir`.
fn half_hub(dir: &Path) -> Option<f64> {
    std::fs::read_dir(dir)
        .ok()?
        .filter_map(Result::ok)
        .map(|file| file.path())
        .filter(|path| path.extension().is_some_and(|e| e == "json"))
        .filter_map(|path| {
            let biome: Value = serde_json::from_slice(&std::fs::read(path).ok()?).ok()?;
            biome.get("hubWidthUnits")?.as_f64()
        })
        .reduce(f64::min)
        .map(|width| width / 2.0)
}
