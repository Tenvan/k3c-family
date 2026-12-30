//! Werte und Zustand der besonderen Bauten je Welt (B-1418, docs/rules/materialien-gebaeude.md § 3.5). Die Werte stehen in
//! data/buildings.json › `<bau>.special`; nur die Sim liest sie, die Lese-Typen in `k3c_data` kennen das Objekt nicht. Alle
//! Zahlen sind vorläufig. Ein Feld gilt nur für die Bauten, deren Modul es liest; fehlt es, ist es 0.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use super::omit::{is_false, is_zero_f64, is_zero_i64};

/// Die Werte eines besonderen Baus.
#[derive(Debug, Clone, PartialEq, Default, Deserialize)]
#[serde(default, rename_all = "camelCase", deny_unknown_fields)]
pub struct SpecialData {
    /// Münzen je Druck am Bau (Trommelturm, Teehaus, Tafelrunde, Schwert im Stein).
    pub price: i64,
    /// So nah am äußersten Tor zählt ein Gegner.
    pub near_units: f64,
    /// Sphinx: Tiefe der vordersten Welle hinter ihrem ersten Gegner.
    pub pack_units: f64,
    /// Sonnentempel: Sekunden Tag bis zur vollen Ladung.
    pub charge_seconds: f64,
    /// Sonnentempel: Schaden an einem Boss bei voller Ladung; ein Elite-Gegner verbrennt ganz.
    pub boss_damage: f64,
    /// Trommelturm: Dauer des Rufs, Tempo der Gerufenen und Pause bis zum nächsten Ruf.
    pub seconds: f64,
    pub speed_factor: f64,
    pub cooldown_seconds: f64,
    /// Teehaus: Heilung der Rastenden als Vielfaches.
    pub rest_factor: f64,
    /// Teehaus: Tage bis zum nächsten Meister.
    pub every_days: i64,
    /// Höchstzahl lebender Helden dieses Baus.
    pub heroes: i64,
    /// Helden: Lebenspunkte und Schaden als Vielfaches ihrer Figur.
    pub hp_factor: f64,
    pub damage_factor: f64,
    /// Tafelrunde: Schaden, den jeder Held jedem anderen dazugibt.
    pub hero_bonus: f64,
    /// Schwert im Stein: Aussicht eines Versuchs, 0 bis 1.
    pub chance: f64,
    /// Nilpegel: Ernte der Baumschule am Tag nach der Flut als Vielfaches.
    pub harvest_factor: f64,
}

pub type SpecialValues = BTreeMap<String, SpecialData>;

#[derive(Deserialize, Default)]
#[serde(default)]
struct BuildingFile {
    special: Option<SpecialData>,
}

/// Liest `special` aller Gebäude aus dem (übersteuerten) Inhalt von buildings.json.
pub fn read_special(buildings_json: &str) -> Result<SpecialValues, String> {
    let all: BTreeMap<String, BuildingFile> =
        serde_json::from_str(buildings_json).map_err(|e| format!("data/buildings.json: {e}"))?;
    Ok(all.into_iter().filter_map(|(k, b)| Some((k, b.special?))).collect())
}

/// Der Zustand der besonderen Bauten einer Stufe: für die Anzeige und, bis auf die abgeleiteten Felder, für den Spielstand.
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct SpecialState {
    /// Sphinx: die Nacht, in der sie zuletzt gewirkt hat.
    #[serde(skip_serializing_if = "is_zero_i64")]
    pub sphinx_night: i64,
    /// Sonnentempel: Ladung, 0 bis 1.
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub sun: f64,
    /// Trommelturm: Seite des Rufs (-1 links, 1 rechts), solange `drum_left` läuft, und die Pause danach.
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub drum_side: f64,
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub drum_left: f64,
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub drum_wait: f64,
    /// Teehaus: Ein Meister wartet; ab welchem Tag der nächste kommt.
    #[serde(skip_serializing_if = "is_false")]
    pub guest: bool,
    #[serde(skip_serializing_if = "is_zero_i64")]
    pub guest_day: i64,
    /// Nilpegel, abgeleitet: Nächte bis zur nächsten Flut (0 = kommende Nacht) und ob heute die reiche Ernte gilt.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub flood_in: Option<i64>,
    #[serde(skip_serializing_if = "is_false")]
    pub rich_harvest: bool,
    /// Zauberturm, abgeleitet: Seite der stärksten Welle der kommenden Nacht, nur am Abend.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub omen: Option<f64>,
    /// Wofür `omen` gilt: Tag, Zahl der Portale und die Faktoren der Welle (Zahl der Monarchen, Grad).
    #[serde(skip)]
    pub omen_for: (i64, usize, (f64, f64, f64)),
    /// Lebende Helden je Bau in den anderen Stufen der Insel (Teehaus, Tafelrunde); setzt die Insel.
    #[serde(skip)]
    pub heroes_elsewhere: [i64; 2],
    /// Könige mit dem Königsschwert in den anderen Stufen der Insel; setzt die Insel.
    #[serde(skip)]
    pub swords_elsewhere: i64,
}

impl SpecialState {
    pub fn is_empty(&self) -> bool {
        *self == SpecialState::default()
    }

    /// Was der Spielstand braucht: ohne die Felder, die der nächste Takt neu bestimmt.
    pub fn saved(&self) -> SpecialState {
        SpecialState {
            flood_in: None,
            rich_harvest: false,
            omen: None,
            omen_for: Default::default(),
            heroes_elsewhere: [0; 2],
            swords_elsewhere: 0,
            ..self.clone()
        }
    }
}
