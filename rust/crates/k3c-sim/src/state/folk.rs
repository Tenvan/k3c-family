//! Werte der eigenen Leute (NW10, B-1398): `folk` in data/economy.json. Nur mit nativen Regeln gelesen; `EconomyData` kennt
//! das Objekt nicht, weil es nur die Sim braucht. Alle Werte sind vorläufig.

use serde::Deserialize;

/// Go kennt diese Werte nicht. Fehlt das Objekt oder ein Feld, gilt 0.
#[derive(Debug, Clone, PartialEq, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct FolkValues {
    /// Abstand der Banner-Zahlstelle vom Horn nach außen.
    pub banner_offset_units: f64,
    /// So weit jenseits der Banner-Zahlstelle gilt der Monarch als ausgerückt.
    pub banner_out_units: f64,
    /// Frühester Rückruf nach dem Losschicken.
    pub recall_seconds: f64,
    /// Umkreis der Treppe, aus dem das Gefolge mitgeht.
    pub stairs_units: f64,
    /// Krieger je Seite, die beim Bosskampf daheim bleiben.
    pub home_warriors: i64,
    /// Nachlauf des Geleits nach dem Bosskampf.
    pub escort_end_seconds: f64,
    /// Gegenfeuer: so weit treten Schützen vor die Mauer.
    pub sally_units: f64,
    pub sally_front_units: f64,
    pub sally_safe_units: f64,
    pub sally_hold_units: f64,
    /// Deckung: Rand um den angekündigten Schlag und Tempo beim Ausweichen.
    pub cover_margin_units: f64,
    pub cover_speed: f64,
    /// Heilplatz: Anteil der Lebenspunkte und Anteil der Truppe, der ruhen darf.
    pub rest_below: f64,
    pub rest_share: f64,
    /// Tiefenwache: Krieger und Schützen je Stufe, Rest an der Oberfläche.
    pub watch_warriors: i64,
    pub watch_archers: i64,
    pub watch_surface_min: i64,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct EconomyFile {
    folk: FolkValues,
}

/// Liest `folk` aus dem (übersteuerten) Inhalt von economy.json; fehlt es, sind alle Werte 0.
pub fn read_folk(economy_json: &str) -> Result<FolkValues, String> {
    serde_json::from_str::<EconomyFile>(economy_json)
        .map(|f| f.folk)
        .map_err(|e| format!("data/economy.json: {e}"))
}
