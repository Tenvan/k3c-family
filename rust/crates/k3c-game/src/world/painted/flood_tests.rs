//! Gemalte Flut: Der Fluss steigt über das Ufer, der Streifen dahinter schließt lückenlos an, bleibt am Rand der Zone flach und zeichnet ohne Flut nichts.

use k3c_platform::{Canvas, Frame as Batch, Kind, PaintInst, TexId};
use k3c_sim::state::Player;
use k3c_sim::state::weather_view::{FloodZone, WeatherKind, WeatherPhase, WeatherState};

use super::super::level_tests::{PARTS, world};
use super::super::painted_world_tests::stand_ins;
use super::super::{Env, Levels};
use super::*;
use crate::view::cell::{Cell, new_camera, rect};

const EDGE: f64 = 24.0;

/// Künstliche Blätter der Flut, je mit eigener Textur; `gone` fehlt.
fn sheets(art: &mut Painted, batch: &mut Batch, gone: &str) -> Vec<(&'static str, TexId)> {
    let mut add = |id: &str, anim: &'static str, (w, h, foot)| {
        if anim == gone {
            return None;
        }
        let tex = batch.texture(&[255; 16], 2, 2);
        art.add(
            id,
            anim,
            Clip {
                tex,
                glow: None,
                frames: 1,
                fps: 1.0,
                w,
                h,
                columns: 1,
                foot,
                density: UNIT,
                stride: 0.0,
            },
        );
        Some((anim, tex))
    };
    [
        add(SHEET, "vorn", (512.0, 80.0, (0.0, LIP))),
        add(SHEET, "hinten", (512.0, 36.0, (0.0, 14.0))),
        add(SPLASH, "idle", (112.0, 40.0, (56.0, 15.0))),
        add(SPLASH, "lauf", (100.0, 58.0, (50.0, 46.0))),
    ]
    .into_iter()
    .flatten()
    .collect()
}

/// Welt mit einer Flut am linken Rand, `seconds` nach Beginn der Nacht, und einem Spieler bei `x`.
fn flooded(seconds: f64, x: f64) -> SimWorld {
    let mut w = world("night", None);
    w.weather = Some(WeatherState {
        kind: WeatherKind::Flut,
        phase: WeatherPhase::Active,
    });
    w.flood_zones = vec![FloodZone { from: 0.0, to: EDGE }];
    w.cycle.progress = seconds / 100.0;
    w.cycle.seconds_left = 100.0 - seconds;
    w.players = vec![Player {
        x,
        vx: 1.0,
        ..Player::default()
    }];
    w
}

