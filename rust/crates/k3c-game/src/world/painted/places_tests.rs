//! Orte je Chunk-Art: Jede Art ist genannt, Orte halten Abstand, liegen fest und hinter dem Weg, Strecken haben keine Fuge.

use std::rc::Rc;

use k3c_data::painted::Row;
use k3c_data::painted_tables::{table, with_table};
use k3c_data::{Source, biome};
use k3c_level::types::Chunk;
use k3c_platform::{Frame as Batch, PaintInst};
use k3c_sim::campaign::new_world;
use k3c_sim::world::Options;

use super::super::painted_world_tests::stand_ins;
use super::super::{Env, Keep, Levels};
use super::*;
use crate::view::cell::{Cell, new_camera, rect};
use crate::world::Part;

const LEVELS: [&str; 5] = ["forest", "cave", "mine", "ironhold", "crystal"];

/// Eine Zeile `place` mit einem Bild von `wide` Units Breite.
fn site(chunk: &str, wide: f32) -> Site {
    let clip = Clip {
        tex: k3c_platform::TexId(1),
        glow: None,
        frames: 1,
        fps: 0.0,
        w: wide * 45.3,
        h: 100.0,
        columns: 1,
        foot: (wide * 45.3 / 2.0, 100.0),
        density: 45.3,
        stride: 0.0,
    };
    let row = Row {
        kind: Kind::Place,
        chunk: chunk.to_string(),
        ..Row::default()
    };
    Site {
        chunk: chunk.to_string(),
        rows: vec![Drawn {
            row,
            clips: vec![clip],
            second: Vec::new(),
            also: None,
            margin: 0.0,
        }],
    }
}

/// Chunks zu 50 Units in dieser Folge.
fn world(kinds: &[&str]) -> SimWorld {
    let mut wd = SimWorld {
        seed: "orte".into(),
        width_units: 50.0 * kinds.len() as f64,
        ..SimWorld::default()
    };
    wd.level.chunk_width_units = 50.0;
    let chunk = |(i, k): (u8, &&str)| Chunk {
        kind: (*k).to_string(),
        start_units: f64::from(i) * 50.0,
        ..Chunk::default()
    };
    wd.level.chunks = (0..).zip(kinds).map(chunk).collect();
    wd
}

/// AC-01: Jede Chunk-Art aus `data/biomes` steht unter `places`, mit Zeilen oder als leere Liste („ohne“), und sonst keine.
#[test]
fn jede_chunk_art_ist_genannt() {
    for level in LEVELS {
        let raw = Source::from_env().read(&format!("biomes/{level}.json")).expect("Biom");
        let b = biome::load(level, &raw).expect("Biom");
        let mut want: Vec<&String> = b.chunk_weights.0.iter().map(|e| &e.key).collect();
        want.sort();
        let t = table(level).expect("Tabelle");
        let have: Vec<&String> = t.places.keys().collect();
        assert_eq!(have, want, "data/painted/{level}.json: places");
    }
}

/// AC-43, AC-51, AC-60: Die eigenen Chunk-Arten der Tiefen bringen mindestens eine Zeile mit, keine ist „ohne“.
#[test]
fn chunk_arten_der_tiefen_haben_stuecke() {
    for (level, kinds) in [
        ("mine", &["shaft", "rails", "oreVein"][..]),
        ("ironhold", &["gallery", "forge", "lava"][..]),
        ("crystal", &["grotto", "geode"][..]),
    ] {
        let t = table(level).expect("Tabelle");
        for kind in kinds {
            let rows = t.places.get(*kind).map_or(0, Vec::len);
            assert!(rows > 0, "data/painted/{level}.json: places.{kind} ist leer");
        }
    }
}

/// AC-02: In echten Leveln steht kein Ort näher an Bauplatz, Rohstoff, Portal oder Ausgang, als er breit ist.
#[test]
fn orte_halten_abstand_zu_bauplaetzen_und_rohstoffen() {
    for (depth, level) in (0_i64..).zip(LEVELS) {
        let (mut all, mut some) = (0, 0);
        for n in 0..12 {
            let wd = new_world(depth, &format!("ort-{n}"), Options::default()).expect("Welt");
            let kinds: std::collections::BTreeSet<_> = wd.level.chunks.iter().map(|c| c.kind.clone()).collect();
            let sites: Vec<Site> = kinds.iter().map(|k| site(k, 6.0)).collect();
            let mut keep = Keep::default();
            keep.update(&wd);
            let mut p = Places::default();
            p.update(&wd, &sites, &keep.places);
            all += wd.level.chunks.len();
            some += p.spots.len();
            let sites_x = wd.sites.iter().map(|s| s.x);
            let taken: Vec<f64> = sites_x
                .chain(wd.nodes.iter().map(|n| n.x))
                .chain(wd.portals.clone())
                .collect();
            for s in &p.spots {
                let c = &wd.level.chunks[usize::try_from(s.chunk).expect("Nummer")];
                assert!(taken.iter().all(|t| (t - s.x).abs() >= 4.0), "{level}: Ort bei {}", s.x);
                let half = wd.level.chunk_width_units / 2.0;
                assert!(
                    (c.start_units + half - s.x).abs() <= half - 4.0,
                    "{level}: verlässt den Chunk"
                );
            }
        }
        eprintln!("🪜 {level}: {some} von {all} Chunks mit Ort (6 Units breit)");
        assert!(
            level == "forest" || some * 2 >= all,
            "{level}: nur {some} von {all} Orten finden Platz"
        );
    }
}

