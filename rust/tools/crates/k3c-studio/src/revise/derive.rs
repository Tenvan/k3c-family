//! Variationen (B-1299): was das Modell für „ableiten“ antworten darf und was daraus wird. Formen erzeugt das Modell nie:
//! es tauscht Materialien und Töne oder nennt Teile eines Vorbilds, die das Backend unverändert kopiert.

use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};

use super::change::{self, Auftrag, fehler, teile_von as teile};
use super::take::{self, Uebernahme};
use crate::paperassets;
use crate::review::Fehler;

/// Was „ableiten“ erzeugt; `Edit` ist das Überarbeiten aus B-1298.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Art {
    #[default]
    Edit,
    /// Neues Asset als Kopie.
    Copy,
    /// Farbvariante im selben Asset.
    Variant,
    /// Ausbaustufe, nur Gebäude.
    Stage,
    /// Neue Figur als ganze Spec (B-1313).
    New,
    /// Das Asset komplett umbauen, ganze Spec (B-1313).
    Rewrite,
}

impl Art {
    /// Das Modell liefert die ganze Spec ([`super::whole`]).
    pub fn ganz(self) -> bool {
        matches!(self, Art::New | Art::Rewrite)
    }

    /// Schreibt ein neues Asset statt das bestehende.
    pub fn neues_asset(self) -> bool {
        matches!(self, Art::Copy | Art::New)
    }
}

pub const SYSTEM: &str = "Du leitest Variationen eines Papierschnitt-Assets ab. Antworte nur mit JSON. Jede Variation \
    hat einen kurzen deutschen Namen. \"material\" tauscht in einem Teil ein Material (von) gegen ein anderes (nach). \
    \"ton\" setzt den Ton eines Materials. \"uebernehmen\" kopiert aus einem Vorbild ein Teil (material leer) oder nur \
    dessen Lagen eines Materials. Die Variationen unterscheiden sich deutlich voneinander.";

#[derive(Debug, Clone)]
pub enum Inhalt {
    /// Ganze Spec des neuen Assets; die ID setzt [`spec_mit`].
    Kopie(String),
    Farben(Map<String, Value>),
    Stufe(Value),
}

