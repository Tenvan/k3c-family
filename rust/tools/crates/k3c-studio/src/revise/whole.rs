//! Ganze Specs vom Modell (B-1313): „neu“ erzeugt eine neue Figur, „komplett“ baut das Asset ganz um. Anders als beim
//! Überarbeiten darf das Modell hier Formen, Teile und Animationen schreiben; geprüft wird erst beim Rendern.

use serde::Deserialize;
use serde_json::{Value, json};

use super::change::{Auftrag, fehler};
use super::derive::{Art, Entwurf, Inhalt, name};
use crate::review::Fehler;

pub const SYSTEM: &str = "Du entwirfst Papierschnitt-Assets als ganze Spec im JSON-Format des Beispiels. Antworte nur \
    mit JSON. Behalte den Aufbau des Beispiels bei (rig, groesse, teile mit lagen, animationen), nutze nur Materialien \
    aus der Stil-Liste und schreibe gültige SVG-Pfade in \"form\". Jede Variation hat einen kurzen deutschen Namen.";

/// Größter Prompt in Zeichen (Beispiel und Vorbilder): bleibt mit der Antwort im Kontext von 32k Tokens.
const MAX_PROMPT: usize = 50_000;

#[derive(Deserialize)]
struct Antwort {
    variationen: Vec<Roh>,
}

#[derive(Deserialize)]
struct Roh {
    name: String,
    spec: Value,
}

pub fn prompt(auftrag: &Auftrag<'_>, art: Art, anzahl: u8) -> Result<String, Fehler> {
    let beispiel = serde_json::to_string_pretty(auftrag.spec).unwrap_or_default();
    let materialien: Vec<&String> = auftrag.stil["materialien"]
        .as_object()
        .map(|m| m.keys().collect())
        .unwrap_or_default();
    let ziel = match art {
        Art::New => "Entwirf eine NEUE Figur nach dem Auftrag. Das Beispiel zeigt nur das Format.",
        _ => "Baue dieses Asset nach dem Auftrag komplett um. Die ID bleibt.",
    };
    let vorbilder: String = auftrag
        .vorbilder
        .iter()
        .map(|(id, spec)| format!("\nVorbild {id}:\n{spec}\n"))
        .collect();
    let prompt = format!(
        "{ziel}\nAuftrag: {}\n{}\nMaterialien: {}\nBeispiel ({}):\n{beispiel}\n{vorbilder}\nErzeuge {anzahl} \
         Variation(en) als {{\"variationen\": [{{\"name\": \"…\", \"spec\": {{…}}}}]}}.",
        auftrag.text,
        auftrag.hinweis,
        materialien.iter().map(|m| m.as_str()).collect::<Vec<_>>().join(", "),
        auftrag.id,
    );
    if prompt.len() > MAX_PROMPT {
        return Err(fehler(
            "spec",
            "zu-gross",
            "Spec und Vorbilder sind für den Prompt zu groß",
        ));
    }
    Ok(prompt)
}

/// Für llama.cpp: nur die Hülle, die Spec selbst ist ein freies Objekt.
pub fn schema(anzahl: u8) -> String {
    let eine = json!({"type": "object", "required": ["name", "spec"], "properties": {
        "name": {"type": "string", "maxLength": 40}, "spec": {"type": "object"}}});
    json!({"type": "object", "required": ["variationen"], "properties": {
        "variationen": {"type": "array", "minItems": anzahl, "maxItems": anzahl, "items": eine}}})
    .to_string()
}

/// Das erste JSON-Objekt in der Antwort, auch hinter Text oder in einem Codeblock (Claude CLI).
fn json_aus<T: for<'de> Deserialize<'de>>(raw: &str) -> Option<T> {
    raw.match_indices('{').find_map(|(start, _)| {
        serde_json::Deserializer::from_str(&raw[start..])
            .into_iter::<T>()
            .next()
            .and_then(Result::ok)
    })
}

/// Je Variation der Entwurf mit ganzer Spec oder warum er verworfen ist.
pub fn lies(auftrag: &Auftrag<'_>, art: Art, anzahl: u8, raw: &str) -> Result<Vec<Result<Entwurf, Fehler>>, Fehler> {
    let antwort: Antwort = json_aus(raw).ok_or_else(|| {
        fehler(
            "antwort",
            "kein-json",
            "Antwort ist kein gültiges JSON in der verlangten Form",
        )
    })?;
    Ok(antwort
        .variationen
        .into_iter()
        .take(usize::from(anzahl))
        .map(|roh| entwurf(auftrag, art, roh))
        .collect())
}

