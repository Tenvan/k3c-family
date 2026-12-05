//! Port von `native/k3c-game/actors/levels_test.go`.

use std::collections::BTreeMap;

use k3c_data::{Source, biome};

use super::*;
use crate::actors::catalog::load_catalog;

/// Je Biom nur die Sheets der Figuren, die dort vorkommen können: der Wald keine, der Kristall Spinne, Splitterling und
/// den Endboss, die Mine Rattenschwarm (auch als Beschwörung der Ratten-Königin) und Grubengeist. Jedes Sheet gehört zu
/// mindestens einem Biom.
#[test]
fn level_sheets_je_biom() {
    let c = load_catalog(&Source::Embedded).unwrap();
    let want: BTreeMap<&str, Vec<&str>> = BTreeMap::from([
        ("forest", vec![]),
        ("cave", vec!["gegner/fledermaus"]),
        ("mine", vec!["gegner/grubengeist", "gegner/rattenschwarm"]),
        (
            "crystal",
            vec![
                "bosse/kristallherz-waechter",
                "gegner/kristallspinne",
                "gegner/splitterling",
            ],
        ),
    ]);
    let mut all: Vec<String> = Vec::new();
    for id in ["forest", "cave", "mine", "ironhold", "crystal"] {
        let raw = Source::Embedded.read(&format!("biomes/{id}.json")).unwrap();
        let w = SimWorld {
            biome: biome::load(id, &raw).unwrap(),
            ..SimWorld::default()
        };
        let got = c.level_sheets(&w, None);
        if let Some(w) = want.get(id) {
            assert_eq!(&got, w, "{id}");
        }
        all.extend(got);
    }
    all.sort_unstable();
    all.dedup();
    assert_eq!(all, c.sheet_assets(), "Sheets ohne Biom: alle Biome gegen Katalog");
    // Go: `LevelSheets(nil)` liefert alle; in Rust gibt es keine fehlende Welt (siehe levels.rs).
}

/// B-993: Die Insel wählt ihren Endboss unabhängig vom Biom (B-981); dessen Sheet lädt auch im Wald, beim Ersatz-Boss
/// das Sheet der Basisart.
#[test]
fn level_sheets_mit_endboss_der_insel() {
    let c = load_catalog(&Source::Embedded).unwrap();
    let bosses = k3c_data::load_all(&Source::Embedded).unwrap().bosses;
    for (id, want) in [
        ("crystalHeartWarden", "bosse/kristallherz-waechter"),
        ("smeltTitan", "gegner/lavaschleim"),
    ] {
        let raw = Source::Embedded.read("biomes/forest.json").unwrap();
        let mut w = SimWorld {
            biome: biome::load("forest", &raw).unwrap(),
            ..SimWorld::default()
        };
        w.lair_boss = bosses.end_bosses.iter().find(|b| b.id == id).cloned();
        assert!(w.lair_boss.is_some(), "{id} in bosses.json");
        let got = c.level_sheets(&w, None);
        assert!(got.iter().any(|a| a == want), "{id}: {got:?}");
    }
}

/// B-994 (WN2.5): Mit aktiven Welt-Skins lädt der Wald das Sheet des Ninja (Ersatz des Wolfs ohne Rig), die Mine das des
/// Moorgeists statt des Grubengeists; ohne Skins bleibt es bei den Basis-Sheets.
#[test]
fn level_sheets_mit_welt_skins() {
    use crate::art::skins::{FileProbe, Rules, Skins, no_variants};
    let c = load_catalog(&Source::Embedded).unwrap();
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public");
    let probe = FileProbe {
        grafik: root.join("grafik"),
        rig: root.join("rig"),
    };
    let raw = BTreeMap::from([
        ("gegner/wolf".to_string(), "gegner/ninja".to_string()),
        ("gegner/grubengeist".to_string(), "gegner/moorgeist".to_string()),
    ]);
    let mut skins = Skins::default();
    let rules = Rules {
        probe: &probe,
        takes: crate::art::skins::takes_all,
        variants: no_variants,
        need: &["idle", "lauf", "angriff"],
        rigs: true,
    };
    skins.prepare(&raw, &rules);
    if skins.get("gegner/wolf").is_none() {
        return; // Grafik nicht gerendert (B-737: `task gen:paper`); die Auflösung prüft art/skins_tests.rs
    }
    let world = |id: &str| SimWorld {
        biome: biome::load(id, &Source::Embedded.read(&format!("biomes/{id}.json")).unwrap()).unwrap(),
        ..SimWorld::default()
    };
    assert_eq!(c.level_sheets(&world("forest"), Some(&skins)), ["gegner/ninja"]);
    let mine = c.level_sheets(&world("mine"), Some(&skins));
    assert!(mine.contains(&"gegner/moorgeist".to_string()) && !mine.contains(&"gegner/grubengeist".to_string()));
    assert!(c.level_sheets(&world("forest"), None).is_empty());
}
