//! Was das Modell sieht und was seine Antwort ändern darf (B-1298). Die Antwort ist nicht vertrauenswürdig: nur
//! Materialtausch und Töne an benannten Teilen; den Patch baut dieses Modul, nie das Modell.

use std::collections::BTreeMap;

use serde::Deserialize;
use serde_json::{Map, Value, json};

use super::take::{self, Uebernahme};
use crate::review::Fehler;

pub const SYSTEM: &str = "Du änderst die Farben eines Papierschnitt-Assets. Antworte nur mit JSON. \"material\" tauscht \
    in einem Teil ein Material (von) gegen ein anderes (nach). \"ton\" setzt für ein Material eines Teils den Ton. \
    Ändere nur, was der Auftrag verlangt; alle anderen Teile und Materialien bleiben. Nenne jedes betroffene Teil \
    einzeln. \
    \"uebernehmen\" kopiert aus einem Vorbild ein Teil (material leer) oder nur dessen Lagen eines Materials.";

const TOENE: [&str; 3] = ["licht", "basis", "schatten"];
/// Mehr passt nicht sicher in das Kontextfenster der Läufe (`-c 8192`).
const MAX_PROMPT: usize = 18_000;

pub(super) fn fehler(feld: impl Into<String>, regel: &str, text: impl Into<String>) -> Fehler {
    Fehler {
        feld: feld.into(),
        regel: regel.to_string(),
        text: text.into(),
    }
}

fn teile(spec: &Value) -> impl Iterator<Item = (&str, &Vec<Value>)> {
    spec["teile"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|t| Some((t["id"].as_str()?, t["lagen"].as_array()?)))
}

pub(super) fn teile_von(spec: &Value) -> impl Iterator<Item = &Value> {
    spec["teile"].as_array().into_iter().flatten()
}

/// Wie bei den Tönen: ohne eines dieser Wörter kopiert das kleine Modell sonst ungefragt Teile eines Vorbilds.
fn will_uebernehmen(auftrag: &str) -> bool {
    let auftrag = auftrag.to_lowercase();
    [
        "übernimm",
        "übernehm",
        "ausseh",
        "ähnlich",
        "detail",
        "lagen",
        "das teil",
    ]
    .iter()
    .any(|wort| auftrag.contains(wort))
}

/// Wörter, mit denen ein Auftrag nach Helligkeit fragt. Ohne sie verstellt das kleine Modell Töne ungefragt.
const TON_WOERTER: [&str; 6] = ["hell", "dunk", "ton", "töne", "schatten", "licht"];

fn will_ton(auftrag: &str) -> bool {
    let auftrag = auftrag.to_lowercase();
    auftrag
        .split(|c: char| !c.is_alphabetic())
        .any(|wort| TON_WOERTER.iter().any(|t| wort.starts_with(t) || wort.ends_with(t)))
}

/// `- teil: material (Zahl der Lagen), …` je Teil; mit `nur` nur dieses Teil.
fn beschreibe(spec: &Value, nur: &str) -> String {
    let mut zeilen = Vec::new();
    for (id, lagen) in teile(spec).filter(|(id, _)| nur.is_empty() || *id == nur) {
        let mut zahl: Vec<(&str, usize)> = Vec::new();
        for material in lagen.iter().filter_map(|l| l["material"].as_str()) {
            match zahl.iter_mut().find(|(m, _)| *m == material) {
                Some((_, n)) => *n += 1,
                None => zahl.push((material, 1)),
            }
        }
        let liste: Vec<String> = zahl.iter().map(|(m, n)| format!("{m} ({n})")).collect();
        zeilen.push(format!("- {id}: {}", liste.join(", ")));
    }
    zeilen.join("\n")
}

/// Ein Auftrag an das Modell.
pub struct Auftrag<'a> {
    pub id: &'a str,
    pub spec: &'a Value,
    pub stil: &'a Value,
    /// Begrenzt den Auftrag auf ein Teil; leer = ganzes Asset.
    pub teil: &'a str,
    pub text: &'a str,
    /// Andere Assets, nur zum Ansehen.
    pub vorbilder: &'a [(String, Value)],
    /// Warum die letzte Antwort abgelehnt wurde.
    pub hinweis: &'a str,
}

