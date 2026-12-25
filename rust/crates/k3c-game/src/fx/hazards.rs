//! Brennender Boden der Bosse: die Flächen der Flammenspur (`World::hazards`), sobald sie schaden. Vorher sind sie nur
//! angekündigt (`warnzones`). Alles folgt aus der Welt des Frames, nichts wird gemerkt. Gezeichnet
//! wird in `painted_hazards`.

use std::sync::OnceLock;

use k3c_data::Source;
use k3c_data::bosses::{self, BossesFile};
use k3c_sim::boss::data::boss_by_id;
use k3c_sim::state::{Hazard, World};

/// Verlöschen: In der letzten Sekunde einer Fläche schlägt kein Schaden mehr zu (einmal je Sekunde, zuerst sofort).
pub const FADE: f64 = 0.9;
/// Aufflammen nach dem Entstehen.
const FLARE: f64 = 0.3;

/// Die Bosse aus data/bosses.json; nicht lesbare Daten meldet das Laden des Spiels.
pub fn bosses() -> &'static BossesFile {
    static B: OnceLock<BossesFile> = OnceLock::new();
    B.get_or_init(|| {
        let raw = Source::from_env().read(bosses::FILE).unwrap_or_default();
        serde_json::from_str(&raw).unwrap_or_default()
    })
}

/// Zustand einer Fläche, je 0 … 1: `glow` Glut des Risses, `fire` Größe der Flammen, `ground` Deckkraft der Kruste.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Blaze {
    pub glow: f32,
    pub fire: f32,
    pub ground: f32,
}

/// Wie `h` jetzt brennt. Der Riss deckt vom ersten Takt an, solange die Fläche schadet.
#[allow(clippy::cast_possible_truncation)]
pub fn blaze(h: &Hazard) -> Blaze {
    // Ohne Ursache (geladener Spielstand) ist die Dauer unbekannt: Dann brennt sie schon
    let long = boss_by_id(bosses(), &h.cause).map(|b| {
        let own = b.phases.iter().filter_map(|p| p.ability.as_ref());
        let all = own.chain([&b.ability]).filter(|a| a.r#type == "flameTrail");
        all.map(|a| a.duration_seconds).fold(0.0, k3c_det::fmax)
    });
    let age = long
        .filter(|d| *d > 0.0)
        .map_or(FLARE, |d| (d - h.seconds_left).max(0.0));
    let (up, rest) = (smooth((age / FLARE) as f32), smooth((h.seconds_left / FADE) as f32));
    Blaze {
        glow: (0.7 + 0.3 * up) * rest,
        fire: (0.35 + 0.65 * up) * rest,
        ground: smooth((h.seconds_left / FADE * 1.6) as f32),
    }
}

/// Flächen, die schon brennen; angekündigte zeichnet `warnzones`.
pub fn burning(w: &World) -> impl Iterator<Item = &Hazard> {
    w.hazards.iter().filter(|h| h.warn_in <= 0.0)
}

/// Weicher Anlauf von 0 auf 1.
fn smooth(t: f32) -> f32 {
    let t = t.clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

#[cfg(test)]
#[path = "hazards_tests.rs"]
mod hazards_tests;
