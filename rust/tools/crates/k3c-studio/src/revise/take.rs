//! Übernehmen aus Vorbildern (B-1299): das Modell nennt nur Asset, Teil und wahlweise ein Material; kopiert wird
//! unverändert, als neues Teil am gewählten oder ersten Teil.

use serde::Deserialize;
use serde_json::{Value, json};

use super::change::{Auftrag, fehler, teile_von};
use crate::review::Fehler;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Uebernahme {
    asset: String,
    teil: String,
    #[serde(default)]
    material: String,
}

/// Teil und Material sind fest vorgegeben (leeres Material = ganzes Teil); ohne Vorbild nichts.
pub fn schema(auftrag: &Auftrag<'_>, erlaubt: bool) -> Value {
    // Ein leeres `enum` lehnt die Laufzeit ab.
    if auftrag.vorbilder.is_empty() || !erlaubt {
        return json!({"type": "array", "maxItems": 0, "items": {"type": "string"}});
    }
    let alle = || auftrag.vorbilder.iter().flat_map(|(_, spec)| teile_von(spec));
    let ids: Vec<&str> = auftrag.vorbilder.iter().map(|(id, _)| id.as_str()).collect();
    let mut teile: Vec<&str> = alle().filter_map(|t| t["id"].as_str()).collect();
    let mut materialien: Vec<&str> = alle()
        .flat_map(|t| t["lagen"].as_array().into_iter().flatten())
        .filter_map(|l| l["material"].as_str())
        .chain([""])
        .collect();
    for liste in [&mut teile, &mut materialien] {
        liste.sort_unstable();
        liste.dedup();
    }
    json!({"type": "array", "maxItems": 3, "items": {"type": "object", "additionalProperties": false,
        "required": ["asset", "teil", "material"], "properties": {
            "asset": {"type": "string", "enum": ids}, "teil": {"type": "string", "enum": teile},
            "material": {"type": "string", "enum": materialien}}}})
}

/// IDs, die ein neues Teil nicht tragen darf.
fn belegt(spec: &Value) -> Vec<String> {
    let zusaetze = spec["stufen"]
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|s| s["zusaetze"].as_array().into_iter().flatten());
    teile_von(spec)
        .chain(zusaetze)
        .filter_map(|t| t["id"].as_str().map(str::to_string))
        .collect()
}

/// `basis`, sonst `basis-2`, `basis-3` …
pub fn frei(basis: &str, belegt: &[String]) -> String {
    let mut id = basis.to_string();
    let mut n = 2;
    while belegt.contains(&id) {
        id = format!("{basis}-{n}");
        n += 1;
    }
    id
}

/// Das genannte Teil des Vorbilds, auf Wunsch nur dessen Lagen eines Materials.
fn quelle(auftrag: &Auftrag<'_>, u: &Uebernahme) -> Result<Value, Fehler> {
    let feld = format!("uebernehmen.{}.{}", u.asset, u.teil);
    let (_, spec) = auftrag
        .vorbilder
        .iter()
        .find(|(id, _)| *id == u.asset)
        .ok_or_else(|| fehler(&feld, "asset-unbekannt", format!("„{}“ ist kein Vorbild", u.asset)))?;
    let mut teil = teile_von(spec)
        .find(|t| t["id"] == u.teil.as_str())
        .ok_or_else(|| fehler(&feld, "teil-unbekannt", format!("Teil „{}“ gibt es dort nicht", u.teil)))?
        .clone();
    if !u.material.is_empty() {
        let lagen: Vec<Value> = teil["lagen"]
            .as_array()
            .into_iter()
            .flatten()
            .filter(|l| l["material"] == u.material.as_str())
            .cloned()
            .collect();
        if lagen.is_empty() {
            let text = format!("Keine Lage aus „{}“", u.material);
            return Err(fehler(&feld, "material-unbekannt", text));
        }
        teil["lagen"] = lagen.into();
    }
    Ok(teil)
}

/// Die genannten Teile als neue Teile, dazu je Übernahme eine Zeile für die Anzeige.
pub fn neue_teile(auftrag: &Auftrag<'_>, liste: &[Uebernahme]) -> Result<(Vec<Value>, Vec<String>), Fehler> {
    let mut ids = belegt(auftrag.spec);
    let eltern = if auftrag.teil.is_empty() {
        teile_von(auftrag.spec)
            .next()
            .and_then(|t| t["id"].as_str())
            .unwrap_or_default()
    } else {
        auftrag.teil
    };
    let mut teile = Vec::new();
    let mut zeilen = Vec::new();
    for u in liste {
        let mut neu = quelle(auftrag, u)?;
        let basis = if u.material.is_empty() {
            zeilen.push(format!("Teil {} aus @{}", u.teil, u.asset));
            u.teil.clone()
        } else {
            zeilen.push(format!("Lagen {} aus @{}/{}", u.material, u.asset, u.teil));
            format!("{}-{}", u.teil, u.material)
        };
        let id = frei(&basis, &ids);
        ids.push(id.clone());
        neu["id"] = json!(id);
        neu["eltern"] = json!(eltern);
        teile.push(neu);
    }
    Ok((teile, zeilen))
}
