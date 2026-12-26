//! RU55.4 (B-1046): Tönung der Nacht-Events nach Look-Profil (`data/look.json` › tint; Standard Bildaufbau § 6) und die Frage,
//! ob Dunst liegt. Beides geht in die Szene der gemalten Welt, die Farben der Stunde stehen in ihrer eigenen Tafel.

use k3c_data::look::Tint;
use k3c_sim::state::World as SimWorld;

use super::light::daylight;
use crate::view::weather::{Sight, sight_of};

/// NEUTRAL ändert nichts (Multiplikator 1).
pub const NEUTRAL: [f64; 3] = [1.0; 3];

/// Mix mischt `a` nach `b` um `t` (0 … 1).
fn mix(a: [f64; 3], b: [f64; 3], t: f64) -> [f64; 3] {
    let t = t.clamp(0.0, 1.0);
    [0, 1, 2].map(|i| a[i] + (b[i] - a[i]) * t)
}

/// EventTint ist das Produkt der Tönungen der laufenden Nacht-Events, im Maß der Dunkelheit (am Tag keine Wirkung).
pub fn event_tint(t: &Tint, w: &SimWorld) -> [f64; 3] {
    let dark = 1.0 - daylight(&w.cycle);
    let mut out = NEUTRAL;
    for e in &w.night_events {
        if let Some(c) = t.event(&e.id) {
            let m = mix(NEUTRAL, c.rgb(), dark);
            out = [0, 1, 2].map(|i| out[i] * m[i]);
        }
    }
    out
}

/// WeatherHaze meldet, ob Dunst liegt: nur bei Wetter-Events (Taifun und Flut, Vorboten und Wirkung) und mit dem
/// Effekt `haze` (LA1.5, 🧑 2026-11-21: sonst wirkt das Bild blass).
pub fn weather_haze(w: &SimWorld) -> bool {
    super::fx::on("haze") && sight_of(w) != Sight::None
}

#[cfg(test)]
#[path = "tint_tests.rs"]
mod tint_tests;
