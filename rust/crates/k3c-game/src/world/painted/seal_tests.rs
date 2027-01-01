//! Siegel des Walds: Prüfsumme aller Zeichenbefehle (Art, Stück, Reihe, Lage, Deckkraft, Szene, Lampen) zu vier Stunden an
//! zwei Orten, ein und zwei Spieler, mit fallenden Bäumen. Entstanden auf dem Stand vor der Teilung in Ebenen (B-1346);
//! Zahlen nur ändern, wenn sich der Wald sichtbar ändern soll (zuletzt B-1531: breiterer Schleier am Waldrand).

use std::fmt::Write as _;
use std::rc::Rc;

use k3c_platform::{Frame as Batch, Kind};
use k3c_sim::state::{ActiveEvent, ResourceNode, Site};

use super::painted_world_tests::library;
use super::*;
use crate::view::cell::{new_camera, rect};
use crate::view::frame::{Seat, Stage};
use crate::world::testutil::cycle;

/// Prüfsummen je Stunde (Morgen, Mittag, Abend, Nacht mit Blutmond): Wald allein, Hub allein, Wald und Hub zu zweit.
const SEALS: [[u64; 3]; 4] = [
    [0x8fe1_7fe1_a1d1_f1b2, 0x0592_4e90_b36a_5837, 0xa455_3f53_204f_0d9d],
    [0x0ee1_1453_712f_63f1, 0x7f4b_ebc3_0782_2129, 0x1584_fec5_4fc7_1948],
    [0x573e_1a9a_34a5_ffcc, 0xc96b_a491_bc4d_5aed, 0xdeb2_fe27_893d_69ba],
    [0x6b91_5675_59cd_5f5b, 0x8b59_2465_45e5_c582, 0x35ec_e8c0_4127_f5ce],
];

/// Stücke des Walds mit der Zahl ihrer Spielarten (0 = ein Stück ohne Nummer).
const FOREST: [(&str, usize); 33] = [
    ("himmel-striche", 0),
    ("wasser-striche", 0),
    ("nebel", 0),
    ("sterne", 0),
    ("mond", 0),
    ("berge-fern", 0),
    ("berge-nah", 0),
    ("wald-fern", 0),
    ("wald-nah", 0),
    ("burg", 0),
    ("burg-hain", 0),
    ("wiese", 0),
    ("ufer", 0),
    ("grasnarbe", 0),
    ("blumen", 0),
    ("blumen-blueten", 0),
    ("wolke", 6),
    ("stamm-tief", 5),
    ("stamm-mitte", 4),
    ("stamm-vorn", 5),
    ("krone", 6),
    ("krone-tief", 3),
    ("laubbaum", 4),
    ("laubbaum-1-stamm", 0),
    ("laubbaum-2-stamm", 0),
    ("laubbaum-3-stamm", 0),
    ("laubbaum-4-stamm", 0),
    ("tanne", 5),
    ("busch", 5),
    ("farn", 3),
    ("fussgras", 3),
    ("bueschel", 5),
    ("schilf", 4),
];
const NEAR: [(&str, usize); 2] = [("vorn-schilf", 4), ("vorn-ast", 3)];

/// Künstliche Stücke mit eigener Textur und Größe je Name, damit jedes an seiner Lage zu erkennen ist.
#[allow(clippy::cast_precision_loss)]
pub(super) fn forest_art(batch: &mut Batch) -> (Painted, Vec<String>) {
    let mut art = Painted::of([]);
    let mut names = Vec::new();
    let all = FOREST.iter().chain(&NEAR).flat_map(|&(id, n)| {
        let many = (1..=n).map(move |i| format!("landschaft/{id}-{i}"));
        many.chain((n == 0).then(|| format!("landschaft/{id}")))
    });
    for (i, id) in all.enumerate() {
        let k = i as f32;
        let mut texture = || {
            names.push(id.clone());
            batch.texture(&[255; 16], 2, 2)
        };
        let clip = crate::art::Clip {
            tex: texture(),
            glow: (id == "landschaft/burg").then(&mut texture),
            frames: 1,
            fps: 0.0,
            w: 300.0 + 37.0 * k,
            h: 200.0 + 11.0 * k,
            columns: 1,
            foot: (150.0 + 9.0 * k, 190.0 + 7.0 * k),
            density: 45.3,
            stride: 0.0,
        };
        art.add_still(&id, clip);
    }
    (art, names)
}

