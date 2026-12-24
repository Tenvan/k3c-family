//! data/painted/<ebene>.json: Farbtafeln, Licht und Zeilen einer Ebene im gemalten Look (Entscheidung 015, B-1346).
//! Nur das Rust-Spiel liest die Dateien. Zeitachse `u`: Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4.
//! Farbtafeln: `painted_tones`, Zeilen: `painted_rows`, Hauptlicht und Verschattung: `painted_light`.

use std::collections::BTreeMap;

use serde::Deserialize;
use serde_json::Value;

use crate::painted_light::rising;
pub use crate::painted_light::{Light, LightKind, Shade, ShadeFrom, WaterLook};
pub use crate::painted_rows::{Art, From, Glow, Kind, Light as RowLight, Row, Shine, Span, Stage, Stand, Tint, When};
use crate::painted_rows::{place_rows, rows};
pub use crate::painted_tones::{Palette, RAMP_LEN, RAMP_NAMES, RAMPS, Rgb, SKY, Strengths};
use crate::painted_tones::{ToneRow, palette};
use crate::{Fehler, decode};

/// `FOREST` ist die Ebene der Oberwelt; ihre Farben gelten auch dort, wo keine Ebene gefragt ist.
pub const FOREST: &str = "forest";

/// Name der Datei einer Ebene unter data/.
pub fn file(level: &str) -> String {
    format!("painted/{level}.json")
}

#[derive(Debug, Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
struct RowsRow {
    mid: Vec<Value>,
    near: Vec<Value>,
    path: Vec<Value>,
    over: Vec<Value>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct FileRow {
    #[serde(default, rename = "notes")]
    _notes: String,
    keys: Vec<(f64, String)>,
    tones: BTreeMap<String, ToneRow>,
    light: Light,
    #[serde(default)]
    shade: Shade,
    #[serde(default)]
    trees: bool,
    #[serde(default)]
    ceiling: bool,
    #[serde(default = "strokes")]
    water: String,
    #[serde(default, rename = "waterLook")]
    water_look: WaterLook,
    far: Vec<Value>,
    rows: RowsRow,
    ground: Vec<Value>,
    #[serde(default)]
    front: Vec<Value>,
    #[serde(default)]
    lamps: Vec<Value>,
    #[serde(default)]
    places: BTreeMap<String, Vec<Value>>,
}

/// Striche des Wassers, wenn die Ebene keine eigenen nennt.
fn strokes() -> String {
    "landschaft/wasser-striche".to_string()
}

/// Die Zeilen einer Ebene in der Folge, in der sie gezeichnet werden.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct Rows {
    /// Hinter allem: Himmel, Wände, Berge.
    pub far: Vec<Row>,
    /// Tiefe hinter dem Weg, Boden und Rand, dicht hinter dem Weg (nach den Bauten).
    pub mid: Vec<Row>,
    pub near: Vec<Row>,
    pub path: Vec<Row>,
    /// Vor den Figuren.
    pub over: Vec<Row>,
    /// Ufer, vor und nach dem Wasser gezeichnet.
    pub ground: Vec<Row>,
    /// Dunkler Vordergrund.
    pub front: Vec<Row>,
    /// Lichter ohne Stück.
    pub lamps: Vec<Row>,
}

/// Eine geladene Ebene.
#[derive(Debug, Clone, PartialEq)]
pub struct Painted {
    keys: Vec<(f64, Palette)>,
    pub light: Light,
    pub shade: Shade,
    /// Die Bäume der Simulation zeichnet die Welt; sonst bleiben sie Objekte (Wurzeln der Höhle).
    pub trees: bool,
    /// Die Ebene malt ihre Decke selbst.
    pub ceiling: bool,
    pub water: String,
    pub water_look: WaterLook,
    pub rows: Rows,
    /// Orte je Chunk-Art; eine leere Liste heißt: bewusst ohne.
    pub places: BTreeMap<String, Vec<Row>>,
}

