//! B-1395: Jede Ader steht als eigenes gemaltes Blatt da, unmarkiert und markiert, die Kristall-Ader leuchtet in ihrer Farbe,
//! funkelt und überragt jeden Zierkristall der Spielebene. Maße und Merkpunkte kommen aus den gerenderten Manifesten.

use std::rc::Rc;

use k3c_platform::{Art, TexId};
use k3c_sim::state::{ResourceNode, World};
use serde_json::Value;

use super::decor_glow::{SHINES, vein_glow};
use super::nature::{IDLE, node_look, object};
use super::painted::Works;
use super::plan::{Item, Planner, Shape};
use super::testutil::FixedSimView;
use super::veins::{MARKED, is_vein};
use crate::art::brush::UNIT;
use crate::art::dry::sheets;
use crate::art::record::Record;
use crate::art::{Config, Library, Painted};
use crate::view::cell::{Camera, Cell, new_camera, rect};

const CRYSTAL: &str = "objekte/ader-kristall";
const LIGHT: &str = "objekte/ader-kristall-licht";
const HALO: &str = "objekte/ader-kristall-schein";
const SPARK: &str = "objekte/ader-kristall-funkeln";
const TONES: [&str; 3] = ["blau", "violett", "gruen"];

fn art() -> Option<Rc<Painted>> {
    let own = ["objekte/ader-stein", "objekte/ader-kupfer", "objekte/ader-eisen"];
    let rest = [
        CRYSTAL,
        LIGHT,
        HALO,
        SPARK,
        "objekte/felsen-gross",
        "objekte/felsen-klein",
    ];
    sheets(&[&own[..], &rest[..], &["objekte/schild-spitzhacke"]].concat())
}

fn biome(level: &str) -> Value {
    let raw = k3c_data::Source::Embedded
        .read(&format!("biomes/{level}.json"))
        .unwrap();
    serde_json::from_str(&raw).unwrap()
}

/// Die Ebenen mit Adern und ihre Aderart (`data/biomes`).
fn levels() -> Vec<(String, String)> {
    let ids = k3c_data::data::biome_ids(&k3c_data::Source::Embedded).unwrap();
    let kind = |id: &String| biome(id)["veins"]["kind"].as_str().map(String::from);
    ids.into_iter().filter_map(|id| kind(&id).map(|k| (id, k))).collect()
}

fn node(kind: &str, x: f64, variant: &str, marked: bool) -> ResourceNode {
    ResourceNode {
        kind: kind.to_string(),
        x,
        variant: variant.to_string(),
        marked,
        ..Default::default()
    }
}

fn planned(art: &Rc<Painted>, level: &str, nodes: Vec<ResourceNode>) -> Planner {
    let mut w = World {
        width_units: 400.0,
        nodes,
        ..Default::default()
    };
    w.biome = k3c_data::biome::load(level, &biome(level).to_string()).unwrap();
    let mut p = Planner::new(Some(art.clone()));
    p.plan(Some(&w), None, &camera(20.0), 0.0, &FixedSimView::default());
    p
}

fn camera(x: f64) -> Camera {
    new_camera(rect(0, 0, 1920, 1080), x, f64::from(UNIT))
}

fn looks(items: &[Item]) -> Vec<(&str, &str)> {
    let sprites = items.iter().filter(|it| it.look.ok());
    sprites.map(|it| (it.look.asset, it.look.anim)).collect()
}

fn drawn(art: &Painted, items: &[Item]) -> Record {
    let r = rect(0, 0, 1920, 1080);
    let c = Cell {
        rect: r,
        camera: camera(20.0),
        ..Cell::default()
    };
    let (mut dst, lit) = (Record::default(), true);
    let works = Works { art, clock: 0.0, lit };
    let mut lib = Library::new(Config::default()).expect("Bibliothek ohne Grafik");
    super::paint::paint(&mut dst, items, (&mut lib, &works), &c, 0.0);
    dst
}

fn tex(art: &Painted, id: &str, anim: &str) -> TexId {
    art.clip(id, anim).unwrap_or_else(|| panic!("{id} {anim}")).tex
}

