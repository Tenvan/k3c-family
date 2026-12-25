//! Gemaltes Wetter: Regen über die ganze Zelle, Sand nur im Sturm, unter Tage nichts.

use k3c_platform::{Canvas, Frame as Sheet, Scene, TexId};
use k3c_sim::state::weather_view::{WeatherKind, WeatherPhase, WeatherState};
use k3c_sim::state::{ActiveEvent, World};

use super::*;
use crate::art::effect_sheets::SHEETS;
use crate::art::{Clip, Painted};
use crate::view::cell::{Cell, new_camera, rect};

fn tile(w: f32, h: f32) -> Clip {
    Clip {
        tex: TexId(0),
        glow: None,
        frames: 1,
        fps: 1.0,
        w,
        h,
        columns: 1,
        foot: (0.0, 0.0),
        density: UNIT,
        stride: 0.0,
    }
}

fn art() -> Painted {
    let t = tile(400.0, 300.0);
    let mut out = Painted::default();
    for (id, anim) in SHEETS
        .into_iter()
        .chain([(CLOUDS, IDLE), (SAND, "fern"), (SAND, "nah")])
    {
        out.add(id, anim, t);
    }
    out
}

fn cell() -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        rect: r,
        camera: new_camera(r, 20.0, f64::from(UNIT)),
        ..Cell::default()
    }
}

/// Zeichnet mit `f` und liefert je Stück `[links, oben, breit, hoch]` in logischen Pixeln.
fn drawn(art: &Painted, f: impl FnOnce(&mut Show)) -> Vec<[f32; 4]> {
    drawn_at(art, 1.3, f)
}

fn drawn_at(art: &Painted, clock: f64, f: impl FnOnce(&mut Show)) -> Vec<[f32; 4]> {
    paints(art, clock, f).into_iter().map(|(r, _)| r).collect()
}

/// Wie [`drawn`], dazu die Deckkraft je Stück.
fn strips(art: &Painted, f: impl FnOnce(&mut Show)) -> Vec<([f32; 4], f32)> {
    paints(art, 1.3, f)
}

fn paints(art: &Painted, clock: f64, f: impl FnOnce(&mut Show)) -> Vec<([f32; 4], f32)> {
    let c = cell();
    let mut dst = Sheet::new();
    dst.set_scene_support(true);
    dst.begin();
    dst.texture_pair(&[255; 40 * 50 * 4], None, 40, 50);
    dst.clip(Some(c.rect.to_rect()));
    dst.scene(&Scene::default());
    f(&mut Show::new(art, &mut dst, &c, clock));
    assert_eq!(
        dst.clip_area(),
        Some(c.rect.to_rect()),
        "die gemalte Szene behält ihren Ausschnitt"
    );
    dst.finish();
    let list = dst.paint_calls().iter();
    list.map(|p| ([p.rows[1][0], p.rows[1][1], p.rows[0][0], p.rows[0][3]], p.rows[4][3]))
        .collect()
}

fn weather(kind: WeatherKind, depth: i64) -> World {
    let mut w = World {
        weather: Some(WeatherState {
            kind,
            phase: WeatherPhase::Active,
        }),
        width_units: 100.0,
        ..World::default()
    };
    w.biome.depth = depth;
    w
}

#[test]
fn regen_und_wind_decken_die_ganze_zelle() {
    let list = drawn(&art(), |s| s.weather_front(&weather(WeatherKind::Taifun, 0)));
    assert!(!list.is_empty());
    for (x, y) in [
        (1.0, 1.0),
        (1919.0, 1.0),
        (960.0, 540.0),
        (1.0, 1079.0),
        (1919.0, 1079.0),
    ] {
        let hits = list
            .iter()
            .filter(|r| r[0] <= x && x <= r[0] + r[2] && r[1] <= y && y <= r[1] + r[3]);
        assert!(hits.count() >= 3, "fern, Wind, nah bei {x},{y}");
    }
}

#[test]
fn sand_nur_im_sandsturm_und_nichts_unter_tage() {
    let mut w = World::default();
    w.cycle.phase = "night".to_string();
    assert!(drawn(&art(), |s| s.weather_front(&w)).is_empty());
    w.night_events = vec![ActiveEvent {
        id: "sandstorm".to_string(),
        seconds_left: 60.0,
    }];
    assert!(!drawn(&art(), |s| s.weather_front(&w)).is_empty());
    w.biome.depth = 1;
    assert!(drawn(&art(), |s| s.weather_front(&w)).is_empty());
    let deep = weather(WeatherKind::Flut, 1);
    assert!(drawn(&art(), |s| s.weather_front(&deep)).is_empty());
}

#[test]
fn ohne_alle_blaetter_bleibt_es_bei_den_linien() {
    assert!(complete(&art()));
    let part = Painted::of([(RAIN, "nah", tile(400.0, 300.0))]);
    assert!(!complete(&part));
    let w = weather(WeatherKind::Taifun, 0);
    assert!(drawn(&part, |s| s.weather_front(&w)).is_empty());
}

#[test]
fn sandschleier_und_schwaden_lassen_die_figuren_frei() {
    let ground = crate::art::brush::WALK;
    for (top, bottom) in clear_bands(ground - 700.0, ground + 400.0) {
        assert!(
            bottom <= ground - 3.0 * UNIT + 0.5 || top >= ground + 0.4 * UNIT,
            "Band frei"
        );
        assert!(bottom > top);
    }
}

/// Die Schwaden laufen an den Figuren weich aus: Kein Streifen beginnt oder endet dort sichtbar.
#[test]
fn schwaden_enden_ohne_kante() {
    let mut w = World::default();
    w.cycle.phase = "night".to_string();
    w.night_events = vec![ActiveEvent {
        id: "sandstorm".to_string(),
        seconds_left: 60.0,
    }];
    let shade = |f: &dyn Fn(&mut Show)| {
        let mut rows: Vec<(f32, f32)> = strips(&art(), f).into_iter().map(|(r, a)| (r[1], a)).collect();
        rows.sort_by(|a, b| a.0.total_cmp(&b.0));
        rows.dedup_by(|a, b| (a.0 - b.0).abs() < 0.01);
        rows
    };
    let behind = shade(&|s| s.sand_sky());
    let front = shade(&|s| s.clouds_near(1.3));
    for (edge, rows) in [(behind.last(), &behind), (front.first(), &front)] {
        assert!(edge.is_some_and(|(_, a)| *a < 0.05), "am Rand klar: {edge:?}");
        assert!(rows.iter().any(|(_, a)| *a >= 1.0), "sonst ganz da");
        assert!(
            rows.windows(2).all(|r| (r[0].1 - r[1].1).abs() < 0.08),
            "ohne Stufe: {rows:?}"
        );
    }
}

#[test]
fn boeen_schwellen_langsam_an_und_ab() {
    let samples: Vec<f32> = (0..600).map(|i| gust(f64::from(i) / 60.0)).collect();
    assert!(samples.iter().all(|g| (0.2..=1.0).contains(g)));
    let spread = samples.iter().fold(0.0_f32, |m, g| m.max(*g)) - samples.iter().fold(1.0_f32, |m, g| m.min(*g));
    assert!(spread > 0.4, "Böen erkennbar");
    // höchstens drei Wechsel je Sekunde
    let turns = samples
        .windows(3)
        .filter(|w| (w[1] - w[0]) * (w[2] - w[1]) < 0.0)
        .count();
    assert!(turns <= 30, "{turns}");
}
