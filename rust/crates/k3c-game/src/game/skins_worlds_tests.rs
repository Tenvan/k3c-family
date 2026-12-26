//! Welt-Skins aller Welten-Dateien (B-994, B-996; WN2.5): Jeder Skin unter `data/worlds` trifft ein Asset, das das Spiel
//! zeichnet, und sein Ersatz liegt gemalt vor und passt nach den Regeln von `actors` bzw. `props` (B-1383); sonst bliebe
//! ohne sichtbare Meldung die Basis stehen. Die gemalten Bilder sind nicht eingecheckt: Fehlen sie, prüft nur der erste Teil.

use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

use crate::actors::catalog::load_catalog;
use crate::art::Config;
use crate::art::skins::{FileProbe, is_figure, resolve};
use crate::props::buildings::{scaffold_look, site_look};
use crate::props::nature::{entity_look, node_look, pickup_look, skin_variants};

type Table = BTreeMap<String, String>;

/// Noch nicht gemalter Ersatz: Bis die Palme kommt (TI4, B-1417), stehen in Ägypten die gemalten Bäume.
const UNPAINTED: [&str; 1] = ["objekte/palme"];

/// Baumarten, deren Ersatz noch nichts bewirkt: Die gemalte Landschaft zeichnet ihre Bäume selbst. Ägypten nennt sie schon
/// für seine Palmen (TI4, B-1417).
const UNDRAWN: [&str; 3] = ["objekte/tanne", "objekte/pappel", "objekte/birke"];

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

/// Die Skin-Tabellen der Welten-Dateien je Welt-ID.
fn tables() -> BTreeMap<String, Table> {
    let dir = std::fs::read_dir(root().join("data/worlds")).expect("data/worlds");
    dir.map(|e| {
        let raw = std::fs::read_to_string(e.expect("Eintrag").path()).expect("Welt lesbar");
        let v: serde_json::Value = serde_json::from_str(&raw).expect("Welt ist JSON");
        let skins = v
            .get("skins")
            .map(|s| k3c_sim::world::skins::decode_world_skins(s).expect("skins gültig"));
        let id = v["id"].as_str().unwrap_or_default().to_string();
        (id, skins.unwrap_or_default())
    })
    .collect()
}

/// Die gemalten Blätter des Repos; `None`, wenn sie nicht gemalt sind (`task gen:gemalt`).
fn painted() -> Option<FileProbe> {
    let probe = FileProbe::of(&Config {
        grafik_dir: root().join("public/grafik"),
        ..Config::default()
    });
    if probe.painted.is_dir() {
        return Some(probe);
    }
    let must = std::env::var_os("K3C_PAINTED_REQUIRE").is_some();
    assert!(!must, "gemalte Grafik fehlt (task gen:gemalt)");
    eprintln!("übersprungen: gemalte Grafik fehlt (task gen:gemalt)");
    None
}

/// Was `actors` bzw. `props` aus der Tabelle annimmt.
fn accepted(raw: &Table, probe: &FileProbe) -> BTreeMap<String, &'static str> {
    let mut all = resolve(raw, &crate::actors::skin_rules(probe));
    all.extend(resolve(raw, &crate::props::skin_rules(probe)));
    all.into_iter().map(|(base, t)| (base, t.asset)).collect()
}

/// Was `props` in Wald und Höhle zeichnet: Bauten mit Gerüst, feste Dinge, Vorkommen und Funde.
fn built() -> BTreeSet<&'static str> {
    let data = k3c_data::load_all(&k3c_data::Source::Embedded).expect("Daten");
    let mut out = BTreeSet::new();
    for kind in data.buildings.keys() {
        out.extend([site_look(kind, "built", 1).asset, scaffold_look(kind).asset]);
    }
    for level in ["forest", "cave"] {
        let things = ["portal", "exit", "bush", "harbor", "recruitCamp"];
        out.extend(
            things
                .iter()
                .filter_map(|e| entity_look(e, level))
                .map(|(l, _)| l.asset),
        );
        let nodes = [
            "rock",
            "copperOre",
            "bush",
            "stoneVein",
            "copperVein",
            "ironVein",
            "crystalVein",
        ];
        // Große und kleine Form des Findlings hängen am Ort
        for x in 0..20 {
            out.extend(nodes.map(|n| node_look(n, f64::from(x), level).asset));
        }
    }
    out.extend(["chest", "skillPoint"].map(|p| pickup_look(p).0.asset));
    out
}

/// AC-08 (WN2.5): Jeder Skin trifft eine Figur oder ein Stück aus Wald und Höhle, bis auf die benannten Baumarten; die
/// Standard-Welt bleibt ohne Skins.
#[test]
fn jeder_skin_trifft_ein_gezeichnetes_asset() {
    let cat = load_catalog(&k3c_data::Source::Embedded).expect("Katalog");
    let figures: BTreeSet<&str> = cat
        .enemies
        .values()
        .chain(cat.bosses.values())
        .map(|l| l.asset.as_str())
        .collect();
    let props = built();
    // Eine Felsart steht für ihre Formen
    let drawn = |base: &str| props.contains(base) || skin_variants(base).iter().any(|v| props.contains(v.as_str()));
    for base in UNDRAWN {
        assert!(!drawn(base), "{base} zeichnet das Spiel wieder: Ausnahme streichen");
    }
    let tables = tables();
    assert_eq!(tables.len(), 4, "vier Welten-Dateien");
    assert!(tables["standard"].is_empty(), "die Standard-Welt bleibt ohne Skins");
    for (world, base) in tables.iter().flat_map(|(w, t)| t.keys().map(move |b| (w, b))) {
        let hit =
            figures.contains(base.as_str()) || (drawn(base) && !is_figure(base)) || UNDRAWN.contains(&base.as_str());
        assert!(hit, "{world}: Basis {base} zeichnet das Spiel nicht");
    }
}

/// B-1383: Jeder Ersatz der Welten-Dateien wird mit seinem gemalten Blatt angenommen.
#[test]
fn jeder_ersatz_ist_gemalt() {
    let Some(probe) = painted() else {
        return;
    };
    for (world, raw) in tables() {
        let got = accepted(&raw, &probe);
        for (base, to) in raw.iter().filter(|(_, to)| !UNPAINTED.contains(&to.as_str())) {
            assert_eq!(got.get(base), Some(&to.as_str()), "{world}: {base} → {to} passt nicht");
        }
    }
}

/// In Ägypten ist der große Findling der Obelisk; der kleine bleibt gemalter Fels, kein zweiter Obelisk.
#[test]
fn aegypten_zeigt_obelisk_und_kleinen_fels() {
    let Some(probe) = painted() else {
        return;
    };
    let got = accepted(&tables()["nil"], &probe);
    assert_eq!(got.get("objekte/felsen-gross"), Some(&"objekte/obelisk"));
    assert_eq!(got.get("objekte/felsen-klein"), None);
}