/// AC-01: Jede Aderart jeder Ebene hat ein gemaltes Blatt für unmarkiert und markiert, und genau das wird gezeichnet.
#[test]
fn jede_ader_hat_ein_blatt_unmarkiert_und_markiert() {
    let Some(art) = art() else { return };
    let levels = levels();
    assert_eq!(levels.len(), 4, "Höhle, Mine, Eisenstollen, Kristallhöhle: {levels:?}");
    for (level, kind) in &levels {
        assert!(is_vein(kind), "{kind}");
        let sheet = node_look(kind, 20.0, level).asset;
        for marked in [false, true] {
            let p = planned(&art, level, vec![node(kind, 20.0, "", marked)]);
            let got = looks(&p.body);
            assert_eq!(got.first(), Some(&(sheet, IDLE)), "{level}: {got:?}");
            assert_eq!(got.contains(&(sheet, MARKED)), marked, "{level}: {got:?}");
            assert!(!got.contains(&("objekte/schild-spitzhacke", IDLE)), "{level}: Schild");
            let forms = p.body.iter().filter(|it| !it.look.ok() && (it.x - 20.0).abs() < 3.0);
            assert_eq!(forms.count(), 0, "{level}: Form statt Bild");
            let seen = drawn(&art, &p.body);
            let (body, sign) = (tex(&art, sheet, IDLE), tex(&art, sheet, MARKED));
            assert_eq!(seen.of(body).count(), 1, "{level}");
            assert_eq!(seen.of(sign).count(), usize::from(marked), "{level}");
            assert!(
                !marked || seen.first(sign) > seen.first(body),
                "{level}: Zeichen vor der Ader"
            );
        }
    }
}

/// Der Findling trägt kein eigenes Zeichen, neben ihm steht das Schild.
#[test]
fn am_findling_steht_das_schild() {
    let Some(art) = sheets(&[
        "objekte/felsen-gross",
        "objekte/felsen-klein",
        "objekte/schild-spitzhacke",
    ]) else {
        return;
    };
    let p = planned(&art, "mine", vec![node("rock", 20.0, "", true)]);
    let signs = looks(&p.body)
        .iter()
        .filter(|l| l.0 == "objekte/schild-spitzhacke")
        .count();
    assert_eq!(signs, 1);
}

/// Karren und Hacke der Ader bleiben frei: Kein Findling liegt darüber.
#[test]
fn adern_liegen_vor_den_findlingen() {
    let Some(art) = art() else { return };
    let nodes = vec![node("stoneVein", 20.0, "", true), node("rock", 21.0, "", false)];
    let p = planned(&art, "cave", nodes);
    let got = looks(&p.body);
    assert!(got[0].0.starts_with("objekte/felsen"), "{got:?}");
    assert_eq!(got[1..], [("objekte/ader-stein", IDLE), ("objekte/ader-stein", MARKED)]);
}

/// Alle Farben teilen das Blatt; Licht und Schein der Farbe liegen am selben Fußpunkt darüber und werden addiert.
#[test]
fn kristall_ader_leuchtet_in_ihrer_farbe() {
    let Some(art) = art() else { return };
    for (variant, tone) in TONES.map(|t| (t, t)).into_iter().chain([("", "blau"), ("rot", "blau")]) {
        let p = planned(&art, "crystal", vec![node("crystalVein", 20.0, variant, false)]);
        assert_eq!(
            looks(&p.body),
            [(CRYSTAL, IDLE), (LIGHT, tone), (HALO, tone)],
            "{variant}"
        );
        assert_eq!(object("ader-kristall").asset, CRYSTAL);
        let seen = drawn(&art, &p.body);
        let foot = |id: &str, anim: &str| {
            let clip = art.clip(id, anim).unwrap();
            let s = seen.of(clip.tex).next().unwrap_or_else(|| panic!("{id} fehlt"));
            let k = s.at.w / clip.w;
            (s.at.x + clip.foot.0 * k, s.at.y + clip.foot.1 * k)
        };
        let want = foot(CRYSTAL, IDLE);
        for id in [LIGHT, HALO] {
            let got = foot(id, tone);
            assert!(
                (got.0 - want.0).abs() < 0.1 && (got.1 - want.1).abs() < 0.1,
                "{id}: {got:?} statt {want:?}"
            );
            let all: Vec<_> = seen.of(tex(&art, id, tone)).collect();
            let p = all[0].paint.expect("gemalt");
            assert_eq!((all.len(), p.art, p.haze, p.light), (1, Art::Color, 1.0, 1.0), "{id}");
        }
    }
}

/// An acht Spitzen funkelt es, jede in ihrem eigenen Takt.
#[test]
fn kristall_ader_funkelt_an_acht_stellen() {
    let Some(art) = art() else { return };
    let p = planned(&art, "crystal", vec![node("crystalVein", 20.0, "blau", false)]);
    let clip = art.clip(SPARK, IDLE).unwrap();
    let seen = drawn(&art, &p.body);
    let sparks: Vec<_> = seen.of(clip.glow.expect("Glut")).collect();
    assert_eq!(sparks.len(), 8);
    let mut frames: Vec<i32> = sparks.iter().map(|s| (s.src.x / clip.w) as i32).collect();
    frames.sort_unstable();
    frames.dedup();
    assert!(frames.len() > 2, "nicht im Gleichtakt: {frames:?}");
}