/// Gezeichnete Stücke je Blatt vor und nach dem Fluss, Ausschnitt bei `at`.
struct Shown {
    before: Vec<(&'static str, PaintInst)>,
    after: Vec<(&'static str, PaintInst)>,
    surge: Surge,
    /// Punkte des Vorbilds zwischen zwei Stellen des Hubs.
    step: f32,
}

impl Shown {
    /// Wasserlinie des Flusses je Stelle: `(x, y)` in Punkten des Vorbilds.
    fn line(&self) -> Vec<(f32, f32)> {
        let at = |(i, h): (usize, &f32)| (self.surge.x + self.step * i as f32, REST - h);
        self.surge.lift.iter().enumerate().map(at).collect()
    }
}

fn drawn(wd: &SimWorld, at: f64) -> Shown {
    drawn_without(wd, at, "")
}

/// Wie [`drawn`], aber das Blatt `gone` der Flut fehlt.
fn drawn_without(wd: &SimWorld, at: f64, gone: &str) -> Shown {
    crate::view::cell::set_world_share_source(|| k3c_data::look::current().world_share);
    let mut batch = Batch::new();
    let mut art = stand_ins("forest", &mut batch);
    let own = sheets(&mut art, &mut batch, gone);
    let r = rect(0, 0, 1920, 1080);
    let cell = Cell {
        rect: r,
        camera: new_camera(r, at, f64::from(UNIT)),
        ..Cell::default()
    };
    let light = crate::world::light::load_light();
    let e = Env {
        wd,
        cell: &cell,
        clock: 41.3,
        fade: 0.0,
        light: &light,
        wid: "nil",
        flood: Flood::of(&art, wd, 41.3),
    };
    let mut levels = Levels::default();
    batch.begin();
    k3c_data::look::with_profile("k2c", || {
        for p in PARTS {
            levels.get("forest", "", &art).expect("Wald").draw(p, &mut batch, &e);
        }
    });
    batch.finish();
    let water = batch.runs().iter().position(|r| r.kind == Kind::Water).expect("Fluss");
    let pick = |runs: &[k3c_platform::Run]| {
        let mut out = Vec::new();
        for r in runs.iter().filter(|r| matches!(r.kind, Kind::Paint(_))) {
            if let Some((name, _)) = own.iter().find(|(_, t)| r.tex == Some(*t)) {
                let all = &batch.paint_calls()[r.first as usize..(r.first + r.count) as usize];
                out.extend(all.iter().map(|p| (*name, *p)));
            }
        }
        out
    };
    Shown {
        before: pick(&batch.runs()[..water]),
        after: pick(&batch.runs()[water..]),
        surge: batch.scene_calls()[0].scene.surge,
        step: 1920.0 / SURGE_STEPS,
    }
}

/// Rand der Fläche über ihrer Wasserlinie (Bezugslinie des Blatts).
const LIP: f32 = 8.0;

/// `[links, Linie links, Linie rechts, unten links, rechts]` in Punkten des Vorbilds; die Zelle steht im Maßstab 1.
fn shape(p: &PaintInst, cell_ground: f32) -> [f32; 5] {
    let up = |y: f32| y - cell_ground + WALK;
    let ([a, _, c, d], [x, y, ..]) = (p.rows[0], p.rows[1]);
    [x, up(y) + LIP, up(y + c) + LIP, up(y + d), x + a]
}

fn ground() -> f32 {
    let r = rect(0, 0, 1920, 1080);
    let cell = Cell {
        rect: r,
        camera: new_camera(r, 0.0, f64::from(UNIT)),
        ..Cell::default()
    };
    k3c_data::look::with_profile("k2c", || cell.ground_y() as f32)
}

fn bodies(l: &[(&'static str, PaintInst)]) -> Vec<[f32; 5]> {
    let y = ground();
    let mut out: Vec<_> = l
        .iter()
        .filter(|(n, _)| *n == "vorn")
        .map(|(_, p)| shape(p, y))
        .collect();
    out.sort_by(|a, b| a[0].total_cmp(&b[0]));
    out
}

/// Kein trockener Streifen: In der Zone steht der Fluss selbst über den Füßen, der Streifen dahinter reicht bis unter ihn.
#[test]
fn reicht_ohne_luecke_von_der_wiese_bis_in_den_fluss() {
    let s = drawn(&flooded(50.0, 10.0), 12.0);
    let deep: Vec<_> = s.line().into_iter().filter(|(x, _)| *x < 960.0 + 9.0 * UNIT).collect();
    assert!(deep.len() > 23, "{}", deep.len());
    for (x, y) in &deep {
        assert!((WALK - 50.0..WALK - 38.0).contains(y), "bis an den Bauch: {x} {y}");
    }
    let l = bodies(&s.before);
    for r in l.iter().filter(|r| r[4] < 960.0 + 9.0 * UNIT) {
        assert!(r[1] < WALK - 45.0 && r[3] > WALK - 28.0, "Wiese bis Fluss: {r:?}");
    }
    for w in l.windows(2) {
        assert!((w[0][4] - w[1][0]).abs() < 0.1, "Spalten schließen an: {w:?}");
        assert!((w[0][2] - w[1][1]).abs() < 0.2, "Oberkante ohne Stufe: {w:?}");
    }
}

/// An der Kante der Sperre bricht das Wasser: Schaum von der Wiese bis zum Fluss, sonst nirgends.
#[test]
fn kante_der_sperre_ist_zu_sehen() {
    let s = drawn(&flooded(50.0, 60.0), EDGE);
    let foam: Vec<f32> = s
        .after
        .iter()
        .filter(|(n, _)| *n == "lauf")
        .map(|(_, p)| p.rows[1][0] + p.rows[0][0] / 2.0)
        .collect();
    assert!(foam.len() >= 6, "{foam:?}");
    assert!(foam.iter().all(|x| (x - 960.0).abs() < 3.0 * UNIT), "{foam:?}");
    let far = drawn(&flooded(50.0, 60.0), -8.0);
    assert!(far.after.iter().all(|(n, _)| *n != "lauf"), "mitten im Wasser keine");
}

/// Was im Wasser steht, kräuselt es vor den Beinen, nicht dahinter.
#[test]
fn spritzer_liegen_auf_dem_wasser() {
    let s = drawn(&flooded(50.0, 10.0), 12.0);
    // Weiter rechts schäumt die Kante der Sperre
    let near = |p: &PaintInst| p.rows[1][0] < 960.0 + 4.0 * UNIT;
    let legs = |l: &[(&str, PaintInst)]| l.iter().filter(|(n, p)| *n == "lauf" && near(p)).count();
    assert_eq!(
        (legs(&s.before), legs(&s.after)),
        (0, 2),
        "ein Pferd hat zwei Beinpaare"
    );
}

/// Fehlt ein Blatt der Flut, nennt der Merker genau dieses; mit allen Blättern schweigt er.
#[test]
fn fehlendes_flutblatt_meldet_sich() {
    use crate::art::asked;
    let w = flooded(50.0, 10.0);
    let lacks = |gone: &str| {
        asked::take();
        drawn_without(&w, 12.0, gone);
        let flood = |k: &String| k.starts_with(SHEET) || k.starts_with(SPLASH);
        asked::take().into_keys().filter(flood).collect::<Vec<_>>()
    };
    for (id, anim) in [(SHEET, "vorn"), (SHEET, "hinten"), (SPLASH, "idle"), (SPLASH, "lauf")] {
        assert_eq!(lacks(anim), [format!("{id} › {anim} fehlt")]);
    }
    assert!(lacks("").is_empty());
}

#[test]
fn neben_der_zone_seicht_und_ohne_senkrechtes_ende() {
    let l = drawn(&flooded(50.0, 10.0), EDGE + 4.0).line();
    let steep = l.windows(2).map(|w| ((w[1].1 - w[0].1) / (w[1].0 - w[0].0)).abs());
    assert!(steep.fold(0.0, f32::max) < 0.7, "nirgends eine Wand");
    assert!(l[39].1 > WALK + 10.0, "endet unten an der Böschung: {:?}", l[39]);
}

#[test]
fn trockene_figuren_kraeuseln_nichts_und_ohne_flut_ist_nichts_da() {
    let dry = drawn(&flooded(50.0, 60.0), 60.0);
    assert!(dry.after.iter().all(|(n, _)| *n != "lauf"), "trockener Weg");
    let calm = drawn(&world("night", None), 12.0);
    assert!(calm.before.is_empty() && calm.after.is_empty());
    assert_eq!(calm.surge, Surge::default(), "der Fluss bleibt auf den Punkt gleich");
}

/// Zu zweit hat jede Hälfte ihre eigene Szene: Eine zeigt die Flut, die andere den Rest der Insel.
#[test]
fn jede_haelfte_rechnet_fuer_ihren_ausschnitt() {
    let w = flooded(50.0, 10.0);
    let (wet, dry) = (drawn(&w, 12.0), drawn(&w, 70.0));
    let top = |s: &Shown| s.line().iter().map(|p| p.1).fold(f32::MAX, f32::min);
    assert!(
        top(&wet) < WALK - 38.0 && top(&dry) > WALK + 10.0,
        "{} {}",
        top(&wet),
        top(&dry)
    );
}

/// Steigen über die Höhe: Die Linie wandert vom Bett herauf, nichts wird eingeblendet.
#[test]
fn steigt_ueber_die_hoehe_nicht_ueber_die_deckung() {
    let tops: Vec<f32> = [0.0, 0.7, 1.4, 2.5]
        .map(|seconds| {
            let s = drawn(&flooded(seconds, 60.0), 12.0);
            let alpha = s.before.iter().filter(|(n, _)| *n == "vorn").map(|(_, p)| p.rows[4][3]);
            assert!(alpha.fold(1.0, f32::min) > 0.95, "nicht eingeblendet");
            s.line()[5].1
        })
        .to_vec();
    assert!(tops.windows(2).all(|w| w[1] < w[0] - 0.5), "{tops:?}");
}

/// Beim Anschwellen und Abfließen versinkt die Uferkante stetig: am Anfang ganz da, vor dem ersten Hochwasser verschwunden.
#[test]
fn uferkante_versinkt_mit_dem_fluss() {
    let art = Painted::default();
    let bank = |day: i64, phase: &str, progress: f64| {
        let mut w = world(phase, None);
        w.weather = Some(WeatherState {
            kind: WeatherKind::Flut,
            phase: WeatherPhase::Forecast,
        });
        (w.cycle.day, w.cycle.progress, w.cycle.seconds_left) = (day, progress, 60.0);
        Flood::of(&art, &w, 0.0).map_or(1.0, |f| f.bank())
    };
    assert!(bank(3, "dawn", 0.0) >= 1.0 && bank(3, "dusk", 1.0) <= 0.0);
    let all: Vec<f32> = ["dawn", "day", "dusk"]
        .iter()
        .flat_map(|p| (0..=50).map(move |i| (*p, f64::from(i) / 50.0)))
        .map(|(p, i)| bank(3, p, i))
        .collect();
    assert!(all.windows(2).all(|w| w[1] <= w[0] && w[0] - w[1] < 0.1), "{all:?}");
}
