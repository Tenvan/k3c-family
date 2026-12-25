//! Port von `native/k3c-game/actors/catalog_test.go`.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use super::*;
use crate::art::skins::skins_tests::PaintedDir;

// Pfade relativ zum Crate (Go: relativ zum Paket).
fn painted_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt")
}

fn load() -> Catalog {
    load_catalog(&Source::Embedded).unwrap()
}

/// dataKinds liest die Schlüssel einer Daten-Datei (troops.json, enemies.json), sortiert.
fn data_kinds(name: &str) -> Vec<String> {
    let raw = Source::Embedded.read(name).unwrap();
    let m: BTreeMap<String, serde_json::Value> = serde_json::from_str(&raw).unwrap();
    m.into_keys().collect()
}

/// AC-03 (B-796/AC-02): Jeder Figurentyp aus data/ hat eine Zuordnung, eine Höhe und sein gemaltes Blatt.
#[test]
fn jede_figur_hat_ein_gemaltes_blatt() {
    let c = load();
    let mut looks: BTreeMap<String, Look> = BTreeMap::new();
    looks.insert("monarch".to_string(), c.player(0));
    for k in data_kinds("troops.json") {
        let l = c.troops.get(&k).unwrap_or_else(|| panic!("Truppe {k} ohne Look"));
        looks.insert(format!("truppe {k}"), l.clone());
    }
    for k in data_kinds("enemies.json") {
        let l = c.enemy(&k, false).unwrap_or_else(|| panic!("Gegner {k} ohne Look"));
        looks.insert(format!("gegner {k}"), l);
    }
    for (k, l) in &c.bosses {
        looks.insert(format!("boss {k}"), l.clone());
    }
    for (name, l) in &looks {
        assert!(l.height > 0.0, "{name}: ohne Höhe");
        let sheet = painted_dir().join(&l.asset).join("manifest.json");
        assert!(sheet.is_file(), "{name}: {} fehlt", sheet.display());
    }
    // Endbosse ohne eigenes Asset zeigen die Basisart (B-993): jeder Eintrag in bossAssets ist ein Boss der Daten.
    for (id, _) in BOSS_ASSETS {
        assert!(c.bosses.contains_key(id), "bossAssets kennt {id:?}, die Daten nicht");
    }
}

#[test]
fn catalog_values() {
    let c = load();
    assert_eq!(c.world_mounts["camel"], "reittiere/kamel");
    let p = c.player(1);
    assert!(
        p.asset == "figuren/monarch" && p.variant == "spieler2" && p.height == 121.5 / UNIT_PX,
        "Spieler 2: {p:?}"
    );
    let b = c.enemy("bat", false);
    assert!(
        b.as_ref().is_some_and(|b| b.lift == 130.0 / UNIT_PX),
        "Fledermaus: {b:?}"
    );
    let g = c.enemy("mineGhost", false);
    assert!(g.as_ref().is_some_and(|g| g.alpha == 0.85), "Grubengeist: {g:?}");
    assert!(c.enemy("goblinLeader", true).is_some(), "Boss goblinLeader fehlt");
    assert!(c.enemy("gibtsnicht", false).is_none(), "unbekannter Gegner gefunden");
}

