//! B-1246: Nachwuchs je Tag. Setzt eine Welt `recruitCamp.perDay` (data/economy.json, je Welt in `overrides`), kommen in
//! jeder Stufe am ersten Tag und bei jedem Morgengrauen so viele Landstreicher, egal wie viele Lager sie hat; der
//! Nachwuchs nach Zeit je Lager (`respawnSeconds`) entfällt dann. Ein Lager hält weiter höchstens `maxVagrants`.
//! Ohne den Wert (und ohne die nativen Regeln, `WorldValues::native_rules`) gilt der Nachwuchs je Lager.

use serde::Deserialize;

use super::hammer::spawn_vagrant_with;
use crate::links::{pure, vagrants_at};
use crate::state::{World, WorldValues};

/// Abstand zweier Landstreicher eines Lagers am ersten Tag (wie beim ersten Bestand je Lager, `place_entities`).
const FIRST_SPACING: f64 = 3.0;

#[derive(Deserialize, Default)]
#[serde(default)]
struct EconomyFile {
    #[serde(rename = "recruitCamp", alias = "RecruitCamp")]
    recruit_camp: CampRule,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct CampRule {
    #[serde(rename = "perDay", alias = "PerDay")]
    per_day: i64,
}

/// Liest `recruitCamp.perDay` aus dem (übersteuerten) Inhalt von economy.json; 0, wenn das Feld fehlt.
pub fn read_per_day(economy_json: &str) -> Result<i64, String> {
    serde_json::from_str::<EconomyFile>(economy_json)
        .map(|f| f.recruit_camp.per_day)
        .map_err(|e| format!("data/economy.json: {e}"))
}

/// Landstreicher je Tag und Stufe; 0 = Nachwuchs nach Zeit je Lager.
pub fn per_day(v: &WorldValues) -> i64 {
    if v.native_rules { v.citizens_per_day.max(0) } else { 0 }
}

/// Erster Tag einer neuen Stufe: ohne Würfel, damit die Erzeugung nur vom Level abhängt.
pub fn arrive_first(w: &mut World, v: &WorldValues) {
    for _ in 0..per_day(v) {
        let Some((camp_x, waiting)) = freest_camp(w, v) else {
            return;
        };
        let x = camp_x + (waiting as f64 - 0.5) * FIRST_SPACING;
        spawn_vagrant_with(w, v, camp_x, x);
    }
}

/// Morgengrauen: die Landstreicher des neuen Tags.
pub fn arrive_at_dawn(w: &mut World, v: &WorldValues) {
    w.camps.iter_mut().for_each(|c| c.taken = 0);
    if pure(w) {
        return;
    }
    for _ in 0..per_day(v) {
        let Some((camp_x, _)) = freest_camp(w, v) else {
            return;
        };
        let x = camp_x + (w.rng.next() - 0.5) * v.economy.recruit_camp.wander_units;
        spawn_vagrant_with(w, v, camp_x, x);
    }
}

/// Das Lager mit den wenigsten Wartenden und freiem Platz (bei Gleichstand das erste): Lage und Zahl der Wartenden.
fn freest_camp(w: &World, v: &WorldValues) -> Option<(f64, i64)> {
    w.camps
        .iter()
        .map(|c| (c.x, vagrants_at(w, c.x)))
        .filter(|(_, n)| *n < v.economy.recruit_camp.max_vagrants)
        .min_by_key(|(_, n)| *n)
}
