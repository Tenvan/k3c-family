//! data/painted-scenes/<name>.json: gemalte Szenen, die nicht zu den Zeilen einer Ebene gehören (Entscheidung 015). Nur
//! das Rust-Spiel liest sie. `boss-grounds` sind die Gebiete der Endbosse (NW8.4, B-1384).

use std::collections::BTreeMap;
use std::sync::OnceLock;

use serde::Deserialize;
use serde::de::DeserializeOwned;

use crate::{Fehler, Source, decode};

/// Datei der Endboss-Gebiete (ohne Endung).
pub const BOSS_GROUNDS: &str = "boss-grounds";

/// Name der Datei einer Szene unter data/.
pub fn file(name: &str) -> String {
    format!("painted-scenes/{name}.json")
}

/// `load` liest die Szene `name` aus der Quelle; der Fehler nennt Datei und Grund.
pub fn load<T: DeserializeOwned>(source: &Source, name: &str) -> Result<T, Fehler> {
    let path = file(name);
    decode(&format!("data/{path}"), &source.read(&path)?)
}

/// Schicht eines Stücks: hinten und mitte hinter den Figuren, vorn davor.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Deserialize)]
pub enum Depth {
    #[serde(rename = "hinten")]
    Back,
    #[serde(rename = "mitte")]
    Mid,
    #[serde(rename = "vorn")]
    Front,
}

/// Farbe „#rrggbb“ als Anteile 0 … 1.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(try_from = "String")]
pub struct Hex(pub [f32; 3]);

impl TryFrom<String> for Hex {
    type Error = String;

    fn try_from(s: String) -> Result<Hex, String> {
        let digits = s
            .strip_prefix('#')
            .filter(|d| d.len() == 6 && d.bytes().all(|b| b.is_ascii_hexdigit()));
        let n = digits.and_then(|d| u32::from_str_radix(d, 16).ok());
        let n = n.ok_or_else(|| format!("Farbe {s:?}: erwartet #rrggbb"))?;
        let [_, r, g, b] = n.to_be_bytes();
        Ok(Hex([r, g, b].map(|v| f32::from(v) / 255.0)))
    }
}

/// Lichtquelle an einem Stück: Reichweite und Höhe über dem Fußpunkt in Units.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Glow {
    pub color: Hex,
    pub radius: f32,
    pub y: f64,
}

/// Ein Stück des Gebiets. `dx` in Units zum Boss, negativ zum Levelinneren; `dy` ab Gehlinie, negativ nach oben.
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Piece {
    pub asset: String,
    pub dx: f64,
    #[serde(default)]
    pub dy: f64,
    pub scale: f32,
    pub layer: Depth,
    #[serde(default)]
    pub flip: bool,
    #[serde(default)]
    pub light: Option<Glow>,
}

/// Stärke der Lichter am Gebiet: `k` bei Nacht, `day` Anteil davon am Tag (auch für die Glut), `flicker` 0 … 1.
#[derive(Clone, Copy, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Lamplight {
    pub k: f32,
    pub day: f32,
    pub flicker: f32,
}

/// Die Gebiete der Endbosse je Ebene, jede Liste in Malreihenfolge (hinten zuerst).
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct BossGrounds {
    #[serde(default, rename = "notes")]
    _notes: String,
    /// Halbe Breite des Kampfplatzes in Units: Näher am Boss steht kein Fußpunkt.
    pub clear: f64,
    pub lamp: Lamplight,
    pub levels: BTreeMap<String, Vec<Piece>>,
}

impl BossGrounds {
    fn check(&self) -> Result<(), String> {
        for (level, list) in &self.levels {
            for (i, p) in list.iter().enumerate() {
                let fail = |what: &str| Err(format!("levels.{level}[{i}] {}: {what}", p.asset));
                if p.dx.abs() < self.clear {
                    return fail("dx steht im Kampfplatz (clear)");
                }
                if p.scale <= 0.0 || p.light.is_some_and(|l| l.radius <= 0.0) {
                    return fail("scale und radius müssen größer 0 sein");
                }
            }
        }
        Ok(())
    }
}

/// `boss_grounds_from` liest und prüft die Gebiete aus der Quelle.
pub fn boss_grounds_from(source: &Source) -> Result<BossGrounds, Fehler> {
    let grounds: BossGrounds = load(source, BOSS_GROUNDS)?;
    let path = file(BOSS_GROUNDS);
    grounds
        .check()
        .map_err(|e| Fehler::Pruefung(format!("data/{path}: {e}")))?;
    Ok(grounds)
}

/// Die Gebiete aus der Quelle des Programms, einmal gelesen.
pub fn boss_grounds() -> Result<&'static BossGrounds, &'static Fehler> {
    static CACHE: OnceLock<Result<BossGrounds, Fehler>> = OnceLock::new();
    CACHE.get_or_init(|| boss_grounds_from(&Source::from_env())).as_ref()
}

#[cfg(test)]
#[path = "scenes_tests.rs"]
mod scenes_tests;