fn entwurf(auftrag: &Auftrag<'_>, art: Art, roh: Roh) -> Result<Entwurf, Fehler> {
    let mut spec = roh.spec;
    let Some(obj) = spec.as_object_mut() else {
        return Err(fehler("spec", "form", "spec ist kein Objekt"));
    };
    if !obj.get("teile").is_some_and(Value::is_array) {
        return Err(fehler("spec", "ohne-teile", "Spec ohne Liste „teile“"));
    }
    // Das Rig bestimmt Gruppe und Pfad: es bleibt das des Ausgangs-Assets.
    obj.insert("rig".into(), auftrag.spec["rig"].clone());
    let id = if art == Art::Rewrite {
        auftrag.id.to_string()
    } else {
        name(&roh.name)
    };
    obj.insert("id".into(), json!(id));
    let rahmen = rahmen(&obj["teile"]).ok_or_else(|| fehler("teile", "ohne-form", "Die Teile haben keine Formen"))?;
    let hoehe = obj["ausgabe"]["hoehe_px"].clone();
    let hoehe = if hoehe.is_u64() {
        hoehe
    } else {
        auftrag.spec["ausgabe"]["hoehe_px"].clone()
    };
    let mut ausgabe = obj
        .get("ausgabe")
        .filter(|a| a.is_object())
        .cloned()
        .unwrap_or_else(|| json!({}));
    ausgabe["hoehe_px"] = hoehe;
    ausgabe["rahmen"] = json!(rahmen);
    obj.insert("ausgabe".into(), ausgabe);
    let teile = obj["teile"].as_array().map_or(0, Vec::len);
    let text = serde_json::to_string_pretty(&spec).map_err(|e| fehler("spec", "json", e.to_string()))?;
    Ok(Entwurf {
        id,
        unterschiede: vec![format!("{}: ganze Spec, {teile} Teile", roh.name.trim())],
        inhalt: Inhalt::Kopie(text),
    })
}

/// Den Rahmen `[x, y, breite, hoehe]` rechnet das Backend aus den Formen: Modelle verwechseln ihn mit `[x0, y0, x1, y1]`,
/// und ein leerer Rahmen lässt den Renderer abstürzen. Der Rand lässt Platz für Drehungen der Animationen.
pub(super) fn rahmen(teile: &Value) -> Option<[i64; 4]> {
    let mut punkte: Vec<(f64, f64)> = Vec::new();
    for lage in teile
        .as_array()?
        .iter()
        .flat_map(|t| t["lagen"].as_array().into_iter().flatten())
    {
        if let Some(form) = lage["form"].as_str() {
            let zahlen: Vec<f64> = form
                .split(|c: char| !(c.is_ascii_digit() || c == '.' || c == '-' || c == 'e'))
                .filter_map(|z| z.parse().ok())
                .collect();
            punkte.extend(zahlen.as_chunks::<2>().0.iter().map(|&[x, y]| (x, y)));
        }
        if let (Some(x), Some(y)) = (lage["mitte"][0].as_f64(), lage["mitte"][1].as_f64()) {
            let r = lage["radius"].as_f64().unwrap_or_default();
            punkte.extend([(x - r, y - r), (x + r, y + r)]);
        }
    }
    let (x0, x1) = punkte
        .iter()
        .fold((f64::MAX, f64::MIN), |(a, b), p| (a.min(p.0), b.max(p.0)));
    let (y0, y1) = punkte
        .iter()
        .fold((f64::MAX, f64::MIN), |(a, b), p| (a.min(p.1), b.max(p.1)));
    if punkte.is_empty() || x1 <= x0 || y1 <= y0 {
        return None;
    }
    let rand = (x1 - x0).max(y1 - y0) * 0.25 + 4.0;
    #[allow(clippy::cast_possible_truncation)]
    let r = |v: f64| v.round() as i64;
    Some([
        r(x0 - rand),
        r(y0 - rand),
        r(x1 - x0 + 2.0 * rand),
        r(y1 - y0 + 2.0 * rand),
    ])
}