/// Wald von 10 bis 45, einzelne Bäume, Hub mit Burg, Türmen und Portal.
fn world(phase: &str, p: f64, event: Option<&str>) -> SimWorld {
    let tree = |id: i64, x: f64| ResourceNode {
        id,
        kind: "tree".into(),
        x,
        ..ResourceNode::default()
    };
    let mut nodes: Vec<ResourceNode> = (0..28u32)
        .map(|i| tree(i64::from(i) + 1, 10.0 + f64::from(i) * 1.27))
        .collect();
    nodes.extend([tree(90, 58.3), tree(91, 72.0), tree(92, 95.5)]);
    let site = |id: i64, x: f64| Site {
        id,
        kind: "tower".into(),
        x,
        state: "built".into(),
        ..Site::default()
    };
    let mut wd = SimWorld {
        seed: "siegel".into(),
        width_units: 130.0,
        hub_x: 65.0,
        hub_level: 1,
        cycle: cycle(phase, p),
        nodes,
        sites: vec![site(1, 55.0), site(2, 78.0)],
        portals: vec![4.0, 86.0],
        ..SimWorld::default()
    };
    wd.castle.x = 65.0;
    wd.biome.id = "forest".into();
    wd.night_events = event
        .map(|id| ActiveEvent {
            id: id.into(),
            seconds_left: 10.0,
        })
        .into_iter()
        .collect();
    wd
}

/// Zellen an den Orten `xs`: eine ganze oder zwei Hälften im Maßstab der geteilten Ansicht.
#[allow(clippy::cast_possible_wrap)]
fn cells(xs: &[f64]) -> Vec<Cell> {
    let n = xs.len() as i64;
    let scale = if n > 1 { 45.3 * 0.7 } else { 45.3 };
    let one = |(i, x): (i64, &f64)| {
        let r = rect(0, 1080 / n * i, 1920, 1080 / n * (i + 1));
        Cell {
            index: i,
            player: i,
            rect: r,
            camera: new_camera(r, *x, scale),
        }
    };
    (0..).zip(xs).map(one).collect()
}

const PARTS: [Part; 5] = [Part::Far, Part::Mid, Part::Near, Part::Ground, Part::Front];

/// Alle Zeichenbefehle als Text, Zahlen auf 1/64 gerundet.
fn protocol(batch: &Batch, names: &[String], out: &mut String) {
    let n = |out: &mut String, v: f32| {
        #[allow(clippy::cast_possible_truncation)]
        let q = (v * 64.0).round() as i64;
        let _ = write!(out, "{q} ");
    };
    for s in batch.scene_calls() {
        let z = &s.scene;
        let lamps = &batch.lamps()[s.lamps.start as usize..s.lamps.end as usize];
        let t = &z.tones;
        let single = [
            z.ground, z.center, z.scale, z.time, z.world_x, z.night, z.fade, z.field_x,
        ];
        let source = [
            z.source.x,
            z.source.y,
            z.source.strength,
            z.source.height,
            z.source.disc,
        ];
        let tones = [t.fog, t.key_k, t.rim_k, t.ray_k, t.valley_k, t.water_k];
        let row = single.into_iter().chain(source).chain(tones).chain(z.tint.0);
        let fields = z.forest.into_iter().chain(z.glow).chain(z.veil);
        let hang = z.curtains.iter().flat_map(|c| [c.x, c.strength, c.depth, c.pattern]);
        let ramps = t.ramps.iter().flatten().flatten().copied();
        let lights = lamps
            .iter()
            .flat_map(|l| [l.x, l.y, l.r, l.k, l.color[0], l.color[1], l.color[2]]);
        row.chain(fields)
            .chain(hang)
            .chain(ramps)
            .chain(lights)
            .for_each(|v| n(out, v));
        out.push('\n');
    }
    for r in batch.runs() {
        let name = r.tex.and_then(|t| names.get(t.0 as usize)).map_or("-", String::as_str);
        let _ = write!(out, "{:?} {name} ", r.kind);
        if let Kind::Paint(_) = r.kind {
            let at = r.first as usize..(r.first + r.count) as usize;
            for p in &batch.paint_calls()[at] {
                // Die letzte Reihe ist der Umhang (B-1373); im Wald trägt niemand einen
                let [drawn @ .., cloth] = &p.rows;
                assert_eq!(*cloth, [0.0; 4]);
                drawn.iter().flatten().for_each(|v| n(out, *v));
            }
        }
        out.push('\n');
    }
}

