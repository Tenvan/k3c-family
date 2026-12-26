//! B-1147, B-1437: Schiff-Gerüst und die Breiten der gemalten Häuser im Hub (data/sizes.json).

use k3c_data::Source;
use k3c_data::look::{K2C, with_profile};
use k3c_data::sizes::{self, Sizes};
use serde_json::Value;

use super::buildings::{HUB_SCAFFOLD, hub_look_of, scaffold_look, site_look};
use crate::art::pngio::{Image, read_png};

fn table() -> Sizes {
    sizes::from_source(&Source::Embedded).unwrap()
}

#[test]
fn schiff_hat_eigenes_geruest_die_anderen_geruest_6() {
    with_profile(K2C, || {
        assert_eq!(scaffold_look("ship").asset, "gebaeude-paper/geruest-schiff");
        for k in [
            "workshop", "bowyer", "storage", "barracks", "tavern", "healer", "smithy", "armory",
        ] {
            assert_eq!(scaffold_look(k).asset, "gebaeude-paper/geruest-6", "{k}");
        }
    });
}

#[test]
fn geruest_schiff_zwischen_2_5_und_3_2_m() {
    let t = table();
    let m = t
        .target_px("gebaeude-paper/geruest-schiff")
        .expect("geruest-schiff in sizes.json")
        / t.reference_px;
    assert!((2.5..=3.2).contains(&m), "{m} M");
}

const ART: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../public/grafik/gemalt");
/// Die gemeinsamen Blätter und die eigenen der Welten.
const GROUPS: [&str; 4] = [
    "gebaeude-paper",
    "gebaeude-britannien",
    "gebaeude-nil",
    "gebaeude-sengoku",
];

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
        let used = (0..w).filter(|x| (0..h).any(|y| seen(left + x, top + y)));
        for x in used {
            far = far.max(foot - x as f64).max(x as f64 + 1.0 - foot);
        }
    }
    far
}

/// Breite des Blatts `id` in Units: doppelter Abstand zum fernen Rand, die breiteste aus allen Stufen und Welten; 0 ohne
/// Bild.
fn painted_width(id: &str) -> f64 {
    let name = id.rsplit('/').next().expect("Name");
    let mut out = 0.0_f64;
    for group in GROUPS {
        let dir = std::path::Path::new(ART).join(group).join(name);
        let Ok(raw) = std::fs::read_to_string(dir.join("manifest.json")) else {
            continue;
        };
        let m: Value = serde_json::from_str(&raw).expect(id);
        for anim in m["animationen"].as_object().expect(id).values() {
            let img = read_png(&dir.join(anim["datei"].as_str().expect(id))).expect(id);
            out = out.max(2.0 * reach(&img, anim) / m["masstab"].as_f64().expect(id));
        }
    }
    out
}

/// Die Blätter, die an einem Platz der Art stehen können: Haus, Gerüst und was eine Welt an seiner Stelle zeigt.
fn sheets_of(kind: &str) -> Vec<&'static str> {
    if kind == "hermitHall" {
        return vec!["gebaeude-paper/dojo", "gebaeude-paper/schrein"];
    }
    let mut out = vec![site_look(kind, "built", 1).asset, scaffold_look(kind).asset];
    if kind == "tower" {
        out.push("gebaeude-paper/pagode"); // Sengoku
    }
    out
}

/// B-1437: Die Breiten in data/sizes.json passen zu den gemalten Bildern, auf Zehntel aufgerundet. Danach stellt die Insel
/// ihre Häuser (`k3c_sim::world::hub_room`, dort der Test über alle Welten und Tiefen).
#[test]
fn breiten_der_haeuser_stimmen_mit_den_bildern() {
    if painted_width("gebaeude-paper/burg") == 0.0 {
        let must = std::env::var_os("K3C_PAINTED_REQUIRE").is_some();
        assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
        eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
        return;
    }
    let raw = Source::Embedded.read(sizes::FILE).unwrap();
    let table = sizes::painted_widths(&raw).unwrap();
    let mut castle = vec![HUB_SCAFFOLD.asset];
    for (level, step) in (1..=5).flat_map(|l| (1..=3).map(move |s| (l, s))) {
        let look = hub_look_of(level, step, "");
        castle.extend([look.main.asset, look.overlay.asset]);
    }
    castle.sort_unstable();
    castle.dedup();
    let houses = table.widths.iter().filter(|(_, w)| **w > 0.0);
    let rows = houses.map(|(k, w)| (k.as_str(), *w, sheets_of(k)));
    for (kind, width, sheets) in rows.chain([("Burg", table.castle, castle)]) {
        let real = sheets.iter().map(|id| painted_width(id)).fold(0.0, f64::max);
        assert!(
            real > 0.0 && width >= real && width - real < 0.11,
            "{kind}: {width} in sizes.json, gemalt {real:.3}"
        );
    }
}