/// Ein Bau nach dem ersten Bild verschiebt keinen Ort, eine neue Welt sucht neu.
#[test]
fn orte_liegen_fest() {
    let mut wd = world(&["halle", "gang"]);
    let sites = [site("halle", 6.0)];
    let mut p = Places::default();
    p.update(&wd, &sites, &[24.0]);
    let first = p.spots.clone();
    assert_eq!((first.len(), first[0].x), (1, 28.0), "rückt gerade so weit wie nötig");
    p.update(&wd, &sites, &[24.0, 28.0]);
    assert_eq!(p.spots, first);
    wd.seed = "neu".into();
    p.update(&wd, &sites, &[24.0, 28.0]);
    assert_eq!(p.spots[0].x, 20.0);
    wd.seed = "voll".into();
    let full: Vec<f64> = (0..50).map(f64::from).collect();
    p.update(&wd, &sites, &full);
    assert!(p.spots.is_empty(), "kein Platz, kein Ort");
}

/// Zeichnet eine Welt der Mine mit eigenen Orten; liefert die Stücke der Teile.
fn drawn(wd: &SimWorld, places: &serde_json::Value, parts: &[Part], cell: &Cell) -> (Vec<PaintInst>, usize) {
    crate::view::cell::set_world_share_source(|| k3c_data::look::current().world_share);
    let raw = Source::from_env().read("painted/mine.json").expect("mine.json");
    let mut v: serde_json::Value = serde_json::from_str(&raw).expect("JSON");
    v["places"] = places.clone();
    for l in ["mid", "near", "path", "over"] {
        if l != "near" {
            v["rows"][l] = serde_json::json!([]);
        }
    }
    v["lamps"] = serde_json::json!([]);
    let t = k3c_data::painted::load("mine", &v.to_string()).map_err(|e| e.to_string());
    let e = Env {
        wd,
        cell,
        clock: 1.0,
        fade: 0.0,
        light: &crate::world::light::load_light(),
        wid: "",
        flood: None,
    };
    let mut batch = Batch::new();
    with_table("mine", t.map(Rc::new), || {
        let art = stand_ins("mine", &mut batch);
        let mut levels = Levels::default();
        batch.begin();
        k3c_data::look::with_profile("k2c", || {
            for p in parts {
                levels
                    .get("mine", "", &art)
                    .expect("Ebene offen")
                    .draw(*p, &mut batch, &e);
            }
        });
        batch.finish();
    });
    (batch.paint_calls().to_vec(), batch.lamps().len())
}

fn cell(x: f64) -> Cell {
    let r = rect(0, 0, 1920, 1080);
    Cell {
        rect: r,
        camera: new_camera(r, x, 45.3),
        ..Cell::default()
    }
}

/// Gleise über zwei Chunks sind eine Strecke: Kante an Kante, bis zu den Enden der beiden Chunks, dahinter nichts.
#[test]
fn gleise_laufen_ohne_fuge_ueber_benachbarte_chunks() {
    let wd = world(&["shaft", "rails", "rails", "shaft"]);
    let rails = serde_json::json!({ "rails": [
        { "kind": "strip", "piece": "mine/probegleis", "art": "bank", "y": 630, "alpha": 0.123 }
    ] });
    // An der Naht der beiden Chunks, am linken und am rechten Ende
    for (x, from, to) in [(100.0, 78.9, 121.1), (50.0, 50.0, 71.1), (150.0, 128.9, 150.0)] {
        let c = cell(x);
        let (paints, _) = drawn(&wd, &rails, &[Part::Far, Part::Near], &c);
        let mut tiles: Vec<(f64, f64)> = paints
            .iter()
            .filter(|p| (p.rows[4][3] - 0.123).abs() < 1e-6)
            .map(|p| (f64::from(p.rows[1][0]), f64::from(p.rows[1][0] + p.rows[0][0])))
            .map(|(a, b)| (c.camera.world_x(a), c.camera.world_x(b)))
            .collect();
        tiles.sort_by(|a, b| a.0.total_cmp(&b.0));
        assert!(
            tiles.windows(2).all(|w| (w[0].1 - w[1].0).abs() < 0.01),
            "Fuge: {tiles:?}"
        );
        let (l, r) = (tiles[0].0, tiles[tiles.len() - 1].1);
        assert!(
            l <= from + 0.01 && r >= to - 0.01,
            "{l} … {r} deckt {from} … {to} nicht"
        );
        assert!(l > 49.99 && r < 150.01, "ragt hinaus: {l} … {r}");
    }
}