#[test]
fn catalog_reports_gaps() {
    let files: BTreeMap<&str, &str> = BTreeMap::from([
        (
            "paper.json",
            r#"{"spieler": ["figuren/monarch"], "reittiere": {}, "truppen": {"vagrant": "truppen/landstreicher"},
				"figuren": {"spieler": [], "truppen": {}}}"#,
        ),
        ("bosses.json", r#"{"bosses": [{"id": "neu"}], "endBosses": []}"#),
        ("enemies.json", r#"{"notes": "", "wolf": {"depth": 0}}"#),
    ]);
    let read = |name: &str| {
        files
            .get(name)
            .map(|s| (*s).to_string())
            .ok_or_else(|| Fehler::Lesen(format!("data/{name}: open {name}: file does not exist")))
    };
    let err = load_catalog_from(&read).expect_err("Lücken nicht gemeldet").to_string();
    for want in ["figuren.spieler", "figuren.truppen.vagrant", "Boss \"neu\""] {
        assert!(err.contains(want), "Meldung ohne {want:?}: {err}");
    }
}

/// WE6.6 (B-994): Das Ersatz-Asset der Welt ersetzt nur das zugeordnete Asset; ohne Zuordnung bleibt der Look.
#[test]
fn skinned_ersetzt_nur_zugeordnete_assets() {
    let look = Look {
        asset: "gegner/wolf".to_string(),
        variant: String::new(),
        height: 1.0,
        lift: 0.0,
        alpha: 1.0,
    };
    let dir = PaintedDir::new("katalog", &[("gegner/mumie", &["idle", "lauf", "angriff"])]);
    let probe = dir.probe();
    let rules = crate::art::skins::Rules {
        probe: &probe,
        takes: crate::art::skins::takes_all,
        variants: crate::art::skins::no_variants,
        need: &["idle", "lauf", "angriff"],
        rigs: true,
    };
    let mut skins = crate::art::skins::Skins::default();
    // Ersatz ohne gemaltes Blatt: Basis bleibt
    let raw = BTreeMap::from([("gegner/wolf".to_string(), "gegner/zombie".to_string())]);
    skins.prepare(&raw, &rules);
    assert_eq!(skinned(look.clone(), Some(&skins)).asset, "gegner/wolf");
    assert_eq!(skinned(look.clone(), None), look, "ohne aktive Skins unverändert");
    let raw = BTreeMap::from([("gegner/wolf".to_string(), "gegner/mumie".to_string())]);
    skins.prepare(&raw, &rules);
    let l = skinned(look.clone(), Some(&skins));
    assert_eq!(l.asset, "gegner/mumie");
    assert_eq!(l.height, look.height, "Maße der Basisart");
}

/// WE6.6 (B-993/AC-01): Jeder Endboss der Tiefen 0 bis 4 hat einen Look; ohne eigenes Asset zeigt er das Asset seiner
/// Basisart in Boss-Höhe, mit Asset sein eigenes.
#[test]
fn endbosse_je_tiefe_mit_asset_oder_basisart() {
    let c = load();
    let raw = Source::Embedded.read("bosses.json").unwrap();
    let v: serde_json::Value = serde_json::from_str(&raw).unwrap();
    let ends = v["endBosses"].as_array().unwrap();
    let mut depths: Vec<i64> = ends.iter().map(|b| b["depth"].as_i64().unwrap()).collect();
    depths.sort_unstable();
    assert_eq!(depths, vec![0, 1, 2, 3, 4], "Endboss je Tiefe");
    for b in ends {
        let id = b["id"].as_str().unwrap();
        let look = c.enemy(id, true).unwrap_or_else(|| panic!("Endboss {id} ohne Look"));
        assert!(look.height > 0.0, "{id}: ohne Höhe");
        match BOSS_ASSETS.iter().find(|(k, _)| *k == id) {
            Some((_, own)) => assert_eq!(look.asset, *own, "{id}: eigenes Asset"),
            None => {
                let base = c.enemy(b["base"].as_str().unwrap(), false).unwrap();
                assert_eq!(look.asset, base.asset, "{id}: Asset der Basisart");
                assert!(
                    (look.height - base.height * stand_in_factor()).abs() < 1e-9,
                    "{id}: Faktor aus paper.json mal Basisart"
                );
            }
        }
    }
}

fn stand_in_factor() -> f64 {
    let raw = Source::Embedded.read("paper.json").unwrap();
    let v: serde_json::Value = serde_json::from_str(&raw).unwrap();
    v["skalierung"][STAND_IN_SCALE].as_f64().expect("Faktor in paper.json")
}

/// B-993: Die Größe des Ersatz-Bosses folgt dem Wert in den Daten; ohne Faktor scheitert der Katalog mit dem Schlüssel.
#[test]
fn ersatz_boss_faktor_kommt_aus_den_daten() {
    let with = |value: Option<f64>| {
        load_catalog_from(&|name| {
            let raw = Source::Embedded.read(name)?;
            if name != "paper.json" {
                return Ok(raw);
            }
            let mut v: serde_json::Value = serde_json::from_str(&raw).unwrap();
            let map = v["skalierung"].as_object_mut().unwrap();
            match value {
                Some(f) => map.insert(STAND_IN_SCALE.to_string(), f.into()),
                None => map.remove(STAND_IN_SCALE),
            };
            Ok(v.to_string())
        })
    };
    let c = with(Some(4.0)).unwrap();
    assert!((c.bosses["pitLord"].height - c.enemies["zombie"].height * 4.0).abs() < 1e-9);
    let err = with(None).unwrap_err().to_string();
    assert!(err.contains(STAND_IN_SCALE), "{err}");
}
