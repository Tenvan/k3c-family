//! Arten je Welt (Port von `catalog.go`, SI7.1): Wetter, Reittier und Einsiedler stehen in der Welt-Datei im Objekt
//! `features` (docs/rules/welten.md § 2 und 3), die gültigen IDs in den drei Katalog-Dateien. Ein Feld fehlt, wenn die
//! Welt die Art nicht hat; die Auswahl „keins“ entfernt es. Fracht, Koop und Fest bleiben unangetastet.

use std::collections::BTreeMap;

use serde::Serialize;
use serde_json::value::RawValue;

use super::edit::{CreateView, ERR_STORY_TOOL, HEADER_KEYS};
use super::overrides::{given, write_atomic, write_lock};
use super::patch::{Span, remove_key, set_key, value_span};
use super::values::{object_items, parse_entries};
use super::{Editor, STANDARD_ID, check_id};
use crate::kitx::go_quote;

/// Eine Art: Katalog-Datei und die Liste mit `id`-Einträgen (`None`: die Schlüssel der obersten Ebene mit Objekt-Wert,
/// so die Wetter-Datei).
struct CatalogPick {
    key: &'static str,
    file: &'static str,
    list: Option<&'static str>,
    /// Meldung, wenn die Welt `standard` die Art nicht haben darf.
    standard_error: Option<&'static str>,
}

/// Die Arten, nach Schlüssel sortiert.
const PICKS: [CatalogPick; 3] = [
    CatalogPick {
        key: "hermit",
        file: "data/hermits.json",
        list: Some("hermits"),
        standard_error: Some("die Welt standard hat keinen Einsiedler"),
    },
    CatalogPick {
        key: "mount",
        file: "data/mounts.json",
        list: Some("mounts"),
        standard_error: Some("die Welt standard hat kein Welt-Reittier"),
    },
    CatalogPick {
        key: "weather",
        file: "data/weather.json",
        list: None,
        standard_error: None,
    },
];

fn pick(key: &str) -> Option<&'static CatalogPick> {
    PICKS.iter().find(|p| p.key == key)
}

/// Felder der Katalog-Dateien, die keine Art sind.
const RESERVED: [&str; 2] = ["version", "notes"];

/// Das Objekt der Welt-Datei mit den Funktionen der Welt.
const FEATURES: &str = "features";

/// Antwort für die Auswahl je Welt: Werte je Art (leer = keins) und die gültigen IDs je Art.
#[derive(Clone, Debug, Default, Serialize)]
pub struct PicksView {
    pub values: BTreeMap<String, String>,
    pub options: BTreeMap<String, Vec<String>>,
    pub error: String,
}

/// Der Text eines Felds in `features`; "" ohne Feld. Ein nicht lesbares Objekt ist ein Fehler und nie „keins“.
fn feature_of(raw: &[u8], key: &str) -> Result<String, String> {
    let fail = |e: String| format!("{FEATURES}: {e}");
    let Some(block) = value_span(raw, Span::whole(raw), FEATURES)? else {
        return Ok(String::new());
    };
    let Some(at) = value_span(raw, block, key).map_err(fail)? else {
        return Ok(String::new());
    };
    let text = serde_json::from_slice::<Option<String>>(&raw[at.from..at.to]).map_err(|e| fail(e.to_string()))?;
    Ok(text.unwrap_or_default())
}

/// Die Welt-Datei `raw` mit der Art `key` auf `value`; "" entfernt das Feld, ein dann leeres `features` ebenso. Alles
/// andere bleibt byte-gleich.
fn with_feature(raw: &[u8], key: &str, value: &str) -> Result<Vec<u8>, String> {
    if feature_of(raw, key)? == value {
        return Ok(raw.to_vec());
    }
    let whole = Span::whole(raw);
    let block = value_span(raw, whole, FEATURES)?;
    let others = match block {
        Some(b) => parse_entries(&raw[b.from..b.to]).map_err(|e| format!("{FEATURES}: {e}"))?,
        None => Vec::new(),
    };
    let others = others.iter().filter(|(k, _)| k != key).count();
    match (block, others) {
        (Some(b), 0) if value.is_empty() => Ok(remove_key(raw, b, FEATURES)),
        (Some(b), _) if value.is_empty() => match value_span(raw, b, key)? {
            Some(at) => Ok(remove_key(raw, at, key)),
            None => Ok(raw.to_vec()),
        },
        (Some(b), 1..) => set_key(raw, b, key, go_quote(value).as_bytes()),
        _ => {
            let text = format!("{{ {}: {} }}", go_quote(key), go_quote(value));
            set_key(raw, whole, FEATURES, text.as_bytes())
        }
    }
}

/// Wert einer Art aus dem Patch: Text oder `null` (= keins, entfernt den Eintrag).
fn pick_value(value: &str) -> Result<String, String> {
    if !given(value) {
        return Ok(String::new());
    }
    serde_json::from_str(value).map_err(|_| "Katalog-ID als Text oder null".to_owned())
}

/// Prüft die Schlüssel eines `world_set`-Patches: Arten, Kopf-Felder und `islands`; `story` gehört zu
/// `world_story_set`.
pub(super) fn check_patch_keys(patch: &BTreeMap<String, Box<RawValue>>) -> Result<(), String> {
    for key in patch.keys() {
        if key == "story" {
            return Err(ERR_STORY_TOOL.to_owned());
        }
        if pick(key).is_none() && !HEADER_KEYS.contains(&key.as_str()) && key != "islands" {
            return Err(format!(
                "unbekanntes Feld {key:?} im patch (erlaubt: {}, islands, weather, mount, hermit)",
                HEADER_KEYS.join(", ")
            ));
        }
    }
    Ok(())
}

