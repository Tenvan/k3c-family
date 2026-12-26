//! Tests zu `water_weather.rs` (RU62.7, B-999): Nur der Taifun an der Oberfläche verdunkelt den Himmel, und sein Verlauf hat
//! keine Stufen.

use std::rc::Rc;

use super::*;
use crate::view::frame::{Frame, Seat, Stage};
use crate::world::testutil::layer_cell;
use k3c_platform::NullCanvas;
use k3c_sim::state::World as SimWorld;
use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase, WeatherState};

fn weather(kind: WeatherKind, phase: WeatherPhase) -> Option<WeatherState> {
    Some(WeatherState { kind, phase })
}

fn sim_world(w: Option<WeatherState>, depth: i64) -> SimWorld {
    let mut s = SimWorld {
        weather: w,
        width_units: 100.0,
        ..Default::default()
    };
    s.biome.depth = depth;
    s
}

fn frame(w: SimWorld, clock: f64) -> Frame {
    Frame {
        clock,
        stages: vec![Stage {
            index: 0,
            level: "forest".to_string(),
            world: Some(Rc::new(w)),
            ..Stage::default()
        }],
        seats: vec![Seat::default()],
        ..Frame::default()
    }
}

fn count(w: Option<WeatherState>, depth: i64) -> u64 {
    let mut canvas = NullCanvas::default();
    draw_weather_sky(&mut canvas, &frame(sim_world(w, depth), 3.0), &layer_cell(10.0));
    canvas.rects
}

#[test]
fn sicht_je_art_und_phase_und_nichts_unter_tage() {
    let s = |k, p, d| sight_of(&sim_world(weather(k, p), d));
    assert_eq!(s(WeatherKind::Taifun, WeatherPhase::Forecast, 0), Sight::TaifunForecast);
    assert_eq!(s(WeatherKind::Taifun, WeatherPhase::Active, 0), Sight::TaifunActive);
    assert_eq!(s(WeatherKind::Flut, WeatherPhase::Forecast, 0), Sight::FloodForecast);
    assert_eq!(s(WeatherKind::Flut, WeatherPhase::Active, 0), Sight::FloodActive);
    assert_eq!(
        s(WeatherKind::Taifun, WeatherPhase::Active, 1),
        Sight::None,
        "unter Tage"
    );
    assert_eq!(sight_of(&sim_world(None, 0)), Sight::None, "ohne Wetter");
}

#[test]
fn vorboten_des_taifuns_zeichnen_nur_die_wolkenbank() {
    let rects = count(weather(WeatherKind::Taifun, WeatherPhase::Forecast), 0);
    assert!(rects >= 4, "Verlauf der Wolkenbank: {rects}");
    let active = count(weather(WeatherKind::Taifun, WeatherPhase::Active), 0);
    assert_eq!(active, rects + 1, "aktiv liegt ein Schleier über der Welt");
}

#[test]
fn unter_tage_ohne_wetter_und_bei_flut_bleibt_der_himmel() {
    for phase in [WeatherPhase::Forecast, WeatherPhase::Active] {
        assert_eq!(count(weather(WeatherKind::Taifun, phase), 2), 0, "{phase:?} unter Tage");
        assert_eq!(count(weather(WeatherKind::Flut, phase), 0), 0, "{phase:?} Flut");
    }
    assert_eq!(count(None, 0), 0, "ohne Wetter");
}

#[test]
fn verlauf_am_himmel_hat_keine_sichtbaren_stufen() {
    let steps: Vec<(f32, f32, f32)> = fade_strips(10.0, 324.0, 0.28, 0.0).collect();
    assert_eq!(steps.first().map(|s| s.0), Some(10.0));
    for pair in steps.windows(2) {
        assert!((pair[0].0 + pair[0].1 - pair[1].0).abs() < 1e-3, "lückenlos: {pair:?}");
        assert!((pair[0].2 - pair[1].2).abs() <= 0.01, "Stufe sichtbar: {pair:?}");
    }
    let last = steps.last().copied().unwrap_or_default();
    assert!(
        (last.0 + last.1 - 334.0).abs() < 1e-3 && last.2 < 0.01,
        "läuft aus: {last:?}"
    );
}
