//! B-1374: Die Burg bleibt im geteilten Bild ganz sichtbar.

use std::rc::Rc;

use k3c_data::look::current;
use k3c_sim::state::{Castle, Player, World};
use serde_json::Value;

use super::super::{Cameras, cells};
use crate::art::pngio::read_png;
use crate::view::cell::{Rectangle, rect};
use crate::view::frame::{Frame, Seat, Stage};

const ART: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../public/grafik/gemalt");
const WORLDS: [&str; 4] = ["standard", "britannien", "nil", "sengoku"];
const CASTLE_X: f64 = 100.0;

fn window() -> Rectangle {
    rect(0, 0, 1920, 1080)
}

fn frame(level: i64, xs: &[f64]) -> Frame {
    let world = World {
        width_units: 200.0,
        hub_level: level,
        castle: Castle {
            x: CASTLE_X,
            ..Castle::default()
        },
        players: (1..)
            .zip(xs)
            .map(|(id, &x)| Player {
                id,
                index: id,
                x,
                ..Player::default()
            })
            .collect(),
        ..World::default()
    };
    Frame {
        stages: vec![Stage {
            world: Some(Rc::new(world)),
            ..Stage::default()
        }],
        seats: (0..)
            .zip(1..=xs.len())
            .map(|(player, monarch)| Seat {
                player,
                monarch: monarch as i64,
                ..Seat::default()
            })
            .collect(),
        ..Frame::default()
    }
}

/// Ein Takt: Maßstab und Fenster-y der Burg-Oberkante je Zelle.
fn step(cams: &mut Cameras, f: &Frame, height: f64) -> Vec<(f64, f64, f64)> {
    let mut all = Vec::new();
    cells(&mut all, window(), f);
    cams.follow(&mut all, f);
    all.iter()
        .map(|c| (c.camera.scale, c.screen_y(height), c.rect.min.y as f64))
        .collect()
}

#[test]
fn oberkante_der_burg_liegt_in_jeder_stufe_und_welt_im_geteilten_bild() {
    let s = current().split_castle;
    for world in WORLDS {
        for level in 1..=5 {
            let height = s.height_units.of(world, level);
            let mut f = frame(level, &[CASTLE_X, CASTLE_X + s.full_units]);
            f.route = vec![crate::view::frame::RouteIsland {
                id: f.campaign.island.clone(),
                world: world.to_string(),
                ..Default::default()
            }];
            for (i, (_, top, cell_top)) in step(&mut Cameras::default(), &f, height).iter().enumerate() {
                assert!(top >= cell_top, "{world} Stufe {level} Zelle {i}: Spitze bei {top}");
            }
        }
    }
}

#[test]
fn fern_der_burg_und_allein_bleibt_der_masstab() {
    let far = CASTLE_X + current().split_castle.none_units;
    let mut plain = Vec::new();
    for xs in [&[far, far][..], &[CASTLE_X][..]] {
        let f = frame(5, xs);
        cells(&mut plain, window(), &f);
        for (got, want) in step(&mut Cameras::default(), &f, 0.0).iter().zip(&plain) {
            assert!((got.0 - want.camera.scale).abs() < 1e-9, "{} Spieler", xs.len());
        }
    }
}

#[test]
fn nur_die_haelfte_vor_der_burg_zoomt() {
    let f = frame(5, &[CASTLE_X, CASTLE_X + 80.0]);
    let got = step(&mut Cameras::default(), &f, 0.0);
    assert!(got[0].0 < got[1].0 * 0.8, "{got:?}");
}