/// Lichter: Schein der Kristalle auf Boden und Leute, warme Laterne an jeder markierten Ader; höchstens vier.
#[test]
fn laterne_und_schein_beleuchten_die_umgebung() {
    let Some(art) = art() else { return };
    let plain = planned(&art, "mine", vec![node("copperVein", 20.0, "", false)]);
    assert!(plain.shine.is_empty(), "ohne Auftrag brennt nichts");
    let lit = planned(&art, "mine", vec![node("copperVein", 20.0, "", true)]);
    let [x, y] = art.point("objekte/ader-kupfer", MARKED, "laterne", 0).unwrap();
    assert_eq!(lit.shine.len(), 1);
    let l = lit.shine[0];
    assert!(
        (l.x - 20.0 - x).abs() < 1e-9 && (f64::from(l.y) + y).abs() < 1e-3,
        "{l:?}"
    );
    assert!(l.color[0] > l.color[2] && l.k > 0.0, "warm: {l:?}");
    for tone in TONES {
        let p = planned(&art, "crystal", vec![node("crystalVein", 20.0, tone, true)]);
        assert_eq!(p.shine.len(), 2, "{tone}: Schein und Laterne");
        let clr = vein_glow(tone).unwrap();
        let want = [clr[0], clr[1], clr[2]].map(|c| f32::from(c) / 255.0);
        let halo = p.shine.iter().find(|s| s.color == want).expect("Schein in der Farbe");
        let [x, y] = art.point(CRYSTAL, IDLE, "licht", 0).unwrap();
        assert!(
            (halo.x - 20.0 - x).abs() < 1e-9 && (f64::from(halo.y) + y).abs() < 1e-3,
            "{halo:?}"
        );
    }
    let many = (0..6).map(|i| node("crystalVein", 10.0 + 3.0 * f64::from(i), "blau", true));
    assert_eq!(planned(&art, "crystal", many.collect()).shine.len(), SHINES);
}

/// Der Balken steht über dem Blatt, aber noch unter dem oberen Bildrand.
#[test]
fn fortschritt_steht_ueber_der_ader() {
    let Some(art) = art() else { return };
    for (level, kind) in levels() {
        let mut n = node(&kind, 20.0, "", true);
        n.progress = 0.4;
        let p = planned(&art, &level, vec![n]);
        let bar = p.top.iter().find(|it| it.shape == Shape::Gauge).expect("Balken");
        let sheet = node_look(&kind, 20.0, &level).asset;
        let high = art.clip(sheet, IDLE).map(|c| f64::from(c.foot.1 / c.density)).unwrap();
        assert!(
            bar.y > high - 0.7 && bar.y < 8.0,
            "{level}: Balken bei {}, Blatt {high}",
            bar.y
        );
    }
}

/// Größe eines Blatts in Units.
fn extent(art: &Painted, id: &str, anim: &str) -> [f64; 2] {
    let c = art.clip(id, anim).unwrap_or_else(|| panic!("{id} {anim}"));
    [c.w, c.foot.1].map(|v| f64::from(v / c.density))
}

/// Familien der Zierkristalle, die in der Kristallhöhle auf der Spielebene stehen, mit ihrer größten Vergrößerung.
fn ornaments() -> Vec<(String, f64)> {
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data/painted/crystal.json");
    let table: Value = serde_json::from_slice(&std::fs::read(dir).unwrap()).unwrap();
    let places = table["places"]
        .as_object()
        .unwrap()
        .values()
        .flat_map(|v| v.as_array().unwrap());
    let rows = [&table["rows"]["path"], &table["ground"], &table["river"]["ground"]];
    let rows = rows.into_iter().filter_map(Value::as_array).flatten();
    let near = rows.chain(places.filter(|p| p["list"] == "path"));
    near.filter(|r| r.get("glow").is_some_and(|g| *g != 0))
        .filter_map(|r| Some((r["family"].as_str()?.to_string(), r["size"][1].as_f64().unwrap_or(1.0))))
        .collect()
}

/// AC-02: Die Ader ist höher und breiter als jeder Zierkristall auf der Spielebene.
#[test]
fn ader_ueberragt_jeden_zierkristall() {
    let Some(veins) = art() else { return };
    let vein = extent(&veins, CRYSTAL, IDLE);
    let families = ornaments();
    assert!(
        families.iter().any(|(f, _)| f == "kristall/geode") && families.len() >= 3,
        "{families:?}"
    );
    for (family, k) in families {
        let ids: Vec<String> = (1..10).map(|i| format!("{family}-{i}")).collect();
        let there = |id: &&String| {
            let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt");
            dir.join(id).is_dir()
        };
        let ids: Vec<&str> = ids.iter().filter(there).map(String::as_str).collect();
        assert!(!ids.is_empty(), "{family}");
        let art = sheets(&ids).unwrap();
        for id in ids {
            let [w, h] = extent(&art, id, "ruhe");
            assert!(
                vein[0] > 1.3 * k * w && vein[1] > 1.3 * k * h,
                "{id}: {w}×{h}, Ader {vein:?}"
            );
        }
    }
}