/// Schichten: `mid` und `near` liegen vor den Figuren im Bild früher, `path` danach; Lampen und Streuung nur in ihrer Art.
#[test]
fn schichten_lampen_und_streuung_folgen_der_chunk_art() {
    let row = |kind: &str, list: &str, alpha: f32| {
        serde_json::json!({ "kind": kind, "list": list, "piece": "mine/probe", "art": "body", "y": 620, "alpha": alpha, "size": 0.2,
            "step": 200, "seed": 3, "lamp": { "color": "#ffffff", "radius": 100, "k": 0.5 } })
    };
    let places = serde_json::json!({ "shaft": [row("place", "path", 0.31), row("place", "mid", 0.32), row("scatter", "near", 0.33)] });
    let count = |wd: &SimWorld, part: Part| {
        let (paints, lamps) = drawn(wd, &places, &[Part::Far, part], &cell(75.0));
        let n = |a: f32| paints.iter().filter(|p| (p.rows[4][3] - a).abs() < 1e-6).count();
        (n(0.31), n(0.32), n(0.33), lamps)
    };
    let here = world(&["rails", "shaft", "rails"]);
    let (path, mid, near) = (
        count(&here, Part::Ground),
        count(&here, Part::Mid),
        count(&here, Part::Near),
    );
    assert_eq!((path.0, path.1, path.2), (1, 0, 0));
    assert_eq!((mid.0, mid.1, mid.2), (0, 1, 0));
    assert!(near.0 == 0 && near.1 == 0 && near.2 > 5, "{near:?}");
    assert!(near.3 >= 2 + near.2, "jeder Ort und jeder Platz leuchtet: {near:?}");
    let away = world(&["rails", "rails", "shaft"]);
    assert_eq!(
        count(&away, Part::Ground).0 + count(&away, Part::Mid).1 + count(&away, Part::Near).2,
        0
    );
}

/// Ein Ort mit `regions` steht und leuchtet nur in seinen Gegenden, auch im Übergang ganz oder gar nicht.
#[test]
fn orte_folgen_ihrer_gegend() {
    let names: Vec<String> = table("mine")
        .expect("Mine")
        .regions
        .iter()
        .map(|r| r.name.clone())
        .collect();
    let wd = world(&["shaft"; 12]);
    let mut regions = crate::world::painted::regions::Regions::default();
    regions.update(&wd, &table("mine").expect("Mine").regions);
    let row = |list: &[String]| {
        serde_json::json!({ "shaft": [{ "kind": "place", "list": "mid", "piece": "mine/probe", "art": "body", "y": 620, "alpha": 0.32,
            "size": 0.2, "regions": list, "lamp": { "color": "#ffffff", "radius": 100, "k": 0.5 } }] })
    };
    let seen = |list: &[String], x: f64| {
        let (paints, lamps) = drawn(&wd, &row(list), &[Part::Far, Part::Mid], &cell(x));
        (
            paints.iter().filter(|p| (p.rows[4][3] - 0.32).abs() < 1e-6).count(),
            lamps,
        )
    };
    let mut hidden = 0;
    for x in (0..12).map(|i| f64::from(i) * 50.0 + 25.0) {
        let all = seen(&names, x);
        assert_eq!(all.0, 1, "in jeder Gegend erlaubt, bei {x}");
        let each: Vec<_> = names.iter().map(|n| seen(std::slice::from_ref(n), x)).collect();
        assert_eq!(
            each.iter().map(|e| e.0).sum::<usize>(),
            1,
            "bei {x} genau eine Gegend: {each:?}"
        );
        for (k, e) in each.iter().enumerate() {
            assert_eq!(e.1 + 1 - e.0, all.1, "die Lampe folgt dem Stück, bei {x}");
            let share = regions.share(1 << k, x);
            assert!(
                (e.0 == 1) == (share > 0.5) || (0.01..0.99).contains(&share),
                "{x}: {} {share}",
                names[k]
            );
            hidden += usize::from(e.0 == 0);
        }
    }
    assert!(hidden > 0);
}