impl Auftrag<'_> {
    pub fn prompt(&self) -> Result<String, Fehler> {
        let farben: Vec<String> = self.stil["materialien"]
            .as_object()
            .into_iter()
            .flatten()
            .filter(|(name, _)| !name.starts_with("biom"))
            .map(|(name, v)| format!("{name} {}", v["basis"].as_str().unwrap_or_default()))
            .collect();
        let mut out = format!(
            "Materialien (Name und Farbe): {}\n\nAsset \"{}\": {}\nTeile mit Materialien (Zahl der Lagen):\n{}\n",
            farben.join(", "),
            self.id,
            self.spec["beschreibung"].as_str().unwrap_or_default(),
            beschreibe(self.spec, self.teil)
        );
        for (id, spec) in self.vorbilder {
            out += &format!(
                "\nVorbild \"{id}\" (nur ansehen, nicht ändern):\n{}\n",
                beschreibe(spec, "")
            );
        }
        if !self.teil.is_empty() {
            out += &format!("\nÄndere nur das Teil {}.\n", self.teil);
        }
        if !self.hinweis.is_empty() {
            out += &format!("\nDeine letzte Antwort wurde abgelehnt: {}\n", self.hinweis);
        }
        out += &format!("\nAuftrag: {}", self.text);
        if out.len() > MAX_PROMPT {
            return Err(fehler(
                "teile",
                "zu-gross",
                "Asset zu groß für das Modell: ein Teil wählen",
            ));
        }
        Ok(out)
    }

    /// JSON-Schema der Antwort: Teile und Materialien sind fest vorgegeben.
    pub fn schema(&self) -> String {
        let ids: Vec<&str> = teile(self.spec)
            .map(|(id, _)| id)
            .filter(|id| self.teil.is_empty() || *id == self.teil)
            .collect();
        let materialien: Vec<&String> = self.stil["materialien"]
            .as_object()
            .into_iter()
            .flatten()
            .map(|(k, _)| k)
            .collect();
        let teil = json!({"type": "string", "enum": ids});
        let material = json!({"type": "string", "enum": materialien});
        let toene = if will_ton(self.text) { 24 } else { 0 };
        let liste = |max: u32, props: Value| {
            let pflicht: Vec<String> = props
                .as_object()
                .into_iter()
                .flatten()
                .map(|(k, _)| k.clone())
                .collect();
            json!({"type": "array", "maxItems": max, "items":
                {"type": "object", "properties": props, "required": pflicht, "additionalProperties": false}})
        };
        let mut schema = json!({"type": "object", "additionalProperties": false, "required": ["material", "ton"], "properties": {
            "material": liste(24, json!({"teil": teil, "von": material, "nach": material})),
            "ton": liste(toene, json!({"teil": teil, "material": material, "nach": {"type": "string", "enum": TOENE}})),
        }});
        if !self.vorbilder.is_empty() && will_uebernehmen(self.text) {
            schema["properties"]["uebernehmen"] = take::schema(self, true);
            schema["required"] = json!(["material", "ton", "uebernehmen"]);
        }
        schema.to_string()
    }
}

