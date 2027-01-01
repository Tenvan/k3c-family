//! Tests zu `water_weather.rs` (RU62.7, B-999): Nur der Taifun an der Oberfläche verdunkelt den Himmel, seine gemalte Bank deckt
//! die Zelle lückenlos.

use std::rc::Rc;

use super::*;
use crate::view::frame::{Frame, Seat, Stage};
use crate::world::testutil::layer_cell;
use k3c_platform::{Frame as Batch, Kind};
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

/// Bild der Bank wie gemalt: halbe Dichte, eine Kachel breiter als das Bild.
fn sheet(batch: &mut Batch) -> Painted {
    let clip = crate::art::Clip {
        tex: batch.texture(&[255; 16], 2, 2),
        w: 1024.0,
        h: 230.0,
        density: UNIT / 2.0,
        ..crate::art::Clip::default()
    };
    Painted::of([(BANK, "ruhe", clip)])
}

/// Kacheln der Bank als linke Kanten und Breite in Pixeln, dazu die Zahl der Schleier.
fn drawn(w: Option<WeatherState>, depth: i64, clock: f64) -> (Vec<f32>, usize) {
    let mut batch = Batch::new();
    let art = sheet(&mut batch);
    batch.begin();
    draw_weather_sky(&mut batch, &frame(sim_world(w, depth), clock), &layer_cell(10.0), &art);
    batch.finish();
    // Je Kachel zwei Aufträge an derselben Stelle: hell und dunkel
    let all: Vec<f32> = batch.paint_calls().iter().map(|p| p.rows[1][0]).collect();
    assert!(all.chunks(2).all(|p| p[0].to_bits() == p[1].to_bits()), "{all:?}");
    let left = all.into_iter().step_by(2).collect();
    (
        left,
        batch
            .runs()
            .iter()
            .filter(|r| !matches!(r.kind, Kind::Paint(_)))
            .count(),
    )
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
fn vorboten_zeigen_die_bank_und_der_taifun_einen_schleier_dazu() {
    let of = |phase| drawn(weather(WeatherKind::Taifun, phase), 0, 3.0);
    let (tiles, veil) = of(WeatherPhase::Forecast);
    assert!(!tiles.is_empty() && veil == 0, "{tiles:?}, {veil}");
    let (active, veil) = of(WeatherPhase::Active);
    assert_eq!((active, veil), (tiles, 1), "aktiv liegt ein Schleier über der Welt");
}

#[test]
fn unter_tage_ohne_wetter_und_bei_flut_bleibt_der_himmel() {
    let nothing = (Vec::new(), 0);
    for phase in [WeatherPhase::Forecast, WeatherPhase::Active] {
        assert_eq!(
            drawn(weather(WeatherKind::Taifun, phase), 2, 3.0),
            nothing,
            "{phase:?} unter Tage"
        );
        assert_eq!(
            drawn(weather(WeatherKind::Flut, phase), 0, 3.0),
            nothing,
            "{phase:?} Flut"
        );
    }
    assert_eq!(drawn(None, 0, 3.0), nothing, "ohne Wetter");
}

/// Kachel an Kachel zu jeder Zeit: Links von der Zelle beginnt die erste, jede nächste schließt an.
#[test]
fn bank_deckt_die_zelle_zu_jeder_zeit() {
    let c = layer_cell(10.0);
    let v = View::new(&c);
    let wide = 2048.0 * v.s;
    for clock in [0.0, 3.0, 64.0, 127.9, 5000.0] {
        let (left, _) = drawn(weather(WeatherKind::Taifun, WeatherPhase::Active), 0, clock);
        let (first, last) = (left[0], left[left.len() - 1]);
        assert!(
            first <= v.rect.x + 0.5 && last + wide >= v.rect.x + v.rect.w - 0.5,
            "{clock}: {left:?}"
        );
        assert!(
            left.windows(2).all(|p| (p[1] - p[0] - wide).abs() < 0.5),
            "{clock}: {left:?}"
        );
    }
}
