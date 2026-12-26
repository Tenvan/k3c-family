//! B-1437: Die Breiten der gemalten Häuser je Welt (data/sizes.json › gemalteHaeuser) gegen die gemalten Bilder.

use k3c_data::Source;
use k3c_data::sizes;
use serde_json::Value;

use super::buildings::{HUB_SCAFFOLD, Look, hub_look_of, scaffold_look, site_look, stairs_gate};
use crate::art::pngio::{Image, read_png};

const ART: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../public/grafik/gemalt");
const WORLDS: [&str; 4] = ["standard", "britannien", "nil", "sengoku"];

/// Größter Abstand vom Fußpunkt zum sichtbaren Rand einer Bewegung in gemalten Punkten (Alpha > 16).
fn reach(img: &Image, anim: &Value) -> f64 {
    let n = |k: &str| anim[k].as_u64().unwrap_or(1) as usize;
    let (w, h, columns) = (n("frameW"), n("frameH"), n("spalten"));
    let frame = |i: usize| anim["rahmen"][i].as_f64().expect("rahmen");
    let foot = -frame(0) / frame(2) * w as f64;
    let seen = |x: usize, y: usize| img.pix[(y * img.width as usize + x) * 4 + 3] > 16;
    let mut far = 0.0_f64;
    for i in 0..n("frames") {
        let (left, top) = (i % columns * w, i / columns * h);
        for x in (0..w).filter(|x| (0..h).any(|y| seen(left + x, top + y))) {
            far = far.max(foot - x as f64).max(x as f64 + 1.0 - foot);
        }
    }
    far
}

/// Breite einer Bewegung in Units: doppelter Abstand zum fernen Rand. Die Welt nimmt ihr eigenes Blatt, sonst das
/// gemeinsame; `anim` leer = die breiteste Bewegung. 0 ohne Bild.
fn painted_width(world: &str, look: Look) -> f64 {
    let name = look.asset.rsplit('/').next().expect("Name");
    let own = look.asset.split('/').next().expect("Gruppe");
    let dirs = [format!("gebaeude-{world}"), own.to_string()];
    let sheet = dirs.iter().find_map(|group| {
        let dir = std::path::Path::new(ART).join(group).join(name);
        Some((std::fs::read_to_string(dir.join("manifest.json")).ok()?, dir))
    });
    let Some((raw, dir)) = sheet else { return 0.0 };
    let m: Value = serde_json::from_str(&raw).expect(name);
    let scale = m["masstab"].as_f64().expect(name);
    let anims = m["animationen"].as_object().expect(name);
    let wanted = anims.iter().filter(|(k, _)| look.anim.is_empty() || *k == look.anim);
    let width = |a: &Value| {
        let img = read_png(&dir.join(a["datei"].as_str().expect(name))).expect(name);
        2.0 * reach(&img, a) / scale
    };
    wanted.map(|(_, a)| width(a)).fold(0.0, f64::max)
}

/// Die Bilder, die an einem Platz der Art stehen: ein Haus nur fertig, Turm und Mauer auch als Gerüst.
fn looks_of(world: &str, kind: &str) -> Vec<Look> {
    let whole = |ids: [&'static str; 2]| ids.map(|a| Look::new(a, "")).to_vec();
    match kind {
        "hermitHall" => return whole(["gebaeude-paper/dojo", "gebaeude-paper/schrein"]),
        "merchant" => return whole(["objekte/haendlerstand-kauf", "objekte/haendlerstand-verkauf"]),
        _ => {}
    }
    let mut out = vec![Look::new(site_look(kind, "built", 1).asset, "")];
    if matches!(kind, "tower" | "wall") {
        out.push(Look::new(scaffold_look(kind).asset, ""));
    }
    let gates = ["cave", "mine", "ironhold", "crystal"].into_iter();
    out.extend(
        gates
            .filter_map(|b| stairs_gate(kind, b))
            .map(|l| Look::new(l.asset, "")),
    );
    if kind == "tower" && world == "sengoku" {
        out.push(Look::new("gebaeude-paper/pagode", ""));
    }
    out
}

/// Die Burg einer Hub-Stufe in allen Ausbauschritten samt dem Gerüst davor.
fn castle_looks(level: i64) -> Vec<Look> {
    let steps = (1..=3).map(|s| hub_look_of(level, s, ""));
    let parts = steps.flat_map(|l| [l.main, l.overlay]).chain([HUB_SCAFFOLD]);
    parts.filter(Look::ok).collect()
}

fn widest(world: &str, looks: &[Look]) -> f64 {
    looks.iter().map(|l| painted_width(world, *l)).fold(0.0, f64::max)
}

/// B-1437: Die Werte in data/sizes.json passen je Welt zu den gemalten Bildern, auf Zehntel aufgerundet. Danach verteilt
/// die Simulation die Häuser (`k3c_sim::island::houses`).
#[test]
fn breiten_der_haeuser_stimmen_mit_den_bildern() {
    if painted_width("standard", HUB_SCAFFOLD) == 0.0 {
        let must = std::env::var_os("K3C_PAINTED_REQUIRE").is_some();
        assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return;
    }
    let table = sizes::from_source(&Source::Embedded).expect("sizes.json").painted;
    let fits = |name: String, width: f64, looks: &[Look], world: &str| {
        let real = widest(world, looks);
        assert!(
            real > 0.0 && width >= real - 1e-6 && width - real < 0.11,
            "{name}: {width} in sizes.json, gemalt {real:.3}"
        );
    };
    assert_eq!(table.widths.len(), WORLDS.len());
    for world in WORLDS {
        for (kind, width) in &table.widths[world] {
            fits(format!("{world} {kind}"), *width, &looks_of(world, kind), world);
        }
        for (level, width) in (1..).zip(&table.castle[world]) {
            fits(format!("{world} Burg {level}"), *width, &castle_looks(level), world);
        }
        assert_eq!(table.castle[world].len(), 5, "{world}: eine Burg je Hub-Stufe");
    }
}
