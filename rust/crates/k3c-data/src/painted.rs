//! data/painted/<ebene>.json: Farbtafeln, Licht und Zeilen einer Ebene im gemalten Look (Entscheidung 015, B-1346).
//! Nur das Rust-Spiel liest die Dateien. Zeitachse `u`: Morgengrauen 0 … 1, Tag 1 … 2, Dämmerung 2 … 3, Nacht 3 … 4.
//! Farbtafeln: `painted_tones`, Zeilen: `painted_rows`, Hauptlicht und Verschattung: `painted_light`, Fluss: `painted_river`.

use std::collections::BTreeMap;

use serde::Deserialize;
use serde_json::Value;

use crate::painted_light::rising;
pub use crate::painted_light::{Light, LightKind, Shade, ShadeFrom, WaterLook};
pub use crate::painted_regions::{BACKDROP, Mood, Region};
use crate::painted_regions::{assign, check as check_regions};
pub use crate::painted_rows::{Art, From, Glow, Kind, Light as RowLight, Row, Shine, Span, Stage, Stand, Tint, When};
use crate::painted_rows::{landmark_rows, place_rows, rows};
pub use crate::painted_tones::{Palette, RAMP_LEN, RAMP_NAMES, RAMPS, Rgb, SKY, Strengths};
use crate::painted_tones::{ToneRow, palette};
use crate::{Fehler, decode};

#[path = "painted_river.rs"]
mod painted_river;

pub use painted_river::River;
use painted_river::RiverRow;

/// `FOREST` ist die Ebene der Oberwelt; ihre Farben gelten auch dort, wo keine Ebene gefragt ist.
pub const FOREST: &str = "forest";

/// Die gemalten Ebenen des Spiels, die Oberwelt zuerst; zu jeder gibt es genau eine Datei `data/painted/<ebene>.json`.
pub const PAINTED_LEVELS: [&str; 5] = [FOREST, "cave", "mine", "ironhold", "crystal"];

/// Ob `level` eine gemalte Ebene ist.
pub fn is_level(level: &str) -> bool {
    PAINTED_LEVELS.contains(&level)
}

/// Welten mit eigener Oberwelt: Ihre Tabelle `data/painted/<welt>.json` gilt dort statt der des Walds (B-1417).
pub const WORLD_SURFACES: [&str; 3] = ["britannien", "nil", "sengoku"];

/// Name der Tabelle, nach der die Ebene `level` in der Welt `world` gemalt wird: die der Ebene oder an der Oberfläche die der
/// Welt.
pub fn sheet_of<'a>(level: &'a str, world: &str) -> &'a str {
    let own = WORLD_SURFACES.iter().find(|w| **w == world);
    own.filter(|_| level == FOREST).map_or(level, |w| *w)
}

/// Name der Datei einer Ebene oder Welt unter data/.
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
    #[serde(default = "strokes")]
    water: String,
    #[serde(default, rename = "waterLook")]
    water_look: WaterLook,
    #[serde(default)]
    river: Option<RiverRow>,
    far: Vec<Value>,
    rows: RowsRow,
    ground: Vec<Value>,
    #[serde(default)]
    front: Vec<Value>,
    #[serde(default)]
    lamps: Vec<Value>,
    #[serde(default)]
    places: BTreeMap<String, Vec<Value>>,
    #[serde(default)]
    regions: Vec<Region>,
    #[serde(default)]
    landmarks: BTreeMap<String, Vec<Value>>,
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
    /// Grund unter klarem Wasser; nur mit eigenem Fluss ([`Painted::flowing`]).
    pub under: Vec<Row>,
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
    pub water: String,
    pub water_look: WaterLook,
    /// Eigener Fluss der Ebene; er gilt erst mit [`Painted::flowing`].
    pub river: Option<River>,
    pub rows: Rows,
    /// Orte je Chunk-Art; eine leere Liste heißt: bewusst ohne.
    pub places: BTreeMap<String, Vec<Row>>,
    /// Gegenden (B-1393); leer = überall gleich.
    pub regions: Vec<Region>,
    /// Wahrzeichen der Spielebene (B-1394) nach Namen.
    pub landmarks: BTreeMap<String, Vec<Row>>,
}