/// Liest alle Listen der Datei und prüft, was sie voneinander brauchen.
fn lists(f: &mut FileRow) -> Result<(Rows, BTreeMap<String, Vec<Row>>), String> {
    let take = |name: &str, l: &mut Vec<Value>| rows(name, std::mem::take(l), name == "lamps");
    let out = Rows {
        far: take("far", &mut f.far)?,
        mid: take("rows.mid", &mut f.rows.mid)?,
        near: take("rows.near", &mut f.rows.near)?,
        path: take("rows.path", &mut f.rows.path)?,
        over: take("rows.over", &mut f.rows.over)?,
        ground: take("ground", &mut f.ground)?,
        front: take("front", &mut f.front)?,
        lamps: take("lamps", &mut f.lamps)?,
    };
    // Ohne Ferne, Boden und Ufer stünde die Bühne im Leeren
    for (name, l) in [("far", &out.far), ("rows.near", &out.near), ("ground", &out.ground)] {
        if l.is_empty() {
            return Err(format!("{name}: die Liste der Schichten ist leer"));
        }
    }
    for (name, l) in out.lists() {
        for (i, r) in l.iter().enumerate() {
            let fits = match r.kind {
                Kind::Moon | Kind::Clouds => f.light.kind == LightKind::Sky,
                Kind::Light => matches!(f.light.kind, LightKind::Hole | LightKind::Far),
                Kind::Stem | Kind::Crown | Kind::Lone => f.trees,
                Kind::Place => false,
                _ => true,
            } && r.list.is_none();
            if !fits {
                return Err(format!(
                    "{name}[{i}].kind: {:?} passt nicht zu light, trees oder dieser Liste (list gibt es nur unter places)",
                    r.kind
                ));
            }
        }
    }
    let places = std::mem::take(&mut f.places)
        .into_iter()
        .map(|(k, l)| place_rows(&k, l).map(|l| (k, l)))
        .collect::<Result<_, _>>()?;
    Ok((out, places))
}

impl Rows {
    /// Alle Listen mit ihrem Ort in der Datei.
    pub fn lists(&self) -> [(&'static str, &Vec<Row>); 8] {
        [
            ("far", &self.far),
            ("rows.mid", &self.mid),
            ("rows.near", &self.near),
            ("rows.path", &self.path),
            ("rows.over", &self.over),
            ("ground", &self.ground),
            ("front", &self.front),
            ("lamps", &self.lamps),
        ]
    }
}

/// `load` liest die Datei einer Ebene; der Fehler nennt Datei und Feld.
pub fn load(level: &str, raw: &str) -> Result<Painted, Fehler> {
    let path = format!("data/{}", file(level));
    let mut f: FileRow = decode(&path, raw)?;
    let fail = |e: String| Fehler::Pruefung(format!("{path}: {e}"));
    let mut tones = BTreeMap::new();
    for (name, row) in &f.tones {
        tones.insert(name, palette(row).map_err(|e| fail(format!("tones.{name}: {e}")))?);
    }
    let keys = f
        .keys
        .iter()
        .map(|(u, n)| {
            tones
                .get(n)
                .map(|p| (*u, *p))
                .ok_or_else(|| fail(format!("keys: Tafel {n} fehlt")))
        })
        .collect::<Result<Vec<_>, _>>()?;
    f.light.check().map_err(fail)?;
    f.shade.check(f.light.kind).map_err(fail)?;
    f.water_look.check().map_err(fail)?;
    if keys.is_empty() || f.light.by_hour() && !rising(keys.iter().map(|k| k.0)) {
        return Err(fail(
            "keys braucht eine Tafel, mit Tageslicht mindestens zwei aufsteigende Zeiten".to_string(),
        ));
    }
    let (rows, places) = lists(&mut f).map_err(fail)?;
    Ok(Painted {
        keys,
        light: f.light,
        shade: f.shade,
        trees: f.trees,
        ceiling: f.ceiling,
        water: f.water,
        water_look: f.water_look,
        rows,
        places,
    })
}

/// Weicher Übergang 0 … 1.
fn smooth(t: f64) -> f64 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

impl Painted {
    /// Die gemischte Farbtafel zur Zeit `u` (0 … 4); ohne Tageslicht immer die erste.
    pub fn at(&self, u: f64) -> Palette {
        if !self.light.by_hour() {
            return self.keys[0].1;
        }
        let Some(i) = self.keys.windows(2).position(|w| u >= w[0].0 && u <= w[1].0) else {
            let last = if u < self.keys[0].0 { 0 } else { self.keys.len() - 1 };
            return self.keys[last].1;
        };
        let (a, b) = (&self.keys[i], &self.keys[i + 1]);
        a.1.mix(&b.1, smooth((u - a.0) / (b.0 - a.0)) as f32)
    }

    /// Alle Stücke der Ebene, sortiert und je einmal: Namen genau, Familien mit Bindestrich am Ende.
    pub fn pieces(&self) -> Vec<String> {
        let lists = self.rows.lists();
        let all = lists
            .iter()
            .flat_map(|(_, l)| l.iter())
            .chain(self.places.values().flatten());
        let mut out: Vec<String> = all.flat_map(Row::names).chain([self.water.clone()]).collect();
        out.sort();
        out.dedup();
        out
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
