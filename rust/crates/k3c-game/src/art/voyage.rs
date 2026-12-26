//! Fahrzeit der Schiffsfahrt beim Inselwechsel (B-977): `data/native.json › voyage.seconds`. Reine Darstellung, keine
//! Regel. Fehlt die Datei oder der Wert, oder ist er unzulässig, gilt [`SECONDS`]; das Spiel startet immer.

use std::sync::OnceLock;

use serde::Deserialize;

/// Fahrzeit in Sekunden ohne Eintrag (B-977/R3; ein Test hält sie gleich mit data/native.json).
pub const SECONDS: f64 = 3.0;

/// Liest die Fahrzeit aus dem Inhalt von native.json. Fehlt sie, gilt der Standard; sie muss über 0 liegen.
pub fn parse_voyage(raw: &[u8]) -> Result<f64, String> {
    #[derive(Default, Deserialize)]
    struct Voyage {
        seconds: Option<f64>,
    }
    #[derive(Deserialize)]
    struct File {
        #[serde(default)]
        voyage: Voyage,
    }
    let f: File = serde_json::from_slice(raw).map_err(|e| e.to_string())?;
    match f.voyage.seconds {
        Some(s) if s <= 0.0 => Err(format!("voyage.seconds: {s} ist unzulässig")),
        s => Ok(s.unwrap_or(SECONDS)),
    }
}

/// Fahrzeit in Sekunden aus data/native.json (einmal gelesen).
pub fn voyage_seconds() -> f64 {
    static V: OnceLock<f64> = OnceLock::new();
    *V.get_or_init(|| {
        let got = super::datafile::read("native.json").and_then(|raw| parse_voyage(&raw));
        got.unwrap_or_else(|e| {
            k3c_platform::log::warn(
                "💥 data/native.json: Standard für die Dauer der Schiffsfahrt",
                &[("err", &e)],
            );
            SECONDS
        })
    })
}
