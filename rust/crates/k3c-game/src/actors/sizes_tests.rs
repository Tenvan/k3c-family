//! LA1.1 (B-1163): Größenstufen im Katalog und in der Grafik.

use std::path::{Path, PathBuf};

use k3c_data::Source;
use k3c_data::look::{GO, K2C, with_profile};
use k3c_data::sizes::{self, Sizes};

use crate::actors::catalog::{Look, UNIT_PX, load_catalog};
use crate::actors::foes::foes_tests::BEINGS;

fn table() -> Sizes {
    sizes::from_source(&Source::Embedded).expect("sizes.json")
}

fn grafik() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik")
}

/// Sichtbare Höhe einer Figur in M: Rahmenhöhe des Looks × Anteil der sichtbaren Höhe.
fn visible_m(l: &Look, t: &Sizes) -> f64 {
    l.height * UNIT_PX * t.assets[&l.asset].visible / t.reference_px
}

#[test]
fn k2c_zeichnet_figuren_in_ihrer_stufe() {
    let t = table();
    let c = with_profile(K2C, || load_catalog(&Source::Embedded).unwrap());
    for (kind, l) in c.troops.iter().chain(c.enemies.iter()) {
        let Some(a) = t.assets.get(&l.asset) else { continue };
        let want = t.stages[&a.stage].m;
        assert!(
            (visible_m(l, &t) - want).abs() < 1e-9,
            "{kind} ({}): {} M statt {want} M",
            l.asset,
            visible_m(l, &t)
        );
    }
    for (id, l) in &c.bosses {
        if l.asset.starts_with("bosse/") {
            assert!((visible_m(l, &t) - t.stages["boss"].m).abs() < 1e-9, "Boss {id}");
        }
    }
    let peasant = &c.troops["peasant"];
    assert!((0.55..=0.65).contains(&visible_m(peasant, &t)), "Bürger 0,55–0,65 M");
}

#[test]
fn monarch_bleibt_der_bezugswert() {
    let c = with_profile(K2C, || load_catalog(&Source::Embedded).unwrap());
    assert_eq!(c.players[0].height * UNIT_PX, table().reference_px);
}

#[test]
fn go_profil_behaelt_die_alten_hoehen() {
    let k2c = with_profile(K2C, || load_catalog(&Source::Embedded).unwrap());
    let go = with_profile(GO, || load_catalog(&Source::Embedded).unwrap());
    assert_eq!(
        go.troops["peasant"].height * UNIT_PX,
        72.9,
        "paper.json › figuren.truppen.peasant"
    );
    assert_ne!(go.troops["peasant"].height, k2c.troops["peasant"].height);
    assert_eq!(
        go.bosses["goblinLeader"].height * UNIT_PX,
        150.0,
        "Boss mit eigenem Asset"
    );
}

/// Der Anteil `sicht` stimmt mit der gerenderten Grafik überein (neu messen, wenn ein Asset neu gezeichnet wird).
#[test]
fn sicht_stimmt_mit_der_grafik() {
    let t = table();
    if !grafik().join("figuren/monarch/manifest.json").exists() {
        eprintln!("🐛 Grafik nicht gerendert (task gen:paper), Abgleich übersprungen");
        return;
    }
    let mut bad = Vec::new();
    for (asset, a) in &t.assets {
        let dir = match a.stage.as_str() {
            "endboss" => grafik().join("gemalt").join(asset), // gibt es nur gemalt, und das nicht überall
            _ => grafik().join(asset),
        };
        if a.stage == "endboss" && !dir.join("manifest.json").exists() {
            continue;
        }
        let got = measure(&dir);
        if (got - a.visible).abs() > 0.02 {
            bad.push(format!("{asset}: Tabelle {} gemessen {got:.3}", a.visible));
        }
    }
    assert!(bad.is_empty(), "sicht veraltet:\n{}", bad.join("\n"));
}

/// Sichtbare Höhe (Alpha > 16) des ersten Bildes der Ruhe-Animation geteilt durch die Rahmenhöhe.
fn measure(dir: &Path) -> f64 {
    let m: serde_json::Value = serde_json::from_slice(&std::fs::read(dir.join("manifest.json")).unwrap()).unwrap();
    let anims = m["animationen"].as_object().unwrap();
    let name = if anims.contains_key("idle") {
        "idle"
    } else {
        anims.keys().next().unwrap()
    };
    // Papier nennt die Bildgröße einmal, gemalte Blätter je Bewegung
    let size = |k: &str| anims[name][k].as_u64().or(m[k].as_u64()).unwrap() as usize;
    let (fw, fh) = (size("frameW"), size("frameH"));
    let img = crate::art::read_png(&dir.join(anims[name]["datei"].as_str().unwrap())).unwrap();
    let (pix, w) = (&img.pix, img.width);
    let w = w as usize;
    let rows: Vec<usize> = (0..fh)
        .filter(|&y| (0..fw).any(|x| pix[(y * w + x) * 4 + 3] > 16))
        .collect();
    (rows.last().unwrap() - rows.first().unwrap() + 1) as f64 / fh as f64
}