/// Prüft, ob die Arten einer Liste zu Hauptlicht und Bäumen der Ebene passen; der Fehler nennt die Zeile.
fn fits(name: &str, rows: &[Row], f: &FileRow) -> Result<(), String> {
    let fits = |r: &Row| {
        r.list.is_none()
            && match r.kind {
                Kind::Moon | Kind::Clouds => f.light.kind == LightKind::Sky,
                Kind::Light => matches!(f.light.kind, LightKind::Hole | LightKind::Far),
                Kind::Stem | Kind::Crown | Kind::Lone => f.trees,
                Kind::Place => false,
                _ => true,
            }
    };
    rows.iter()
        .enumerate()
        .find(|(_, r)| !fits(r))
        .map_or(Ok(()), |(i, r)| {
            Err(format!(
                "{name}[{i}].kind: {:?} passt nicht zu light, trees oder dieser Liste (list gibt es nur unter places)",
                r.kind
            ))
        })
}

/// Liest den eigenen Fluss; seine Zeilen folgen denselben Regeln wie die der Ebene.
fn river(f: &mut FileRow) -> Result<Option<River>, String> {
    // Den Grund unter klarem Wasser kennt nur der eigene Fluss
    if f.water_look.clear > 0.0 {
        return Err("waterLook: clear gibt es nur in river.look".to_string());
    }
    let Some(row) = f.river.take() else { return Ok(None) };
    let keys: Vec<&str> = f.keys.iter().map(|(_, n)| n.as_str()).collect();
    let out = row.read(&keys)?;
    fits("river.under", &out.under, f)?;
    fits("river.ground", &out.ground, f)?;
    Ok(Some(out))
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
        under: Vec::new(),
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
        fits(name, l, f)?;
    }
    let places = std::mem::take(&mut f.places)
        .into_iter()
        .map(|(k, l)| place_rows(&k, l).map(|l| (k, l)))
        .collect::<Result<_, _>>()?;
    Ok((out, places))
}

/// Liest die Wahrzeichen.
fn landmarks(f: &mut FileRow) -> Result<BTreeMap<String, Vec<Row>>, String> {
    let all = std::mem::take(&mut f.landmarks).into_iter();
    all.map(|(k, l)| landmark_rows(&k, l).map(|l| (k, l))).collect()
}

/// Prüft die Gegenden und trägt sie in die Zeilen ein; Ufer und Fluss gelten überall.
fn regions(all: &[Region], rows: &mut Rows, places: &mut BTreeMap<String, Vec<Row>>) -> Result<(), String> {
    check_regions(all)?;
    for (name, l) in [
        ("far", &mut rows.far),
        ("rows.mid", &mut rows.mid),
        ("rows.near", &mut rows.near),
        ("rows.path", &mut rows.path),
        ("rows.over", &mut rows.over),
        ("ground", &mut rows.ground),
        ("front", &mut rows.front),
        ("lamps", &mut rows.lamps),
    ] {
        assign(name, l, all)?;
    }
    places
        .iter_mut()
        .try_for_each(|(k, l)| assign(&format!("places.{k}"), l, all))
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
    let river = river(&mut f).map_err(fail)?;
    let (mut rows, mut places) = lists(&mut f).map_err(fail)?;
    let landmarks = landmarks(&mut f).map_err(fail)?;
    regions(&f.regions, &mut rows, &mut places).map_err(fail)?;
    Ok(Painted {
        keys,
        light: f.light,
        shade: f.shade,
        trees: f.trees,
        water: f.water,
        water_look: f.water_look,
        river,
        rows,
        places,
        regions: f.regions,
        landmarks,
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

    /// Die Ebene mit ihrem eigenen Fluss: Farben, Verhalten, Grund und Ufer sind getauscht; `None`, wenn sie keinen hat.
    pub fn flowing(&self) -> Option<Painted> {
        let r = self.river.as_ref()?;
        let mut out = self.clone();
        r.dye(out.keys.iter_mut().map(|k| &mut k.1));
        out.water_look = r.look;
        out.rows.under.clone_from(&r.under);
        out.rows.ground.clone_from(&r.ground);
        Some(out)
    }

    /// Alle Stücke der Ebene, sortiert und je einmal: Namen genau, Familien mit Bindestrich am Ende. Die des eigenen Flusses
    /// nennt erst [`Painted::flowing`], dann ohne das Ufer, das er ersetzt.
    pub fn pieces(&self) -> Vec<String> {
        let lists = self.rows.lists();
        let all = lists
            .iter()
            .flat_map(|(_, l)| l.iter())
            .chain(self.places.values().flatten())
            .chain(self.landmarks.values().flatten());
        let mut out: Vec<String> = all
            .chain(&self.rows.under)
            .flat_map(Row::names)
            .chain([self.water.clone()])
            .collect();
        out.sort();
        out.dedup();
        out
    }
}

#[cfg(test)]
#[path = "painted_tests.rs"]
mod painted_tests;