#[derive(Debug, Clone)]
pub struct Entwurf {
    /// Vorgeschlagene ID.
    pub id: String,
    pub unterschiede: Vec<String>,
    pub inhalt: Inhalt,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Antwort {
    variationen: Vec<Roh>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Roh {
    name: String,
    #[serde(default)]
    material: Vec<Value>,
    #[serde(default)]
    ton: Vec<Value>,
    #[serde(default)]
    uebernehmen: Vec<Value>,
}

pub fn prompt(auftrag: &Auftrag<'_>, anzahl: u8) -> Result<String, Fehler> {
    Ok(format!(
        "{}\nErzeuge {anzahl} verschiedene Variationen.",
        auftrag.prompt()?
    ))
}

/// Kürzer als beim Überarbeiten: sonst reißt die Antwort bei drei Variationen ab.
const MAX_TAUSCH: u32 = 6;

/// Schema wie beim Überarbeiten, dazu Name und Übernahmen; was die Art nicht kann, hat `maxItems: 0`.
pub fn schema(auftrag: &Auftrag<'_>, art: Art, anzahl: u8) -> String {
    let basis: Value = serde_json::from_str(&auftrag.schema()).unwrap_or_default();
    let mut material = basis["properties"]["material"].clone();
    material["maxItems"] = json!(MAX_TAUSCH);
    let mut ton = basis["properties"]["ton"].clone();
    let toene = ton["maxItems"].as_u64().unwrap_or_default();
    ton["maxItems"] = json!(if art == Art::Copy {
        toene.min(u64::from(MAX_TAUSCH))
    } else {
        0
    });
    let eine = json!({"type": "object", "additionalProperties": false,
        "required": ["name", "material", "ton", "uebernehmen"], "properties": {
            "name": {"type": "string", "maxLength": 40}, "material": material, "ton": ton,
            "uebernehmen": take::schema(auftrag, art != Art::Variant)}});
    json!({"type": "object", "additionalProperties": false, "required": ["variationen"], "properties": {
        "variationen": {"type": "array", "minItems": anzahl, "maxItems": anzahl, "items": eine}}})
    .to_string()
}

/// Je Variation der Entwurf oder warum er verworfen ist.
pub fn lies(
    auftrag: &Auftrag<'_>,
    art: Art,
    anzahl: u8,
    alt: &str,
    raw: &str,
) -> Result<Vec<Result<Entwurf, Fehler>>, Fehler> {
    let kein_json = || {
        fehler(
            "antwort",
            "kein-json",
            "Antwort ist kein gültiges JSON in der verlangten Form",
        )
    };
    let start = raw.find('{').ok_or_else(kein_json)?;
    let antwort = serde_json::Deserializer::from_str(&raw[start..])
        .into_iter::<Antwort>()
        .next()
        .and_then(Result::ok)
        .ok_or_else(kein_json)?;
    Ok(antwort
        .variationen
        .iter()
        .take(usize::from(anzahl))
        .map(|roh| entwurf(auftrag, art, alt, roh))
        .collect())
}

fn entwurf(auftrag: &Auftrag<'_>, art: Art, alt: &str, roh: &Roh) -> Result<Entwurf, Fehler> {
    let leer = || fehler("variationen", "ohne-aenderung", "Variation ändert nichts");
    if art != Art::Copy && !roh.ton.is_empty() {
        return Err(fehler("ton", "art-ohne-ton", "Diese Art kennt nur Materialtausch"));
    }
    let name = name(&roh.name);
    let mut unterschiede = Vec::new();
    let inhalt = match art {
        Art::Variant => {
            if !roh.uebernehmen.is_empty() {
                return Err(fehler(
                    "uebernehmen",
                    "art-ohne-teile",
                    "Farbvarianten übernehmen keine Teile",
                ));
            }
            let tausch = tausch(auftrag, &roh.material, &mut unterschiede)?;
            if tausch.is_empty() {
                return Err(leer());
            }
            Inhalt::Farben(tausch)
        }
        Art::Stage => {
            let tausch = tausch(auftrag, &roh.material, &mut unterschiede)?;
            let (zusaetze, zeilen) = take::neue_teile(auftrag, &uebernahmen(&roh.uebernehmen)?)?;
            unterschiede.extend(zeilen);
            let mut stufe = Map::new();
            if !tausch.is_empty() {
                stufe.insert("tausch".into(), tausch.into());
            }
            if !zusaetze.is_empty() {
                stufe.insert("zusaetze".into(), zusaetze.into());
            }
            if stufe.is_empty() {
                return Err(leer());
            }
            Inhalt::Stufe(stufe.into())
        }
        _ => Inhalt::Kopie(kopie(auftrag, alt, roh, &mut unterschiede)?.ok_or_else(leer)?),
    };
    Ok(Entwurf {
        id: name,
        unterschiede,
        inhalt,
    })
}

/// Materialtausch über das ganze Asset (`von` → `nach`), wie `varianten` und `stufen` ihn kennen; ohne wirkungslose.
fn tausch(auftrag: &Auftrag<'_>, roh: &[Value], zeilen: &mut Vec<String>) -> Result<Map<String, Value>, Fehler> {
    let benutzt = |material: &str| {
        teile(auftrag.spec)
            .flat_map(|t| t["lagen"].as_array().into_iter().flatten())
            .any(|l| l["material"] == material)
    };
    let mut out = Map::new();
    for t in roh {
        let wert = |k: &str| t[k].as_str().unwrap_or_default();
        let (von, nach) = (wert("von"), wert("nach"));
        for material in [von, nach] {
            if auftrag.stil["materialien"].get(material).is_none() {
                let text = format!("Material „{material}“ fehlt in der Stil-Datei");
                return Err(fehler("material", "material-unbekannt", text));
            }
        }
        // Der erste Tausch je Material gilt, sonst zeigte die Zeile etwas anderes, als geschrieben wird.
        if von != nach && benutzt(von) && !out.contains_key(von) {
            out.insert(von.to_string(), json!(nach));
            zeilen.push(format!("{von} → {nach}"));
        }
    }
    Ok(out)
}

/// Was sich je Teil wirklich geändert hat, aus altem und neuem Stand.
fn unterschiede(alt: &Value, neu: &Value, zeilen: &mut Vec<String>) {
    let lagen = |t: &Value| t["lagen"].as_array().cloned().unwrap_or_default();
    for (vorher, nachher) in teile(alt).zip(teile(neu)) {
        let id = vorher["id"].as_str().unwrap_or_default();
        for (a, b) in lagen(vorher).iter().zip(lagen(nachher).iter()) {
            let wert = |l: &Value, k: &str| l[k].as_str().unwrap_or("basis").to_string();
            let zeile = if a["material"] != b["material"] {
                format!("{id}: {} → {}", wert(a, "material"), wert(b, "material"))
            } else if a["ton"] != b["ton"] {
                format!("{id}: {} {}", wert(b, "material"), wert(b, "ton"))
            } else {
                continue;
            };
            if !zeilen.contains(&zeile) {
                zeilen.push(zeile);
            }
        }
    }
}

fn uebernahmen(roh: &[Value]) -> Result<Vec<Uebernahme>, Fehler> {
    roh.iter()
        .map(|u| serde_json::from_value(u.clone()).map_err(|e| fehler("uebernehmen", "form", e.to_string())))
        .collect()
}

fn kopie(auftrag: &Auftrag<'_>, alt: &str, roh: &Roh, zeilen: &mut Vec<String>) -> Result<Option<String>, Fehler> {
    let aus = |e: paperassets::Error| fehler("spec", "patch", e.to_string());
    let wie_ueberarbeiten =
        json!({"material": roh.material, "ton": roh.ton, "uebernehmen": roh.uebernehmen}).to_string();
    let Some(patch) = change::patch(auftrag, &wie_ueberarbeiten)? else {
        return Ok(None);
    };
    let text = paperassets::neuer_text(alt, &patch).map_err(aus)?;
    let neu = serde_json::from_str(&text).map_err(|e| fehler("spec", "json", e.to_string()))?;
    unterschiede(auftrag.spec, &neu, zeilen);
    zeilen.extend(take::neue_teile(auftrag, &uebernahmen(&roh.uebernehmen)?)?.1);
    Ok(Some(text))
}

/// Ein Name als ID: a-z, 0-9, -, Anfang a-z.
pub fn name(text: &str) -> String {
    let mut out = String::new();
    for c in text.to_lowercase().chars() {
        match c {
            'a'..='z' | '0'..='9' => out.push(c),
            'ä' => out += "ae",
            'ö' => out += "oe",
            'ü' => out += "ue",
            'ß' => out += "ss",
            _ if !out.ends_with('-') => out.push('-'),
            _ => {}
        }
    }
    let kurz: String = out
        .trim_matches(|c: char| !c.is_ascii_lowercase())
        .chars()
        .take(30)
        .collect();
    let kurz = kurz.trim_end_matches('-');
    if kurz.is_empty() {
        "variation".to_string()
    } else {
        kurz.to_string()
    }
}

/// Die Spec, die „anlegen“ unter der ID `id` schreibt; `alt` ist die gespeicherte Spec des Ausgangs-Assets.
pub fn spec_mit(alt: &str, id: &str, inhalt: &Inhalt) -> Result<String, Fehler> {
    let aus = |e: paperassets::Error| fehler("spec", "patch", e.to_string());
    let spec: Value = serde_json::from_str(alt).map_err(|e| fehler("spec", "json", e.to_string()))?;
    let (basis, patch) = match inhalt {
        Inhalt::Kopie(text) => (text.as_str(), json!({ "id": id })),
        Inhalt::Farben(tausch) => {
            if spec["varianten"].get(id).is_some() {
                return Err(fehler("id", "id-vergeben", format!("Variante „{id}“ gibt es schon")));
            }
            (alt, json!({"varianten": {id: {"tausch": tausch}}}))
        }
        Inhalt::Stufe(stufe) => {
            let mut stufen = spec["stufen"].as_array().cloned().unwrap_or_default();
            stufen.push(stufe.clone());
            (alt, json!({ "stufen": stufen }))
        }
    };
    paperassets::neuer_text(basis, &patch.to_string()).map_err(aus)
}
