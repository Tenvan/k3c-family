//! Was eine Ebene nicht zeigt, lädt sie nicht: Tiere fremder Orte, Bewegungen ohne Auftritt.

use std::collections::BTreeSet;

use super::levels_painted_tests::{files, guests, mib, most_riders, need, two_players, world_levels, worlds};
use super::*;
use crate::art::WorldViews;
use crate::art::packs::shared;

/// Neben zwei Ebenen mit Bau liegt höchstens ein großes Bild: die Seekarte oder ein Ladebild (`loading_view.rs`, `chart.rs`).
/// Solange es liegt, lädt am Gatter niemand vor (`loading_riders.rs`); im schlimmsten Fall reitet jeder ein anderes Tier.
#[test]
fn seekarte_oder_ladebild_passen_neben_zwei_ebenen() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    let whole = |ids: &[&str]| {
        mib(
            &files,
            &files.matching(&ids.iter().map(|i| (*i).to_string()).collect::<Vec<_>>()),
        )
    };
    let chart: BTreeSet<String> = files
        .ids()
        .filter(|id| id.starts_with("seekarte/"))
        .map(String::from)
        .collect();
    let chart = mib(&files, &chart);
    let mut wrong = Vec::new();
    for (world, skins) in worlds() {
        let common = &(&shared(&files) | &most_riders(&files, &planner, &world, 2)) | &guests(&files);
        let levels = world_levels(&files, &planner, (world.as_str(), &skins));
        let most = two_players(&files, &common, &levels);
        let views = planner
            .data
            .biomes
            .iter()
            .map(|b| WorldViews::shared().loading(&b.id, &world));
        let view = views.map(|id| whole(&[id])).fold(0.0, f64::max);
        assert!(
            chart > 0.0 && view > 0.0,
            "{world}: Karte {chart:.1}, Ladebild {view:.1}"
        );
        let all = most + chart.max(view);
        eprintln!("{world}: zwei Ebenen {most:.1}, Seekarte {chart:.1} oder Ladebild {view:.1}, zusammen {all:.1} MiB");
        if all > 1050.0 {
            wrong.push(format!("{world}: {all:.1} MiB"));
        }
    }
    assert!(wrong.is_empty(), "{wrong:#?}");
}

/// Oben laden beide Tiere der Welt (jede Insel zeigt eines), in der Tiefe das Tier aus `depthMounts` samt Gatter; in Ebenen ohne
/// Gatter keines. Reiter kommen nie mit einer Ebene (B-1422).
#[test]
fn gattertier_nur_an_der_oberflaeche_seiner_welt() {
    let planner = Planner::of_repo();
    let mounts = |world: Option<&str>, level: &str| {
        let mut n = need(level, Lair::None);
        n.world = world.map(Into::into);
        let ids = planner.pieces(&n).unwrap();
        let animal = |id: &&String| id.starts_with("figuren/monarch") || id.starts_with("reittiere/");
        let gate = ids.iter().any(|id| id == "objekte/gatter");
        let animals: Vec<String> = ids.iter().filter(animal).cloned().collect();
        assert!(animals.is_empty() || gate, "{world:?} {level}: Tier ohne Gatter");
        animals
    };
    for (world, own) in [
        ("standard", ["reittiere/hirsch", "reittiere/schimmel"]),
        ("britannien", ["reittiere/einhorn", "reittiere/pegasus"]),
        ("nil", ["reittiere/kamel", "reittiere/elefant"]),
        ("sengoku", ["reittiere/rappe", "reittiere/weisser-wolf"]),
    ] {
        assert_eq!(mounts(Some(world), "forest"), own, "{world}");
        assert_eq!(mounts(Some(world), "cave"), ["reittiere/wolf"], "{world}");
        assert!(mounts(Some(world), "mine").is_empty(), "{world}");
        assert_eq!(mounts(Some(world), "ironhold"), ["reittiere/hoellenhund"], "{world}");
        assert_eq!(mounts(Some(world), "crystal"), ["reittiere/albtraum"], "{world}");
    }
    assert!(
        mounts(None, "forest").is_empty() && mounts(None, "cave").is_empty(),
        "Menü"
    );
}

/// Was laut Daten niemand sieht, lädt nicht, und jeder Eintrag nennt ein gemaltes Blatt.
#[test]
fn ungezeigte_bewegungen_laden_nicht() {
    let Some(files) = files() else { return };
    let anims = |id: &str| {
        files
            .jobs(id)
            .unwrap()
            .iter()
            .map(|j| j.anim.clone())
            .collect::<Vec<_>>()
    };
    for id in ["objekte/portal-wirbel", "objekte/steinkreis-wirbel"] {
        assert_eq!(anims(id), ["idle"], "{id}");
    }
    let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../public/grafik/gemalt");
    for (id, list) in &files.homes.unseen {
        let text = std::fs::read_to_string(dir.join(id).join("manifest.json")).unwrap();
        for anim in list {
            assert!(text.contains(&format!("\"{anim}\"")), "{id} {anim} gibt es nicht");
            assert!(!anims(id).contains(anim), "{id} {anim}");
        }
    }
}
