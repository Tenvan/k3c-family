//! Zweiter Teil von `values.go` (ab `merchantText`): Beruf und Reise. `values.rs` führt die
//! Namen wieder zusammen.

use super::texts::{tf, tr};
use super::values::pick;
use k3c_sim::state::Travel;

/// profession_text ist der Name eines Berufs (bekannte Berufe, sonst neutral; kein Beruf "").
pub fn profession_text(lang: &str, profession: &str) -> String {
    if profession.is_empty() {
        return String::new();
    }
    let key = match profession {
        "miner" => "prof.miner",
        "builder" => "prof.builder",
        "craftsman" => "prof.craftsman",
        _ => "prof.unknown",
    };
    tr(lang, key).to_string()
}

/// TravelKey: Reise zur Tiefe über Treppe (`up`) mit Fortschritt in Zehnteln; `on` false = keine Reise.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct TravelKey {
    pub lang: String,
    pub on: bool,
    pub up: bool,
    pub depth: i64,
    pub tenth: i64,
}

/// new_travel_key liest den Stufenwechsel der Welt.
pub fn new_travel_key(lang: &str, t: Option<&Travel>) -> TravelKey {
    let Some(t) = t else {
        return TravelKey {
            lang: lang.to_string(),
            ..TravelKey::default()
        };
    };
    TravelKey {
        lang: lang.to_string(),
        on: true,
        up: t.via == "stairsUp",
        depth: t.to_depth,
        tenth: (t.progress.clamp(0.0, 1.0) * 10.0).ceil() as i64,
    }
}

/// travel_text: Ziel der Reise und ein Balken aus zehn Kästchen.
pub fn travel_text(k: &TravelKey) -> String {
    if !k.on {
        return String::new();
    }
    let key = pick(k.up, "hud.travelUp", "hud.travelDown");
    let s = tf(&k.lang, key, &[("depth", k.depth.into())]);
    let tenth = k.tenth.clamp(0, 10) as usize;
    format!("{s}  {}{}", "■".repeat(tenth), "□".repeat(10 - tenth))
}
