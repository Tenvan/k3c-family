//! Der gemalte Streifen und die Schadenszone der Simulation sind dieselbe Strecke, und ohne Streifen erscheint die Ebene nicht.

use k3c_data::painted::Row;
use k3c_data::painted_tables::table;
use k3c_level::types::Chunk;
use k3c_platform::Frame as Batch;
use k3c_sim::world::lava::on_lava;

use super::super::level_tests::draw;
use super::super::painted_world_tests::stand_ins;
use super::super::ready::painted_ready;
use super::*;
use crate::art::Painted;
use crate::view::cell::{Cell, new_camera, rect};

/// Welt mit vier Chunks zu 25 Units, der dritte trägt Lava der Breite `width`.
fn world(width: f64) -> SimWorld {
    let mut wd = SimWorld {
        width_units: 100.0,
        ..SimWorld::default()
    };
    wd.biome.id = "ironhold".into();
    wd.biome.lava.width_units = width;
    wd.level.chunk_width_units = 25.0;
    wd.level.chunks = (0..4_u8)
        .map(|i| Chunk {
            kind: if i == 2 { "lava" } else { "gallery" }.into(),
            start_units: f64::from(i) * 25.0,
            ..Chunk::default()
        })
        .collect();
    wd
}

/// Ganze Ansicht und beide Hälften des geteilten Bilds, Kamera bei x.
fn views(x: f64) -> Vec<View> {
    [(0, 1920, 1080, 45.3), (0, 1920, 540, 31.7), (540, 1920, 540, 31.7)]
        .map(|(y, w, h, scale)| {
            let r = rect(0, y, w, h);
            View::new(&Cell {
                rect: r,
                camera: new_camera(r, x, scale),
                ..Cell::default()
            })
        })
        .to_vec()
}

/// Kanten der Schadenszone, mit `on_lava` abgetastet.
fn burning(wd: &SimWorld) -> (f64, f64) {
    let hot: Vec<f64> = (0..10_000)
        .map(|i| f64::from(i) * 0.01)
        .filter(|x| on_lava(wd, *x))
        .collect();
    (hot[0], hot[hot.len() - 1])
}

#[test]
fn streifen_deckt_die_schadenszone_auf_ein_zehntel_unit() {
    for width in [8.0, 5.0, 11.5] {
        let wd = world(width);
        let (from, to) = burning(&wd);
        for cam in [40.0, 62.5, 73.0] {
            for v in views(cam) {
                let t = strip(&v, &wd, 2, MARGIN).expect("Streifen im Bild");
                // Gemalt sind MADE Units um die Mitte, gestreckt mit k
                let half = MADE * UNIT * t.k() / 2.0;
                let (l, r) = (v.units(t.mid - half), v.units(t.mid + half));
                assert!(
                    (l - from).abs() < 0.1 && (r - to).abs() < 0.1,
                    "{l} … {r} statt {from} … {to}"
                );
            }
        }
    }
}

#[test]
fn nur_lava_chunks_im_bild_haben_einen_streifen() {
    let wd = world(8.0);
    let near = &views(62.5)[0];
    assert!([0, 1, 3].iter().all(|i| strip(near, &wd, *i, MARGIN).is_none()));
    assert!(strip(&views(-40.0)[0], &wd, 2, MARGIN).is_none(), "weit außerhalb");
    assert!(strip(near, &world(0.0), 2, MARGIN).is_none(), "Biom ohne Breite");
}

/// Reitet ein Spieler an der Lava vorbei, kommt und geht ihr Schein außerhalb des Bilds: Eine Lampe fehlt nur, wenn ihre
/// Reichweite den Rand nicht mehr erreicht.
#[test]
fn glut_geht_erst_aus_wenn_ihr_schein_draussen_ist() {
    let wd = world(8.0);
    let mid = 62.5_f32;
    let mut seen = [0; 3];
    for i in 0..200_u16 {
        let cam = mid + (f32::from(i) - 100.0) * 0.5;
        let (_, batch) = draw("ironhold", &wd, f64::from(cam));
        let lit = batch.lamps().iter().filter(|l| l.color == EMBER).count();
        // Beide Lampen sitzen 2 Units neben der Mitte des Streifens
        let reach = |x: f32| ((x - cam) * UNIT).abs() < MID + LAMP.1;
        let due = [mid - 2.0, mid + 2.0].into_iter().filter(|x| reach(*x)).count();
        assert!(lit >= due, "Kamera {cam}: {lit} Lampen statt {due}");
        seen[due] += 1;
    }
    assert!(seen.iter().all(|n| *n > 0), "der Weg führt über beide Ränder: {seen:?}");
}

fn drawn(art: &Painted) -> Vec<Drawn> {
    let rows: Vec<Row> = table("ironhold").expect("Tabelle").places["lava"].clone();
    let one = |row: Row| Drawn {
        clips: vec![art.still(&row.piece).expect("Stück")],
        second: Vec::new(),
        also: None,
        margin: 0.0,
        row,
    };
    rows.into_iter().map(one).collect()
}

#[test]
fn ohne_streifen_gilt_die_ebene_nicht_als_gemalt() {
    let e = check("ironhold", &[]).expect_err("Lava ohne Bild");
    assert!(e.contains("ironhold.json") && e.contains("places.lava"), "{e}");
    let art = stand_ins("ironhold", &mut Batch::new());
    let mut rows = drawn(&art);
    assert_eq!(check("ironhold", &rows), Ok(()));
    assert!(check("ironhold", &rows[..1]).is_err(), "Ufer fehlt");
    rows[0].clips.clear();
    assert!(check("ironhold", &rows).is_err(), "Bild fehlt");
    for level in ["forest", "cave", "mine", "crystal"] {
        assert_eq!(check(level, &[]), Ok(()), "{level} hat keine Lava");
    }
}

/// Die ausgelieferte Datei nennt die Stücke des Streifens, und der Lader verlangt sie.
#[test]
fn lader_verlangt_die_stuecke_des_streifens() {
    let names = table("ironhold").expect("Tabelle").pieces();
    for id in ["eisen/lava-weg", "eisen/lava-ufer", "eisen/lava-rand"] {
        assert!(names.iter().any(|n| n == id), "{id} fehlt in {names:?}");
    }
    assert!(painted_ready("ironhold", "", &Painted::of([])).is_err());
}