fn fnv(s: &str) -> u64 {
    s.bytes().fold(0xcbf2_9ce4_8422_2325, |h, b| {
        (h ^ u64::from(b)).wrapping_mul(0x100_0000_01b3)
    })
}

/// Zeichnet die Stunde an den Orten `xs`, zweimal: beim zweiten Bild sind Bäume gefallen.
fn seal(wd: &SimWorld, xs: &[f64]) -> (u64, String) {
    let mut batch = Batch::new();
    let first = batch.texture(&[255; 16], 2, 2).0 as usize + 1;
    let (art, named) = forest_art(&mut batch);
    let names: Vec<String> = std::iter::repeat_n(String::new(), first).chain(named).collect();
    let mut lib = library();
    lib.painted = Some(Rc::new(art));
    let mut w = World::new(Some(Rc::new(lib)));
    let mut out = String::new();
    let mut felled = wd.clone();
    felled.nodes.retain(|t| t.id % 5 != 0);
    k3c_data::look::with_profile("k2c", || {
        for (clock, wd) in [(41.3, wd), (41.9, &felled)] {
            let f = Frame {
                clock,
                stages: vec![Stage {
                    level: "forest".into(),
                    world: Some(Rc::new(wd.clone())),
                    ..Stage::default()
                }],
                seats: (0..)
                    .zip(xs)
                    .map(|(player, _)| Seat {
                        player,
                        ..Seat::default()
                    })
                    .collect(),
                ..Frame::default()
            };
            batch.begin();
            for c in cells(xs) {
                for p in PARTS {
                    w.draw_painted(p, &mut batch, &f, &c);
                }
            }
            batch.finish();
            protocol(&batch, &names, &mut out);
        }
    });
    (fnv(&out), out)
}

#[test]
fn wald_zeichnet_genau_wie_vor_der_teilung() {
    // Die Lage der Gehlinie gilt für den ganzen Prozess; ohne diese Zeile hinge sie von der Reihenfolge der Tests ab
    crate::view::cell::set_world_share_source(|| k3c_data::look::current().world_share);
    // Die Siegel gelten für diese Stunden der Farbtafeln; wann das Spiel sie erreicht, sagt `dayflow`
    let hours = [(0.6, None), (1.5, None), (2.34, None), (3.55, Some("bloodMoon"))].map(|(light, event)| {
        let day = super::dayflow::day_hour(light);
        let phase = ["dawn", "day", "dusk", "night"][day as usize];
        world(phase, day.fract(), event)
    });
    let mut got = [[0; 3]; 4];
    for (h, (row, wd)) in got.iter_mut().zip(&hours).enumerate() {
        for (i, xs) in [&[28.0][..], &[66.0], &[28.0, 66.0]].into_iter().enumerate() {
            // Gegenden und Wahrzeichen (B-1393, B-1394) liegen über dem Wald; ihr Siegel ist der Vergleich in `regions_tests.rs`
            let forest = k3c_data::painted_tables::with_table;
            let (sum, text) = forest("forest", Ok(super::regions_testutil::plain("forest")), || seal(wd, xs));
            row[i] = sum;
            assert!(
                text.contains("landschaft/ufer") && text.len() > 20_000,
                "Protokoll ist leer"
            );
            // Zum Vergleich zweier Stände von Hand: Ordner nennen, dann stehen dort alle Zeichenbefehle
            if let Ok(dir) = std::env::var("K3C_SIEGEL") {
                std::fs::write(format!("{dir}/{h}-{i}.txt"), &text).expect("Protokoll");
            }
        }
    }
    assert_eq!(got, SEALS, "der Wald zeichnet anders als vor der Teilung");
}