/// Ritt von weit weg zur Burg und zurück: nie ein Sprung, gleiche Stelle gleicher Maßstab (kein Pumpen).
#[test]
fn uebergang_ist_stetig() {
    let mut cams = Cameras::default();
    let path: Vec<f64> = (0..=200)
        .map(|i| 50.0 - 0.25 * f64::from(i))
        .chain((0..=200).map(|i| 0.25 * f64::from(i)))
        .map(|d| CASTLE_X + d)
        .collect();
    let mut last: Option<f64> = None;
    let mut seen = Vec::new();
    for &x in &path {
        let scale = step(&mut cams, &frame(5, &[x, x]), 0.0)[0].0;
        if let Some(l) = last {
            assert!((scale - l).abs() / l < 0.015, "Sprung {l} → {scale} bei {x}");
        }
        last = Some(scale);
        seen.push(scale);
    }
    let (there, back) = seen.split_at(201);
    for (a, b) in there.iter().rev().zip(back).skip(40) {
        assert!((a - b).abs() / b < 0.05, "hin {a}, zurück {b}");
    }
}

/// Der Ausbau vor den Augen zoomt nach, statt zu springen; ein Stufenwechsel (neue Welt) gilt sofort.
#[test]
fn ausbau_zoomt_weich_nach() {
    let mut cams = Cameras::default();
    let before = step(&mut cams, &frame(2, &[CASTLE_X, CASTLE_X]), 0.0)[0].0;
    let after = step(&mut cams, &frame(5, &[CASTLE_X, CASTLE_X]), 0.0)[0].0;
    let goal = step(&mut Cameras::default(), &frame(5, &[CASTLE_X, CASTLE_X]), 0.0)[0].0;
    assert!(
        after < before && (before - after) / before < 0.015,
        "{before} → {after}"
    );
    assert!(goal < after, "{after} gegen {goal}");
}

/// Höchster sichtbarer Punkt über dem Fußpunkt in Units, `None` ohne Bild.
fn painted_height(world: &str, asset: &str, anim: &str) -> Option<f64> {
    let (group, name) = asset.split_once('/').expect("Name");
    let dir = [format!("gebaeude-{world}"), group.to_string()]
        .into_iter()
        .map(|g| std::path::Path::new(ART).join(g).join(name))
        .find(|d| d.join("manifest.json").exists())?;
    let raw = std::fs::read_to_string(dir.join("manifest.json")).ok()?;
    let m: Value = serde_json::from_str(&raw).expect("manifest");
    let a = &m["animationen"][anim];
    let frame = |i: usize| a["rahmen"][i].as_f64().expect("rahmen");
    let h = a["frameH"].as_f64().expect("frameH");
    let img = read_png(&dir.join(a["datei"].as_str().expect("datei"))).expect("png");
    let width = img.width as usize;
    let top = img.pix.as_chunks::<4>().0.iter().position(|p| p[3] > 16)? / width;
    let foot = -frame(1) / frame(3) * h;
    Some((foot - top as f64) / m["masstab"].as_f64().expect("masstab"))
}

/// Die Höhen in data/look.json decken die gemalten Bilder, höchstens 0,2 Units zu reichlich.
#[test]
fn hoehen_der_burg_stimmen_mit_den_bildern() {
    let table = current().split_castle.height_units;
    for world in WORLDS {
        for level in 1..=5_i64 {
            let stand = |n: i64| {
                if n == 1 {
                    "stand".to_string()
                } else {
                    format!("stand.s{n}")
                }
            };
            let mut looks = vec![("gebaeude-paper/hub-geruest", "stand".to_string())];
            for step in 1..=3 {
                if level == 1 {
                    looks.push(("gebaeude-paper/lagerfeuer", stand(step)));
                } else {
                    looks.push(("gebaeude-paper/burg", stand(level)));
                    if step > 1 {
                        looks.push(("gebaeude-paper/burg-ausbau", stand(step)));
                    }
                }
            }
            let tall = looks
                .iter()
                .filter_map(|(a, anim)| painted_height(world, a, anim))
                .fold(0.0, f64::max);
            if tall == 0.0 {
                let must = std::env::var_os("K3C_PAINTED_REQUIRE").is_some();
                assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
                eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
                return;
            }
            let have = table.of(world, level);
            assert!(
                have >= tall - 1e-6 && have - tall < 0.2,
                "{world} Stufe {level}: {have}, gemalt {tall:.3}"
            );
        }
    }
}
