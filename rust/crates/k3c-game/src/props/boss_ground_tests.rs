//! NW8.4 (B-1384/AC-05): Jedes Blatt der Anordnung gibt es, Kampfplatz und Umriss des Bosses bleiben frei, ebenso der Platz
//! für Portal und Lava, am linken Rand gespiegelt, ohne Blätter der bisherige Bau.

use std::cell::RefCell;
use std::collections::BTreeSet;
use std::path::PathBuf;
use std::rc::Rc;

use k3c_data::{Source, biome};
use k3c_level::types::Entity;
use k3c_platform::{Frame, Scene as SkyScene, TexId};

use super::*;
use crate::art::{Config, Library};
use crate::props::testutil::FixedSimView;
use crate::view::cell::{new_camera, rect};
use crate::view::frame as view;
use crate::view::layer::{Drawer, Layer};
use k3c_data::look::with_profile;
use k3c_data::scenes::boss_grounds;

const LEVELS: [&str; 5] = ["forest", "cave", "mine", "ironhold", "crystal"];
/// Breite der Testwelt und Abstand des Bosses zum Rand in Units.
const WIDTH: f64 = 400.0;
const EDGE: f64 = 50.0;
/// Maßstab der Testkamera in Punkten je Unit.
const SCALE: f64 = 20.0;

fn grounds() -> &'static BossGrounds {
    boss_grounds().expect("boss-grounds.json")
}

fn world(level: &str, lair: f64) -> World {
    let raw = Source::Embedded.read(&format!("biomes/{level}.json")).unwrap();
    let mut w = World {
        biome: biome::load(level, &raw).unwrap(),
        width_units: WIDTH,
        ..World::default()
    };
    w.level.entities = vec![Entity {
        kind: "lair".to_string(),
        x: lair,
        ..Default::default()
    }];
    w
}

fn clip(tex: TexId) -> Clip {
    Clip {
        tex,
        glow: None,
        frames: 1,
        fps: 1.0,
        w: 64.0,
        h: 64.0,
        columns: 1,
        foot: (32.0, 64.0),
        density: 32.0,
        stride: 0.0,
    }
}

/// Der bisherige Bau mit seinen Findlingen (`plan_lair.rs`).
const OLD_LAIR: [&str; 3] = ["objekte/bau", "objekte/felsen-b", "objekte/felsen-c"];

/// Ersatzblätter für den bisherigen Bau und alle Stücke der Ebene, ohne deren erste `missing`.
fn sheets(level: &str, tex: TexId, missing: usize) -> Painted {
    let ids: BTreeSet<&str> = grounds().levels[level].iter().map(|p| p.asset.as_str()).collect();
    let ids: Vec<&str> = ids.into_iter().skip(missing).chain(OLD_LAIR).collect();
    Painted::of::<32>(std::array::from_fn(|i| (ids[i % ids.len()], IDLE, clip(tex))))
}

/// Zeichnet einen Durchgang in eine Zelle mit der Kamera auf `cam`: (x, gespiegelt) je Stück und die Lichter.
fn drawn(w: &World, cam: f64, night: f32, pass: Pass) -> (Vec<(f32, bool)>, Vec<Lamp>) {
    let mut f = Frame::new();
    f.begin();
    let tex = f.texture_pair(&[255; 64 * 64 * 4], None, 64, 64);
    let art = sheets(&w.biome.id, tex, 0);
    let r = rect(0, 0, 4000, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, cam, SCALE),
        ..Cell::default()
    };
    f.scene(&SkyScene {
        night,
        ..SkyScene::default()
    });
    draw(&mut f, &art, w, &c, 3.0, pass);
    f.finish();
    // Fußpunkt aus der Lage zurückgerechnet: Er liegt in der Mitte der Breite (`rows[0][0]`)
    let foot = f
        .paint_calls()
        .iter()
        .map(|p| (p.rows[1][0] + p.rows[0][0] / 2.0, p.rows[0][0] < 0.0))
        .collect();
    (foot, f.lamps().to_vec())
}

#[test]
fn jede_ebene_zeigt_ihr_gebiet_mit_licht() {
    assert_eq!(grounds().levels.len(), LEVELS.len());
    let lair = WIDTH - EDGE;
    for level in LEVELS {
        let list = &grounds().levels[level];
        let w = world(level, lair);
        let (pieces, lamps) = drawn(&w, lair, 1.0, Pass::All);
        assert_eq!(pieces.len(), list.len(), "{level}: alle Stücke");
        let lit = list.iter().filter(|p| p.light.is_some()).count();
        assert_eq!(lamps.len(), lit, "{level}");
        assert!((1..=8).contains(&lit), "{level}: {lit} Lichter je Zelle");
        let front = list.iter().filter(|p| p.layer == Depth::Front).count();
        let (behind, l) = drawn(&w, lair, 1.0, Pass::Behind);
        assert_eq!((behind.len(), l.len()), (list.len() - front, lit), "{level}");
        let (over, l) = drawn(&w, lair, 1.0, Pass::Front);
        assert_eq!((over.len(), l.len()), (front, 0), "{level}");
    }
}

