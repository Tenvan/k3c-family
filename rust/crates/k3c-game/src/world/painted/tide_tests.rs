//! Lauf der Flut: Der tiefe Teil ist der Bereich der Regel, die Enden laufen flach aus, Steigen und Sinken gehen über die Höhe.

use std::sync::Arc;

use k3c_sim::state::shared::WorldValues;
use k3c_sim::state::weather_view::{FloodZone, WeatherKind, WeatherPhase, WeatherState};
use k3c_sim::weather::{Schedule, WeatherPlan, flood};

use super::*;

const WIDE: f64 = 200.0;

/// Welt mit Flutplan, `gone` Sekunden nach Beginn einer Phase von 100 Sekunden; Nacht 3 ist die Wetternacht.
fn world(day: i64, phase: &str, gone: f64) -> SimWorld {
    let plan = WeatherPlan {
        kind: WeatherKind::Flut,
        schedule: Schedule {
            every: 5,
            first: 3,
            offset: 3,
            moons: Vec::new(),
        },
        speed_factor: 1.0,
        range_factor: 1.0,
        flood_units: 24.0,
        run_units: 20.0,
    };
    let mut vals = WorldValues::default();
    vals.hub.castle_radius_units = 5.0;
    let mut w = SimWorld {
        width_units: WIDE,
        hub_x: 100.0,
        weather: plan.state(day, phase),
        weather_cfg: Some(Arc::new(plan)),
        vals: Some(Arc::new(vals)),
        ..SimWorld::default()
    };
    w.cycle.day = day;
    w.cycle.phase = phase.into();
    w.cycle.progress = gone / 100.0;
    w.cycle.seconds_left = 100.0 - gone;
    flood::update(&mut w);
    w
}

fn tide(day: i64, phase: &str, gone: f64) -> Tide {
    Tide::of(&world(day, phase, gone)).expect("Flut")
}

/// Der Weg ist in der Zone gesperrt: Dort steht das Wasser zu tief zum Waten, wer an ihrer Kante hält, steht im Seichten.
#[test]
fn tief_ist_genau_der_bereich_der_regel() {
    let w = world(3, "night", 50.0);
    let t = Tide::of(&w).expect("Flut");
    for (z, side) in w.flood_zones.iter().zip([-1.0, 1.0]) {
        let edge = if side < 0.0 { z.to } else { z.from };
        for i in 0..=80 {
            let l = t.at(edge + side * (EDGE + f64::from(i) * 0.25));
            assert!((l.deep - 1.0).abs() < 1e-6 && (l.depth - DEEP).abs() < 0.01, "{l:?}");
        }
        let (stand, dry) = (t.at(edge), t.at(edge - side * RUNOUT));
        assert!(stand.deep < 0.01 && stand.depth <= 0.35 * DEEP, "seicht: {stand:?}");
        assert!(stand.depth > 5.0 && dry.depth <= 0.0, "nass, dann trocken: {dry:?}");
        assert!(
            t.edges().any(|(x, s, k)| x == edge && s == side && k == 1.0),
            "Kante gezeigt"
        );
    }
    const { assert!(DEEP >= 40.0, "bis an den Bauch des Pferds") };
}

/// Die Regel sperrt ab dem ersten Takt der Nacht und schiebt in gut einer Sekunde hinaus: So lange bleibt der Weg nicht trocken.
/// Schon in der Dämmerung steigt das Wasser in den Zonen bis an den Weg, darüber noch nicht.
#[test]
fn wasser_steht_beim_sperren_auf_dem_weg() {
    let w = world(3, "night", 1.0);
    assert!(!w.flood_zones.is_empty());
    let t = Tide::of(&w).expect("Flut");
    for i in 0..=240 {
        let l = t.at(f64::from(i) * 0.1);
        assert!(l.depth > 2.0, "trocken bei {}: {l:?}", f64::from(i) * 0.1);
    }
    let gone = |seconds: f64| tide(4, "dawn", seconds).edges().map(|e| e.2).fold(0.0, f32::max);
    assert!(
        gone(0.0) > 0.99 && gone(1.0) <= 0.0,
        "am Morgen fällt die Sperre, mit ihr ihre Kante"
    );
    let eve = tide(3, "dusk", 99.9);
    assert!(
        eve.at(10.0).shore < WALK + 6.0 && eve.at(10.0).depth <= 0.0,
        "{:?}",
        eve.at(10.0)
    );
    assert!(eve.at(100.0).shore > WALK + 15.0, "die Mitte bleibt frei");
}

