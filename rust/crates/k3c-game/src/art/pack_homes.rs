//! Welche Quellgruppe und welche Welt ihre Stücke in welchem Paket trägt (`data/painted-packs.json`).

use std::collections::BTreeMap;

use k3c_platform::log;
use serde::Deserialize;

/// Daten: welche Quellgruppe zu welchen Ebenen gehört.
const HOMES: &str = "painted-packs.json";

#[derive(Debug, Default, Deserialize)]
pub struct Homes {
    /// Quellgruppe → Ebenen, deren Paket ihre Stücke trägt
    pub groups: BTreeMap<String, Vec<String>>,
    /// Welt → Stücke, die nur ihr Paket trägt (mit Bindestrich am Ende alle, die so beginnen)
    pub worlds: BTreeMap<String, Vec<String>>,
    /// Ebene → Stücke einer Welt und ersetzbare Bauten, die nur ihr Paket trägt, weil sie anderswo nie vorkommen (Schreibweise wie
    /// `worlds`)
    #[serde(default)]
    pub levels: BTreeMap<String, Vec<String>>,
    /// Welt → Anfang gemeinsamer Namen → Anfang ihrer eigenen Bilder dafür (`pack_dress.rs`)
    #[serde(default)]
    pub dress: BTreeMap<String, BTreeMap<String, String>>,
    /// Stück → Bewegungen, die gemalt sind, die das Spiel aber nirgends zeigt; sie laden nicht
    pub unseen: BTreeMap<String, Vec<String>>,
    /// Zielgruppe → Stücke, die das Spiel beim Start verlangt (`complete.rs`)
    #[serde(default)]
    pub pieces: BTreeMap<String, Vec<String>>,
    /// Quellgruppen, die mit Absicht gemeinsam sind (nur zur Prüfung)
    #[cfg(test)]
    pub shared: std::collections::BTreeSet<String>,
}

impl Homes {
    /// Ob das Spiel die Bewegung `anim` des Stücks `id` zeigt.
    pub fn shows(&self, id: &str, anim: &str) -> bool {
        !self.unseen.get(id).is_some_and(|l| l.iter().any(|a| a == anim))
    }

    /// Ob das Stück `id` einer Welt oder ein ersetzbares in der Ebene `level` vorkommen kann; ohne Eintrag überall.
    pub fn lives_in(&self, id: &str, level: &str) -> bool {
        let names = |n: &String| n == id || (n.ends_with('-') && id.starts_with(n.as_str()));
        let mut bound = self.levels.iter().filter(|(_, l)| l.iter().any(names)).peekable();
        bound.peek().is_none() || bound.any(|(l, _)| l == level)
    }

    /// Ohne die Datei bleiben alle Stücke, wo ihre Zielgruppe sie hinlegt.
    pub fn load() -> Homes {
        let text = super::datafile::read(HOMES);
        let homes = text.and_then(|t| serde_json::from_slice(&t).map_err(|e| format!("data/{HOMES}: {e}")));
        homes.unwrap_or_else(|e| {
            log::warn("🤒 Zuordnung der gemalten Gruppen fehlt", &[("err", &e)]);
            Homes::default()
        })
    }
}