#[test]
fn am_linken_rand_gespiegelt() {
    let (right, left) = (WIDTH - EDGE, EDGE);
    for level in LEVELS {
        for p in &grounds().levels[level] {
            let (a, b) = (spot(p, right, false), spot(p, left, true));
            assert!((a.x - right + (b.x - left)).abs() < 1e-9, "{}", p.asset);
            assert_eq!((a.flip, a.up), (!b.flip, b.up), "{}", p.asset);
        }
        let (a, la) = drawn(&world(level, right), right, 1.0, Pass::All);
        let (b, lb) = drawn(&world(level, left), left, 1.0, Pass::All);
        assert_eq!(a.len(), b.len(), "{level}");
        // Absolut: negatives dx liegt zum Levelinneren, am rechten Rand also links vom Boss
        let list = &grounds().levels[level];
        assert_eq!(a.len(), list.len(), "{level}");
        for ((r, l), p) in a.iter().zip(&b).zip(list) {
            let (dx, tol) = (p.dx * SCALE, 0.05 * SCALE);
            assert!((f64::from(r.0) - 2000.0 - dx).abs() < tol, "{}: rechts {r:?}", p.asset);
            assert!((f64::from(l.0) - 2000.0 + dx).abs() < tol, "{}: links {l:?}", p.asset);
            assert_eq!((r.1, l.1), (p.flip, !p.flip), "{}: Spiegelung", p.asset);
        }
        for (p, q) in a.iter().zip(&b) {
            assert!((p.0 - 2000.0 + (q.0 - 2000.0)).abs() < 0.5, "{level}: {p:?} {q:?}");
            assert_ne!(p.1, q.1, "{level}: Spiegelung");
        }
        for (p, q) in la.iter().zip(&lb) {
            assert!((p.x - 2000.0 + (q.x - 2000.0)).abs() < 0.5, "{level}: Licht");
        }
    }
}

#[test]
fn am_tag_leuchtet_es_schwaecher() {
    let w = world("forest", WIDTH - EDGE);
    let sum = |night| -> f32 { drawn(&w, WIDTH - EDGE, night, Pass::All).1.iter().map(|l| l.k).sum() };
    let (day, night) = (sum(0.0), sum(1.0));
    assert!(day > 0.0 && day < 0.7 * night, "Tag {day}, Nacht {night}");
}

#[test]
fn ohne_alle_blaetter_bleibt_der_bau() {
    let tex = TexId(1);
    for level in LEVELS {
        assert!(covers(Some(&sheets(level, tex, 0)), level), "{level}");
        assert!(!covers(Some(&sheets(level, tex, 1)), level), "{level}: ein Blatt fehlt");
        assert!(!covers(None, level), "{level}: ohne gemalte Grafik");
    }
    assert!(!covers(Some(&sheets("forest", tex, 0)), "gibt-es-nicht"));
}

/// Der vordere Drawer liegt über den Figuren; erst mit ihm lassen die Bauten das Vordere weg.
#[test]
fn vorderer_drawer_uebernimmt_das_vordere() {
    let props = Rc::new(RefCell::new(crate::props::new(None, Box::new(FixedSimView::default()))));
    assert!(!props.borrow().fronted.get());
    let front = crate::props::front(&props);
    assert_eq!(front.layer(), Layer::HUD);
    assert!(props.borrow().fronted.get());
}

/// Zahl der Bilder und Lichter, die der Drawer der Bauten und (`over`) der vordere am Boss der Höhle zeichnen; ihrem Gebiet
/// fehlen `missing` Blätter.
fn through_drawers(fronted: bool, over: bool, missing: usize) -> (usize, usize) {
    let lair = WIDTH - EDGE;
    let mut f = Frame::new();
    f.set_scene_support(true);
    f.begin();
    let tex = f.texture_pair(&[255; 64 * 64 * 4], None, 64, 64);
    f.scene(&SkyScene::default());
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    lib.painted = Some(Rc::new(sheets("cave", tex, missing)));
    let props = crate::props::new(Some(Rc::new(RefCell::new(lib))), Box::new(FixedSimView::default()));
    let props = Rc::new(RefCell::new(props));
    let r = rect(0, 0, 4000, 1080);
    let c = Cell {
        rect: r,
        camera: new_camera(r, lair, SCALE),
        ..Cell::default()
    };
    let view = view::Frame {
        stages: vec![view::Stage {
            level: "cave".to_string(),
            world: Some(Rc::new(world("cave", lair))),
            ..view::Stage::default()
        }],
        seats: vec![view::Seat::default()],
        ..view::Frame::default()
    };
    with_profile("k2c", || {
        let front = fronted.then(|| crate::props::front(&props));
        props.borrow().draw(&mut f, &view, &c);
        if let Some(front) = front.filter(|_| over) {
            front.draw(&mut f, &view, &c);
        }
    });
    f.finish();
    (f.paint_calls().len(), f.lamps().len())
}

