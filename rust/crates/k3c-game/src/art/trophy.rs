//! Trophäen-Assets der abgeschlossenen Inseln (B-1262): `data/paper.json › seekarte.trophaeen` ordnet je Welt-ID ein
//! Asset `gruppe/id` zu, ersatzweise gilt das der Standard-Welt. Die Assets sind weich: Fehlt eins, zeichnen Seekarte und
//! Spielstand-Vorschau die Form aus `view::trophy`. Die Zuordnung wird einmal gelesen, das Nachschlagen allokiert nicht.

use std::sync::OnceLock;

use k3c_data::paper::Paper;

/// paper.json, einmal gelesen; ein Fehler steht im Log und liefert eine leere Zuordnung (Formen).
fn paper() -> &'static Paper {
    static PAPER: OnceLock<Paper> = OnceLock::new();
    PAPER.get_or_init(|| {
        super::datafile::read("paper.json")
            .and_then(|raw| k3c_data::paper::load(&String::from_utf8_lossy(&raw)).map_err(|e| e.to_string()))
            .unwrap_or_else(|e| {
                k3c_platform::log::error("❌ Trophäen-Zuordnung nicht lesbar", &[("err", &e)]);
                Paper::default()
            })
    })
}

/// Trophäen-Asset der Welt `world` (`""` ohne Zuordnung).
pub fn trophy_asset(world: &str) -> &'static str {
    paper().trophy_asset(world).unwrap_or("")
}

/// Alle Trophäen-Assets, sortiert und ohne Doppelte.
pub fn trophy_assets() -> Vec<String> {
    let mut out: Vec<String> = paper()
        .seekarte
        .trophaeen
        .values()
        .filter(|a| !a.is_empty())
        .cloned()
        .collect();
    out.sort_unstable();
    out.dedup();
    out
}