#[derive(Debug, Default, Deserialize)]
#[serde(deny_unknown_fields)]
struct Antwort {
    #[serde(default)]
    material: Vec<Tausch>,
    #[serde(default)]
    ton: Vec<Ton>,
    #[serde(default)]
    uebernehmen: Vec<Uebernahme>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Tausch {
    teil: String,
    von: String,
    nach: String,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Ton {
    teil: String,
    material: String,
    nach: String,
}

/// Erstes JSON-Objekt der Ausgabe (die Laufzeit hängt manchmal `[end of text]` an).
fn lies(raw: &str) -> Result<Antwort, Fehler> {
    let start = raw
        .find('{')
        .ok_or_else(|| fehler("antwort", "kein-json", "keine JSON-Antwort"))?;
    serde_json::Deserializer::from_str(&raw[start..])
        .into_iter::<Antwort>()
        .next()
        .and_then(Result::ok)
        .ok_or_else(|| {
            fehler(
                "antwort",
                "kein-json",
                "Antwort ist kein gültiges JSON in der verlangten Form",
            )
        })
}

/// Prüft die Antwort und baut daraus den Patch für `set`; `None`, wenn sich nichts ändert.
pub fn patch(auftrag: &Auftrag<'_>, raw: &str) -> Result<Option<String>, Fehler> {
    let antwort = lies(raw)?;
    let mut neu: BTreeMap<String, Vec<Value>> = BTreeMap::new();
    let alt: BTreeMap<&str, &Vec<Value>> = teile(auftrag.spec).collect();
    let pruefe = |teil: &str, material: &str| -> Result<(), Fehler> {
        if !alt.contains_key(teil) {
            return Err(fehler(
                format!("teile.{teil}"),
                "teil-unbekannt",
                format!("Teil „{teil}“ gibt es nicht"),
            ));
        }
        if !auftrag.teil.is_empty() && teil != auftrag.teil {
            let text = format!("Änderung außerhalb des gewählten Teils „{}“", auftrag.teil);
            return Err(fehler(format!("teile.{teil}"), "ausserhalb-auswahl", text));
        }
        if auftrag.stil["materialien"].get(material).is_none() {
            let text = format!("Material „{material}“ fehlt in der Stil-Datei");
            return Err(fehler(format!("teile.{teil}"), "material-unbekannt", text));
        }
        Ok(())
    };
    // Alle Tausche eines Teils gelten gegen den alten Stand, sonst hebt ein Hin-und-Her sich auf.
    for t in &antwort.material {
        pruefe(&t.teil, &t.nach)?;
        let Some(vorher) = alt.get(t.teil.as_str()) else {
            continue;
        };
        let lagen = neu.entry(t.teil.clone()).or_insert_with(|| (*vorher).clone());
        for (lage, vor) in lagen.iter_mut().zip(vorher.iter()) {
            if vor["material"] == t.von.as_str() {
                lage["material"] = json!(t.nach);
            }
        }
    }
    for t in antwort.ton.iter().filter(|_| will_ton(auftrag.text)) {
        pruefe(&t.teil, &t.material)?;
        if !TOENE.contains(&t.nach.as_str()) {
            return Err(fehler(
                format!("teile.{}", t.teil),
                "ton-unbekannt",
                format!("Ton „{}“ gibt es nicht", t.nach),
            ));
        }
        let Some(vorher) = alt.get(t.teil.as_str()) else {
            continue;
        };
        let lagen = neu.entry(t.teil.clone()).or_insert_with(|| (*vorher).clone());
        for lage in lagen.iter_mut().filter(|l| l["material"] == t.material.as_str()) {
            setze_ton(lage, &t.nach);
        }
    }
    neu.retain(|id, lagen| alt.get(id.as_str()).is_some_and(|a| *a != lagen));
    let (teile_neu, _) = take::neue_teile(auftrag, &antwort.uebernehmen)?;
    Ok(als_patch(auftrag.spec, neu, teile_neu))
}

/// Geänderte Lagen als Merge-Patch; neue Teile kennt er nur als ganze Liste.
fn als_patch(spec: &Value, neu: BTreeMap<String, Vec<Value>>, teile_neu: Vec<Value>) -> Option<String> {
    if !teile_neu.is_empty() {
        let alle: Vec<Value> = teile_von(spec)
            .map(|t| {
                let mut t = t.clone();
                if let Some(lagen) = t["id"].as_str().and_then(|id| neu.get(id)) {
                    t["lagen"] = json!(lagen);
                }
                t
            })
            .chain(teile_neu)
            .collect();
        return Some(json!({ "teile": alle }).to_string());
    }
    let geaendert: Map<String, Value> = neu
        .into_iter()
        .map(|(id, lagen)| (id, json!({ "lagen": lagen })))
        .collect();
    (!geaendert.is_empty()).then(|| json!({ "teile": geaendert }).to_string())
}

/// `basis` ist der Ton ohne Eintrag.
fn setze_ton(lage: &mut Value, ton: &str) {
    let Some(felder) = lage.as_object_mut() else { return };
    if ton == "basis" {
        felder.remove("ton");
    } else {
        felder.insert("ton".to_string(), json!(ton));
    }
}