impl Editor {
    fn catalog_text(&self, file: &str) -> Result<String, String> {
        let path = self.root.join(file);
        std::fs::read_to_string(&path).map_err(|e| format!("open {}: {e}", path.display()))
    }

    /// Die gültigen IDs der Art in der Reihenfolge der Datei.
    fn catalog_ids(&self, p: &CatalogPick) -> Result<Vec<String>, String> {
        #[derive(serde::Deserialize)]
        struct Item {
            #[serde(default)]
            id: String,
        }
        let raw = self.catalog_text(p.file)?;
        let Some(list) = p.list else {
            let kinds = object_items(&raw).into_iter();
            let kinds = kinds.filter(|(k, v)| !RESERVED.contains(&k.as_str()) && v.get().starts_with('{'));
            return Ok(kinds.map(|(k, _)| k).collect());
        };
        let top = parse_entries(raw.as_bytes()).map_err(|e| format!("{}: {e}", p.file))?;
        let found = top.into_iter().rfind(|(k, _)| k == list);
        let text = found.map_or("", |(_, v)| v.get());
        let items = serde_json::from_str::<Option<Vec<Item>>>(text).map_err(|e| format!("{} › {list}: {e}", p.file))?;
        Ok(items.unwrap_or_default().into_iter().map(|i| i.id).collect())
    }

    /// Die Arten der Welt `id` (weather, mount, hermit); fehlt eine, steht dort "".
    pub fn picks(&self, id: &str) -> Result<BTreeMap<String, String>, String> {
        check_id(id)?;
        let raw = self.read(id)?;
        PICKS
            .iter()
            .map(|p| Ok((p.key.to_owned(), feature_of(&raw, p.key)?)))
            .collect()
    }

    /// Setzt die Art `key` der Welt `id` auf die Katalog-ID `value`; "" entfernt das Feld. Die ID muss im Katalog
    /// stehen, die Welt muss es geben. Geschrieben wird nur `features` der Welt-Datei.
    pub fn set_pick(&self, id: &str, key: &str, value: &str) -> Result<(), String> {
        self.check_pick(id, key, value)?;
        let _guard = write_lock();
        let raw = self.read(id)?;
        let out = with_feature(&raw, key, value)?;
        if out == raw {
            return Ok(());
        }
        write_atomic(&self.file(id), &out, &self.log)
    }

    /// Prüft Art, Welt und ID, ohne etwas zu schreiben.
    fn check_pick(&self, id: &str, key: &str, value: &str) -> Result<(), String> {
        let Some(p) = pick(key) else {
            let known: Vec<&str> = PICKS.iter().map(|p| p.key).collect();
            return Err(format!("unbekannte Art {key:?} (erlaubt: {})", known.join(", ")));
        };
        check_id(id)?;
        if !self.file(id).exists() {
            return Err(format!("welt {id:?} gibt es nicht"));
        }
        if value.is_empty() {
            return Ok(());
        }
        if let Some(error) = p.standard_error.filter(|_| id == STANDARD_ID) {
            return Err(error.to_owned());
        }
        let ids = self.catalog_ids(p)?;
        if !ids.iter().any(|known| known == value) {
            return Err(format!(
                "unbekannte ID {value:?} für {key} (gültig: {})",
                ids.join(", ")
            ));
        }
        Ok(())
    }

    /// Setzt die Arten des Patches in der Welt-Datei `raw`; eine ungültige ID lehnt den ganzen Patch ab.
    pub(super) fn apply_picks(
        &self,
        id: &str,
        raw: &[u8],
        patch: &BTreeMap<String, Box<RawValue>>,
    ) -> Result<Vec<u8>, String> {
        let mut out = raw.to_vec();
        for (key, raw) in patch.iter().filter(|(k, _)| pick(k).is_some()) {
            let value = pick_value(raw.get()).map_err(|e| format!("{key}: {e}"))?;
            self.check_pick(id, key, &value)?;
            out = with_feature(&out, key, &value)?;
        }
        Ok(out)
    }

    /// Werte und Optionen der Arten für die Oberfläche (Binding `WorldPicks`).
    pub fn picks_view(&self, id: &str) -> PicksView {
        let mut view = PicksView::default();
        match self.picks(id) {
            Ok(values) => view.values = values,
            Err(e) => {
                view.error = e;
                return view;
            }
        }
        for p in &PICKS {
            if id == STANDARD_ID && p.standard_error.is_some() {
                view.options.insert(p.key.to_owned(), Vec::new());
                continue;
            }
            match self.catalog_ids(p) {
                Ok(ids) => view.options.insert(p.key.to_owned(), ids),
                Err(e) => {
                    view.error = e;
                    return view;
                }
            };
        }
        view
    }

    /// Setzt eine Art der Welt und antwortet wie die anderen Änderungen (Binding `WorldSetPick`).
    pub fn set_pick_view(&self, id: &str, key: &str, value: &str) -> CreateView {
        CreateView {
            id: id.to_owned(),
            warnings: None,
            error: self.set_pick(id, key, value).err().unwrap_or_default(),
        }
    }
}

#[cfg(test)]
#[path = "catalog_tests.rs"]
mod tests;
