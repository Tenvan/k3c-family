//! data/companion.json: Begleiter der Spieler 3 und 4 (B-1333, docs/rules/koop.md § 3). Nur Rust kennt die Datei; die Sim liest
//! sie in `k3c-sim/src/companion/`.
use serde::{Deserialize, Serialize};

use crate::{Fehler, check, decode};

/// `FILE` ist der Name unter data/.
pub const FILE: &str = "companion.json";

/// Alle Werte der Begleiter (vorläufig).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct CompanionData {
    /// Begleiter je Insel.
    pub max: i64,
    /// Münzen im eigenen Beutel.
    pub purse_max: i64,
    pub speed: f64,
    pub sprint_factor: f64,
    pub acceleration: f64,
    /// Abstand zum Monarchen nach einem Sprung.
    pub beside_units: f64,
    /// So nah läuft er ohne Eingabe an seinen Monarchen heran.
    pub follow_units: f64,
    pub follow_after_seconds: f64,
    /// Feste Bildgrenze: weiter kommt er nicht von seinem Monarchen weg.
    pub limit_units: f64,
    /// Springt der Monarch um mehr als das über die Grenze hinaus, steht der Begleiter gleich neben ihm.
    pub snap_units: f64,
    /// Rand hinter dem Begleiter im Bild.
    pub view_margin_units: f64,
    /// Wartezeit nach einem Wechsel.
    pub swap_wait_seconds: f64,
    pub melee: Melee,
    pub bow: Bow,
    pub heal: Heal,
    pub build: Build,
    pub hit: Hit,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Melee {
    pub damage: f64,
    pub range: f64,
    pub cooldown: f64,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Bow {
    pub damage: f64,
    pub range: f64,
    pub cooldown: f64,
    pub arrow_speed: f64,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Heal {
    /// HP je Truppe.
    pub amount: f64,
    pub radius_units: f64,
    pub cooldown: f64,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Build {
    /// Abstand des Begleiters zur Baustelle.
    pub range_units: f64,
    /// So nah an der Baustelle steht ein Arbeiter, der gerade baut.
    pub worker_units: f64,
    /// Zusätzliches Bautempo, 1 = wie ein zweiter Bürger.
    pub factor: f64,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Hit {
    /// Münzen je Treffer.
    pub coins: i64,
    pub daze_seconds: f64,
    /// Danach ist er so lange kein Ziel.
    pub safe_seconds: f64,
}

/// Liest und prüft companion.json.
pub fn load(raw: &str) -> Result<CompanionData, Fehler> {
    let d: CompanionData = decode("data/companion.json", raw)?;
    check("data/companion.json", validate(&d))?;
    Ok(d)
}

fn validate(d: &CompanionData) -> Result<(), String> {
    for (name, n) in [("max", d.max), ("purseMax", d.purse_max), ("hit.coins", d.hit.coins)] {
        if n <= 0 {
            return Err(format!("{name} muss größer 0 sein"));
        }
    }
    for (name, x) in [
        ("speed", d.speed),
        ("sprintFactor", d.sprint_factor),
        ("acceleration", d.acceleration),
        ("besideUnits", d.beside_units),
        ("followUnits", d.follow_units),
        ("snapUnits", d.snap_units),
        ("swapWaitSeconds", d.swap_wait_seconds),
        ("melee.range", d.melee.range),
        ("melee.cooldown", d.melee.cooldown),
        ("bow.range", d.bow.range),
        ("bow.cooldown", d.bow.cooldown),
        ("bow.arrowSpeed", d.bow.arrow_speed),
        ("heal.radiusUnits", d.heal.radius_units),
        ("heal.cooldown", d.heal.cooldown),
        ("build.rangeUnits", d.build.range_units),
        ("hit.dazeSeconds", d.hit.daze_seconds),
    ] {
        if !(x > 0.0 && x.is_finite()) {
            return Err(format!("{name} muss größer 0 sein"));
        }
    }
    let nearest = d.follow_units.max(d.beside_units * d.max as f64);
    if !(d.limit_units > nearest && d.limit_units.is_finite()) {
        return Err("limitUnits muss größer sein als followUnits und besideUnits je Begleiter".to_string());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const RAW: &str = include_str!("../../../../data/companion.json");

    /// Die Wartezeit hat 🧑 festgelegt, der Rest ist vorläufig.
    #[test]
    fn companion_load() {
        let d = load(RAW).expect("companion.json");
        assert_eq!((d.max, d.swap_wait_seconds), (2, 3.0));
        assert!(d.limit_units > d.follow_units);
    }

    #[test]
    fn companion_load_lehnt_unsinn_ab() {
        for (good, bad) in [
            ("\"limitUnits\": 36", "\"limitUnits\": 3"),
            ("\"purseMax\": 20", "\"purseMax\": 0"),
            ("\"speed\": 5.5", "\"speed\": 0"),
        ] {
            assert!(RAW.contains(good), "{good}");
            assert!(load(&RAW.replace(good, bad)).is_err(), "{bad}");
        }
    }
}
