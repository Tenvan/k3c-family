//! Wetterlage und Nachtschleier einer Stufe, nur aus der Welt der Sim gelesen; `world` und `fx` zeigen dasselbe.

use k3c_sim::state::World as SimWorld;
use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase};

/// Höchster Anstieg des Wassers am Ufer bei den Vorboten der Flut, in Units.
const RISE_MAX_UNITS: f64 = 0.45;

/// Was die Zelle vom Wetter zeigt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Sight {
    None,
    TaifunForecast,
    TaifunActive,
    FloodForecast,
    FloodActive,
}

/// `sight_of`: das Wetter der Stufe `wd`; unter Tage (Tiefe über 0) und ohne Wetter nichts.
pub fn sight_of(wd: &SimWorld) -> Sight {
    if wd.biome.depth != 0 {
        return Sight::None;
    }
    match wd.weather {
        Some(s) => match (s.kind, s.phase) {
            (WeatherKind::Taifun, WeatherPhase::Forecast) => Sight::TaifunForecast,
            (WeatherKind::Taifun, WeatherPhase::Active) => Sight::TaifunActive,
            (WeatherKind::Flut, WeatherPhase::Forecast) => Sight::FloodForecast,
            (WeatherKind::Flut, WeatherPhase::Active) => Sight::FloodActive,
        },
        None => Sight::None,
    }
}

/// `rise_units`: Anstieg des Wassers am Ufer bei den Vorboten der Flut nach dem Fortschritt des Tages (0 … 1).
pub fn rise_units(progress: f64) -> f64 {
    RISE_MAX_UNITS * progress.clamp(0.0, 1.0)
}

/// Höchster Sprung der Deckkraft zwischen zwei Streifen eines Verlaufs.
const FADE_STEP: f32 = 0.008;

/// Verlauf der Deckkraft von `from` (oben) nach `to` (unten) als lückenlose Streifen `(y, Höhe, Deckkraft)`, so fein, dass
/// keine Stufe zu sehen ist.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    clippy::cast_precision_loss
)]
pub fn fade_strips(top: f32, height: f32, from: f32, to: f32) -> impl Iterator<Item = (f32, f32, f32)> {
    let n = ((from - to).abs() / FADE_STEP).ceil().max(1.0) as u32 + 1;
    let step = height / n as f32;
    (0..n).map(move |i| {
        let part = i as f32 / (n - 1).max(1) as f32;
        (top + step * i as f32, step, from + (to - from) * part)
    })
}

/// Schleier des Sandsturms: warmer Sand, Deckkraft 0.22.
pub const SANDSTORM_VEIL: [f32; 4] = [0.85, 0.7, 0.4, 0.22];
/// Schleier des Nebels: heller, grauer Dunst, Deckkraft 0.3.
pub const FOG_VEIL: [f32; 4] = [0.82, 0.84, 0.86, 0.3];

/// Der Schleier der Stufe `w` in ihrer Nacht, `None` wenn keiner gilt (Tag, unter Tage, kein Event).
pub fn veil_of(w: &SimWorld) -> Option<[f32; 4]> {
    if w.biome.depth != 0 || w.cycle.phase != "night" {
        return None;
    }
    w.night_events
        .iter()
        .filter_map(|e| match e.id.as_str() {
            "sandstorm" => Some(SANDSTORM_VEIL),
            "fog" => Some(FOG_VEIL),
            _ => None,
        })
        .max_by(|a, b| a[3].total_cmp(&b[3]))
}
