//! Welt-Skins aller Welten-Dateien (B-994, B-996; WN2.5): Jeder Skin unter `data/worlds` trifft ein Asset, das das Spiel
//! zeichnet, und wird mit den Regeln von `actors` bzw. `props` angenommen (Ersatz ladbar und passend); sonst fiele er auf
//! die Basis zurück. Geprüft gegen die eingecheckten Papier-Specs (PNG und Manifest sind nicht eingecheckt, B-737).

use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

use crate::actors::catalog::load_catalog;
use crate::art::skins::{Probe, Rules, resolve};
use crate::props::assets::level_assets;

fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..")
}

/// Probe aus den Specs: Animationen der Spec, je Stufe `<anim>.s<n>` wie der Renderer; Rig aus `public/rig`.
struct SpecProbe;

impl Probe for SpecProbe {
    fn anims(&self, asset: &str) -> Option<BTreeSet<String>> {
        let raw = std::fs::read_to_string(root().join(format!("public/grafik/{asset}.paper.json"))).ok()?;
        let v: serde_json::Value = serde_json::from_str(&raw).ok()?;
        let stages = v["stufen"].as_array().map_or(0, Vec::len);
        let mut out = BTreeSet::new();
        for a in v["animationen"].as_object()?.keys() {
            out.extend((2..=stages + 1).map(|i| format!("{a}.s{i}")));
            out.insert(a.clone());
        }
        Some(out)
    }
    fn rig(&self, asset: &str) -> bool {
        root().join("public/rig").join(asset).join("rig.json").is_file()
    }
}

/// Die Assets, die `actors` (Gegner, Bosse) und `props` (Wald und Höhle) zeichnen.
fn drawn() -> (BTreeSet<String>, BTreeSet<String>) {
    let cat = load_catalog(&k3c_data::Source::Embedded).expect("Katalog");
    let figures = cat
        .enemies
        .values()
        .chain(cat.bosses.values())
        .map(|l| l.asset.clone())
        .collect();
    let props = ["forest", "cave"].iter().flat_map(|l| level_assets(l)).collect();
    (figures, props)
}

/// Prüft die Tabelle einer Welt: jedes Paar trifft ein gezeichnetes Asset und wird angenommen.
fn check_table(world: &str, raw: &BTreeMap<String, String>) {
    let (figures, props) = drawn();
    let figure_rules: Rules = crate::actors::skin_rules(&SpecProbe);
    let prop_rules: Rules = crate::props::skin_rules(&SpecProbe);
    for (base, to) in raw {
        let rules = if figures.contains(base) {
            &figure_rules
        } else if props.contains(base) {
            &prop_rules
        } else {
            panic!("{world}: Basis {base} zeichnet das Spiel nicht");
        };
        let one = BTreeMap::from([(base.clone(), to.clone())]);
        let t = resolve(&one, rules)
            .remove(base)
            .unwrap_or_else(|| panic!("{world}: {base} → {to} passt nicht (Basis bliebe)"));
        assert_eq!(t.asset, to, "{world}: {base}");
    }
}

/// AC-08 (WN2.5): Jeder Skin jeder Welten-Datei wird angewandt; die Standard-Welt bleibt ohne Skins.
#[test]
fn alle_welten_dateien_skins_werden_angewandt() {
    let mut n = 0;
    for e in std::fs::read_dir(root().join("data/worlds")).expect("data/worlds") {
        let raw = std::fs::read_to_string(e.expect("Eintrag").path()).expect("Welt lesbar");
        let v: serde_json::Value = serde_json::from_str(&raw).expect("Welt ist JSON");
        let id = v["id"].as_str().unwrap_or_default().to_string();
        let skins = v
            .get("skins")
            .map(|s| k3c_sim::world::skins::decode_world_skins(s).expect("skins gültig"))
            .unwrap_or_default();
        if id == "standard" {
            assert!(skins.is_empty(), "die Standard-Welt bleibt ohne Skins");
        }
        check_table(&id, &skins);
        n += 1;
    }
    assert_eq!(n, 4, "vier Welten-Dateien");
}

/// B-996 › Anforderungen: Soll-Zuordnung der drei Welten (ohne Barke, B-989), Vorlage für `world_set`. Jedes Paar trifft
/// ein gezeichnetes Asset und passt.
#[test]
fn soll_zuordnung_b996_passt() {
    let soll: [(&str, &[(&str, &str)]); 3] = [
        (
            "sengoku",
            &[
                ("objekte/ausgang", "objekte/torii"),
                ("objekte/portal", "objekte/samurai-lager"),
                ("gebaeude-paper/turm", "gebaeude-paper/pagode"),
                ("gegner/wolf", "gegner/ninja"),
                ("gegner/hoehlentroll", "gegner/samurai"),
            ],
        ),
        (
            "nil",
            &[
                ("objekte/tanne", "objekte/palme"),
                ("objekte/pappel", "objekte/palme"),
                ("objekte/birke", "objekte/palme"),
                ("objekte/felsen", "objekte/obelisk"),
                ("gegner/wolf", "gegner/skorpion"),
                ("gegner/zombie", "gegner/mumie"),
            ],
        ),
        (
            "britannien",
            &[
                ("objekte/portal", "objekte/steinkreis"),
                ("gebaeude-paper/farm", "gebaeude-paper/rundhaus"),
                ("gegner/goblin-bogenschuetze", "gegner/roemischer-spaeher"),
                ("gegner/grubengeist", "gegner/moorgeist"),
            ],
        ),
    ];
    for (world, pairs) in soll {
        let raw = pairs
            .iter()
            .map(|(a, b)| ((*a).to_string(), (*b).to_string()))
            .collect();
        check_table(world, &raw);
    }
}