/// Kein senkrechtes Ende: Über mehrere Units wird es seicht, dann läuft die Uferlinie über den Weg zurück in den Fluss.
#[test]
fn enden_laufen_ueber_mehrere_units_flach_aus() {
    let t = tide(3, "night", 50.0);
    for side in [1.0, -1.0] {
        let edge = if side > 0.0 { 24.0 } else { WIDE - 24.0 };
        let mut last = t.at(edge - side * EDGE);
        for i in -8..=60 {
            let l = t.at(edge + side * f64::from(i) * 0.25);
            assert!(
                l.shore - last.shore < 12.0 && last.depth - l.depth < 7.0,
                "Stufe bei {i}: {l:?}"
            );
            assert!(l.shore >= last.shore && l.depth <= last.depth, "fällt gleichmäßig ab");
            last = l;
        }
        assert!(
            last.depth <= 0.0 && last.shore > WALK,
            "am Ende trockener Weg: {last:?}"
        );
        let wet = (0..60).filter(|i| t.at(edge + side * f64::from(*i) * 0.25).depth > 0.0);
        assert!((8..=16).contains(&wet.count()), "zwei bis vier Units seicht");
    }
    assert!(t.at(100.0).depth <= 0.0, "in der Mitte bleibt es trocken");
}

/// Steigen und Sinken: Die Uferlinie wandert stetig vom Fluss herauf und zurück, sie springt nirgends.
#[test]
fn steigt_und_sinkt_stetig_ueber_die_hoehe() {
    let shore = |day, phase: &str, gone: f64| Tide::of(&world(day, phase, gone)).map_or(REST, |t| t.at(10.0).shore);
    let mut line = Vec::new();
    for (day, phase) in [
        (3, "dawn"),
        (3, "day"),
        (3, "dusk"),
        (3, "night"),
        (4, "dawn"),
        (4, "day"),
    ] {
        line.extend((0..1000).map(|i| shore(day, phase, f64::from(i) / 10.0)));
    }
    let jump = line.windows(2).map(|w| (w[1] - w[0]).abs()).fold(0.0, f32::max);
    assert!(jump < 4.0, "größter Sprung in einer Zehntelsekunde: {jump}");
    let peak = line.iter().copied().fold(f32::MAX, f32::min);
    assert!((peak - HIGH).abs() < 0.1, "{peak}");
    let at = line.iter().position(|y| *y <= peak + 0.01).expect("Höchststand");
    assert!(line[..at].windows(2).all(|w| w[1] <= w[0] + 1e-3), "steigt nur");
    assert!(line[at..].windows(2).all(|w| w[1] >= w[0] - 1e-3), "sinkt nur");
    assert!(
        (line[0] - REST).abs() < 0.1 && (line[5999] - REST).abs() < 0.1,
        "vorher und nachher Fluss"
    );
}

/// Das Wasser sinkt erst nach dem Ende der Regel; dann kennt nur noch der Plan die Zonen. Sie müssen dieselben sein.
#[test]
fn sinkt_in_den_zonen_der_regel() {
    let zones = world(3, "night", 50.0).flood_zones;
    let w = world(4, "dawn", 1.0);
    assert!(w.flood_zones.is_empty() && w.weather.is_none(), "die Regel ist vorbei");
    let own: Vec<FloodZone> = planned(&w).into_iter().flatten().collect();
    assert_eq!(own, zones);
}

#[test]
fn nur_bei_flut_und_nur_an_der_oberflaeche() {
    let mut w = world(3, "night", 50.0);
    w.biome.depth = 1;
    assert!(Tide::of(&w).is_none(), "unter Tage nichts");
    assert!(Tide::of(&world(1, "night", 50.0)).is_none(), "Nacht ohne Wetter");
    let mut w = world(4, "dawn", 1.0);
    w.weather_cfg = None;
    assert!(Tide::of(&w).is_none(), "Welt ohne Wetter");
    let mut w = world(3, "night", 50.0);
    w.weather = Some(WeatherState {
        kind: WeatherKind::Taifun,
        phase: WeatherPhase::Active,
    });
    assert!(Tide::of(&w).is_none(), "Taifun");
}
