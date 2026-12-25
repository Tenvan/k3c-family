//! Eigener Fluss einer Ebene (`river` in `data/painted/<ebene>.json`, B-1413): Farben und Verhalten des Wassers, der Grund
//! darunter und das Ufer. Er ist eine Zugabe: Fehlt eines seiner Bilder, bleibt der Fluss, den die Ebene sonst nennt.

use std::collections::BTreeMap;

use serde::Deserialize;
use serde_json::Value;

use crate::painted_light::WaterLook;
use crate::painted_rows::{Row, rows};
use crate::painted_tones::{Palette, Rgb};
use crate::painted_words::hex;

/// Farbe des Wassers und Anteil, dazu der Glanz, für eine Farbtafel.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Water {
    #[serde(deserialize_with = "hex")]
    pub water: Rgb,
    pub water_k: f32,
    #[serde(deserialize_with = "hex")]
    pub glint: Rgb,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub(crate) struct RiverRow {
    /// Je Farbtafel der Ebene ein Eintrag gleichen Namens.
    tones: BTreeMap<String, Water>,
    look: WaterLook,
    #[serde(default)]
    under: Vec<Value>,
    ground: Vec<Value>,
}

/// Der eigene Fluss, fertig gelesen.
#[derive(Debug, Clone, PartialEq)]
pub struct River {
    /// Farben in der Folge von `keys` der Ebene.
    waters: Vec<Water>,
    pub look: WaterLook,
    /// Grund unter dem Wasser, von hinten nach vorn; zu sehen nur mit `look.clear`.
    pub under: Vec<Row>,
    /// Ufer, ersetzt `ground` der Ebene.
    pub ground: Vec<Row>,
}

impl RiverRow {
    /// Liest den Fluss; `keys` sind die Namen der Farbtafeln in der Folge der Ebene. Der Fehler nennt Liste und Feld.
    pub(crate) fn read(self, keys: &[&str]) -> Result<River, String> {
        if let Some(n) = self.tones.keys().find(|n| !keys.contains(&n.as_str())) {
            return Err(format!("river.tones: Tafel {n} gibt es in keys nicht"));
        }
        let water = |n: &&str| {
            let w = self.tones.get(*n).copied();
            w.ok_or_else(|| format!("river.tones: Tafel {n} fehlt"))
        };
        let waters = keys.iter().map(water).collect::<Result<_, _>>()?;
        self.look.check().map_err(|e| format!("river.look: {e}"))?;
        let under = rows("river.under", self.under, false)?;
        let ground = rows("river.ground", self.ground, false)?;
        if ground.is_empty() {
            return Err("river.ground: die Liste der Schichten ist leer".to_string());
        }
        // Grund liegt unter dem Wasser und wird ohne Lichter gezeichnet
        if let Some(i) = under.iter().position(|r| r.lamp.is_some()) {
            return Err(format!("river.under[{i}].lamp: unter Wasser leuchtet nichts"));
        }
        // Ohne Grund sähe man durch klares Wasser den Himmel, der hinter allem liegt
        if (self.look.clear > 0.0) != !under.is_empty() {
            return Err("river.look: clear und river.under gehören zusammen".to_string());
        }
        Ok(River {
            waters,
            look: self.look,
            under,
            ground,
        })
    }
}

impl River {
    /// Trägt die Farben des Wassers in die Farbtafeln ein.
    pub(crate) fn dye<'a>(&self, palettes: impl Iterator<Item = &'a mut Palette>) {
        for (p, w) in palettes.zip(&self.waters) {
            (p.water, p.k.water_k, p.glint) = (w.water, w.water_k, w.glint);
        }
    }
}

#[cfg(test)]
#[path = "painted_river_tests.rs"]
mod painted_river_tests;