/// AC-20: Alle zwanzig Wesen der Tiefen haben eine Zeile, und je Ebene steigt die Größe von klein über stärker zum Boss, in der
/// Tabelle und in den gemalten Blättern, soweit sie da sind.
#[test]
fn wesen_der_tiefen_steigen_an() {
    let t = table();
    let painted_top = |id: &str| -> Option<f64> {
        let raw = std::fs::read(grafik().join("gemalt").join(id).join("manifest.json")).ok()?;
        let m: serde_json::Value = serde_json::from_slice(&raw).ok()?;
        Some(-m["animationen"]["idle"]["rahmen"][1].as_f64()?)
    };
    for level in BEINGS {
        let m = level.map(|id| t.stages[&t.assets.get(id).unwrap_or_else(|| panic!("{id} ohne Zeile")).stage].m);
        assert!(m.is_sorted(), "{level:?}: {m:?}");
        assert!(m[0] < m[2] && m[2] < m[3], "klein, stärker, Boss: {m:?}");
        let tops: Vec<f64> = level[2..].iter().filter_map(|id| painted_top(id)).collect();
        assert!(tops.is_sorted_by(|a, b| a < b), "gemalt {level:?}: {tops:?}");
    }
}

/// Manifest eines gemalten Blatts; `None`, solange es nicht gemalt ist.
fn painted_manifest(id: &str) -> Option<serde_json::Value> {
    let raw = std::fs::read(grafik().join("gemalt").join(id).join("manifest.json")).ok()?;
    serde_json::from_slice(&raw).ok()
}

/// Höhe eines gemalten Wesens über dem Boden laut Rahmen seiner Ruhe-Bewegung, in Punkten.
fn top(id: &str, anim: &str) -> Option<f64> {
    Some(-painted_manifest(id)?["animationen"][anim]["rahmen"][1].as_f64()?)
}

/// Bei der Fledermaus steckt die Flughöhe im Rahmen, und der Rahmen umschließt alle Flügelschläge. Als Maß gilt darum der
/// mittlere sichtbare Leib je Bild (Alpha > 16), in Punkten.
fn flying_body(id: &str) -> Option<f64> {
    let m = painted_manifest(id)?;
    let a = &m["animationen"]["idle"];
    let n = |k: &str| usize::try_from(a[k].as_u64().unwrap()).unwrap();
    let (fw, fh, cols) = (n("frameW"), n("frameH"), n("spalten"));
    let img = crate::art::read_png(&grafik().join("gemalt").join(id).join(a["datei"].as_str().unwrap())).unwrap();
    let w = img.width as usize;
    let mut heights: Vec<usize> = (0..n("frames"))
        .map(|i| {
            let (x, y) = (i % cols * fw, i / cols * fh);
            let rows: Vec<usize> = (y..y + fh)
                .filter(|&r| (x..x + fw).any(|c| img.pix[(r * w + c) * 4 + 3] > 16))
                .collect();
            rows.last().unwrap() - rows.first().unwrap() + 1
        })
        .collect();
    heights.sort_unstable();
    #[allow(clippy::cast_precision_loss)]
    Some(heights[heights.len() / 2] as f64 * a["rahmen"][3].as_f64()? / fh as f64)
}

/// AC-66, AC-75, AC-84, AC-93: Je Ebene steigt die gemalte Größe der drei Gegner.
/// AC-71, AC-80, AC-89, AC-98: Miniboss und Endboss überragen sie und den berittenen König.
#[test]
fn gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig() {
    let king = top("figuren/monarch", "stand");
    for level in BEINGS {
        let foes = [level[0], level[1], level[2]].map(|id| match id {
            "gegner/fledermaus" => flying_body(id),
            _ => top(id, "idle"),
        });
        if let [Some(a), Some(b), Some(c)] = foes {
            assert!(a < b && b < c, "{level:?}: {foes:?}");
            for boss in [level[3], level[4]] {
                let Some(h) = top(boss, "idle") else { continue };
                assert!(
                    h > c && king.is_none_or(|k| h > k),
                    "{boss}: {h} gegen {c} und König {king:?}"
                );
            }
        } else {
            eprintln!("🐛 Gemalte Blätter fehlen, Größenvergleich übersprungen: {level:?}");
        }
    }
}

/// Gebäude und Objekte: `apply_sizes` bringt die sichtbare Höhe auf Stufe × M, ersetzt den Faktor aus paper.json und
/// lässt Figuren-Sheets in Ruhe.
#[test]
fn sheets_bekommen_die_stufenhoehe() {
    use crate::art::{Sheet, apply_sizes};
    let t = table();
    let mk = |asset: &str| {
        let mut s = Sheet::default();
        (s.asset, s.fh, s.units_per_px) = (asset.into(), 200, 1.0);
        s
    };
    let mut sheets = std::collections::BTreeMap::new();
    for a in ["gebaeude-paper/burg", "truppen/bauer"] {
        sheets.insert((a.to_string(), "stand".to_string()), mk(a));
    }
    apply_sizes(&mut sheets, &t);
    let burg = &sheets[&("gebaeude-paper/burg".to_string(), "stand".to_string())];
    let vis = t.assets["gebaeude-paper/burg"].visible * burg.fh as f64 * burg.units_per_px;
    let want = t.target_px("gebaeude-paper/burg").unwrap() / t.reference_px;
    assert!((vis / t.reference_px - want).abs() < 1e-9, "Burg {want} M");
    assert_eq!(
        sheets[&("truppen/bauer".to_string(), "stand".to_string())].units_per_px,
        1.0
    );
}
