//! Namen und Zwecke der Gebäude aus `data/building-texts.json` (B-1432), deutsch und englisch: eine Quelle für Schilder,
//! Tafel (`hud/board*.rs`), Meldungen und Vorschau.

use std::collections::BTreeMap;
use std::sync::OnceLock;

use k3c_data::Source;
use serde::Deserialize;

use super::words::Lang;

const FILE: &str = "building-texts.json";

/// Ein Text in beiden Sprachen.
#[derive(Debug, Clone, Default, PartialEq, Deserialize)]
pub struct Both {
    pub de: String,
    pub en: String,
}

impl Both {
    pub fn of(&self, lang: Lang) -> &str {
        match lang {
            Lang::De => &self.de,
            Lang::En => &self.en,
        }
    }
}

/// Texte eines Gebäudes.
#[derive(Debug, Clone, Default, PartialEq, Deserialize)]
pub struct BuildingText {
    pub name: Both,
    /// Wozu es da ist, höchstens zwei Zeilen auf der Tafel
    pub purpose: Both,
    /// Was der Bau bringt; `{n}` = Wert aus den Daten
    pub gain: Both,
}

#[derive(Debug, Default, Deserialize)]
pub struct BuildingTexts {
    pub buildings: BTreeMap<String, BuildingText>,
    /// die Burg je Hub-Stufe
    pub castle: Vec<Both>,
    /// Namen der Reittiere nach ihrer Kennung in `mounts.json`
    pub mounts: BTreeMap<String, Both>,
}

/// Die Texte, einmal gelesen; ein Lesefehler lässt sie leer (die Anzeige nennt dann die Art).
pub fn building_texts() -> &'static BuildingTexts {
    static TEXTS: OnceLock<BuildingTexts> = OnceLock::new();
    TEXTS.get_or_init(|| {
        let raw = Source::from_env().read(FILE).map_err(|e| e.to_string());
        raw.and_then(|s| serde_json::from_str(&s).map_err(|e| e.to_string()))
            .unwrap_or_else(|e| {
                k3c_platform::log::error("💥 Gebäude-Texte nicht lesbar", &[("datei", &FILE), ("err", &e)]);
                BuildingTexts::default()
            })
    })
}

/// Die Texte der Platzart `kind`.
pub fn text_of(kind: &str) -> Option<&'static BuildingText> {
    building_texts().buildings.get(kind)
}

/// Name der Platzart; unbekannte heißen wie ihre Kennung.
pub fn site_name(lang: Lang, kind: &str) -> &str {
    text_of(kind).map_or(kind, |t| t.name.of(lang))
}

/// Name des Reittiers `id`; unbekannte heißen wie ihre Kennung.
pub fn mount_name(lang: Lang, id: &str) -> &str {
    building_texts().mounts.get(id).map_or(id, |n| n.of(lang))
}

/// Name der Burg je Hub-Stufe, nach dem Material, mit dem sie steht (B-1546).
pub fn castle_name(lang: Lang, level: i64) -> &'static str {
    let names = &building_texts().castle;
    let last = names.len().saturating_sub(1);
    let i = usize::try_from(level - 1).unwrap_or(0).min(last);
    names.get(i).map_or("", |n| n.of(lang))
}