/// Im Spiel zeichnen nur die Drawer: hinten samt Licht aus `Props`, vorn aus `Front`, jedes Stück genau einmal und der
/// bisherige Bau nicht dazu, obwohl seine Blätter da sind.
#[test]
fn die_drawer_zeichnen_jedes_stueck_einmal() {
    let list = &grounds().levels["cave"];
    let front = list.iter().filter(|p| p.layer == Depth::Front).count();
    let lit = list.iter().filter(|p| p.light.is_some()).count();
    assert_eq!(through_drawers(true, false, 0), (list.len() - front, lit), "hinten");
    assert_eq!(through_drawers(true, true, 0), (list.len(), lit), "zusammen");
    assert_eq!(
        through_drawers(false, false, 0),
        (list.len(), lit),
        "ohne vorderen Drawer"
    );
}

/// Fehlt dem Gebiet ein Blatt, zeichnen die Drawer statt seiner Bau und Findlinge.
#[test]
fn ohne_gebiet_zeichnen_die_drawer_den_bau() {
    assert_eq!(through_drawers(true, true, 1), (OLD_LAIR.len(), 0));
}

fn painted_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt")
}

/// Rahmen der Bewegung eines gerenderten Blatts in Units ab Fußpunkt: links, oben, rechts.
fn frame_of(asset: &str, act: &str) -> [f64; 3] {
    let path = painted_dir().join(asset).join("manifest.json");
    let text = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    let m: serde_json::Value = serde_json::from_str(&text).unwrap();
    let frame = m["animationen"][act]["rahmen"].as_array().expect("Rahmen");
    let [x, y, w] = [0, 1, 2].map(|i| frame[i].as_f64().unwrap() / 32.0);
    [x, y, x + w]
}

/// Ausdehnung eines Stücks in `dx`, wie es steht: von, bis.
fn reach(p: &Piece) -> (f64, f64) {
    let [l, _, r] = frame_of(&p.asset, IDLE).map(|v| v * f64::from(p.scale));
    let (l, r) = if p.flip { (-r, -l) } else { (l, r) };
    (p.dx + l, p.dx + r)
}

fn rendered() -> bool {
    let there = painted_dir().join("bossplatz").is_dir();
    if !there {
        eprintln!("uebersprungen: gemalte Grafik fehlt (task gen:gemalt)");
    }
    there
}

/// Jedes genannte Blatt ist gerendert und hat `idle`; vorn bleibt niedrig und außerhalb des Kampfplatzes.
#[test]
fn jedes_blatt_gibt_es_und_vorn_bleibt_niedrig() {
    if !rendered() {
        return;
    }
    for p in grounds().levels.values().flatten() {
        let (from, to) = reach(p);
        if p.layer != Depth::Front {
            continue;
        }
        let gap = if p.dx < 0.0 { -to } else { from };
        assert!(gap >= 4.0, "{}: ragt bis {gap} Units an den Boss", p.asset);
        let high = -frame_of(&p.asset, IDLE)[1] * f64::from(p.scale) - p.dy;
        assert!(high <= 1.2, "{}: {high} Units hoch", p.asset);
    }
}

/// Portal, Truhe und Lava stehen in der Mitte des Nachbar-Chunks: Dort bleibt über die gemalte Breite frei, sonst steckt
/// ein Portal in den Stücken und der Streifen, der schadet, ist verdeckt.
#[test]
fn der_platz_im_nachbar_chunk_bleibt_frei() {
    if !rendered() {
        return;
    }
    let mut hidden = Vec::new();
    for level in LEVELS {
        let b = world(level, 0.0).biome;
        let (mid, lava) = (-b.chunk_width_units / 2.0, b.lava.width_units / 2.0);
        for thing in ["objekte/portal", "objekte/truhe"] {
            let [l, _, r] = frame_of(thing, IDLE);
            let half = lava.max(-l).max(r);
            for p in &grounds().levels[level] {
                let (from, to) = reach(p);
                if from < mid + half && to > mid - half {
                    hidden.push(format!("{} {from:.1} … {to:.1} an {thing} bei {mid}", p.asset));
                }
            }
        }
    }
    assert!(hidden.is_empty(), "{hidden:#?}");
}

/// Dunkles Gestein und Balken hinter dem Boss schlucken seinen Umriss: Was höher als sein halber Leib ist, beginnt erst
/// neben ihm. Er steht fest am Bau und blickt zum Levelinneren, also gespiegelt zu seinem Blatt.
#[test]
fn hohe_stuecke_stehen_neben_dem_boss() {
    if !rendered() {
        return;
    }
    let bosses = [
        ("cave", "bosse/hoehlen-koloss"),
        ("mine", "bosse/gruben-fuerst"),
        ("ironhold", "bosse/schmelz-titan"),
    ];
    for (level, boss) in bosses {
        for act in [IDLE, "ruf"] {
            let [l, top, r] = frame_of(boss, act);
            for p in &grounds().levels[level] {
                let high = -frame_of(&p.asset, IDLE)[1] * f64::from(p.scale);
                if p.layer != Depth::Back || high < -top / 2.0 {
                    continue;
                }
                let (from, to) = reach(p);
                let over = to.min(-l) - from.max(-r);
                assert!(
                    over <= 1.5,
                    "{level}, {act}: {} liegt {over:.1} Units hinter dem Boss",
                    p.asset
                );
            }
        }
    }
}
