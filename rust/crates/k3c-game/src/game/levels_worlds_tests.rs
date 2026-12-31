//! B-1417: Jede eigene Welt lädt ihre Landschaft und ihre Siedlung statt der des Königswalds, aus den gemalten Blättern des
//! Repos. Rückfall und Freigabe prüft `art/pack_dress_tests.rs`, den Speicher `levels_painted_tests.rs`.

use std::collections::BTreeSet;
use std::rc::Rc;

use k3c_data::painted::WORLD_SURFACES;

use super::levels_painted_tests::{files, need, riders, world_levels, worlds};
use super::*;
use crate::art::complete::wanted;
use crate::art::packs::shared;
use crate::art::painted_files::Files;
use crate::art::rider_sheets;

/// Bauten, die jede Welt selbst zeigt; Treppen, Gerüste, Feuer und die besonderen Bauten bleiben gemeinsam.
const TOWN: [&str; 16] = [
    "bogner",
    "burg",
    "farm",
    "hafen",
    "heilplatz",
    "hintergrundmauer",
    "kaserne",
    "lager",
    "mauer",
    "rekrutierungslager",
    "ruestkammer",
    "schiff",
    "schmiede",
    "taverne",
    "turm",
    "werkstatt",
];

/// Was in jeder Ebene der Welt `world` liegt: Gemeinsames und ihre Siedlung.
fn settled(files: &Files, world: Option<&str>) -> BTreeSet<String> {
    &shared(files) | &files.dress(&files.dressed(), world, &BTreeSet::new())
}

#[test]
fn jede_welt_laedt_ihre_landschaft_und_siedlung() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    let list = wanted();
    for world in WORLD_SURFACES {
        let n = Need {
            world: Some(world.into()),
            ..need("forest", Lair::None)
        };
        let names = files.matching(&planner.pieces(&n).unwrap());
        let land = files.dress(&names, Some(world), &BTreeSet::new());
        let own = |id: &&String| id.starts_with(&format!("landschaft-{world}/"));
        assert!(land.iter().filter(own).count() > 80, "{world}: {}", land.len());
        // Vom Königswald bleiben nur Himmel, Sterne, Mond, Nebel, Schatten und Wasser
        let common: Vec<_> = land.iter().filter(|id| id.starts_with("landschaft/")).collect();
        assert!(common.len() <= 6, "{world}: {common:?}");
        let town = settled(&files, Some(world));
        for house in TOWN {
            let (own, base) = (format!("gebaeude-{world}/{house}"), format!("gebaeude-paper/{house}"));
            assert!(town.contains(&own) && !town.contains(&base), "{world}: {house}");
            assert!(list.contains(&own), "{own} fehlt in data/painted-packs.json › pieces");
        }
        assert!(town.contains("gebaeude-paper/feuer") && town.contains("gebaeude-paper/treppe-hoch"));
    }
    // Schmuck der Burg: Pagode und Tempel tragen ihren eigenen, Britanniens Burg den gemeinsamen
    let ausbau = |world| settled(&files, Some(world)).contains("gebaeude-paper/burg-ausbau");
    assert_eq!(["sengoku", "nil", "britannien"].map(ausbau), [false, false, true]);
    let plain = settled(&files, Some("standard"));
    assert!(!plain.iter().any(|id| {
        files
            .homes
            .dress
            .values()
            .flatten()
            .any(|(_, own)| id.starts_with(own.as_str()))
    }));
}

/// Häuser, Wetter und Schilder einer Welt gibt es nur an der Oberfläche; Helden, Ninjas und das Königsschwert kommen auch nach unten.
#[test]
fn nur_oben_moegliches_laedt_nicht_in_den_tiefen() {
    let Some(files) = files() else { return };
    let top = &files.homes.levels["forest"];
    for id in ["effekte/taifun-bank", "gebaeude-paper/teehaus", "gebaeude-paper/sphinx"] {
        assert!(top.iter().any(|n| n == id), "{id}");
    }
    let deep = |world, level| files.of_level(world, level);
    for (world, stays) in [
        (
            "sengoku",
            &["truppen/ninja", "objekte/versteckbusch", "objekte/banner-meister"][..],
        ),
        ("nil", &["objekte/obelisk"]),
        (
            "britannien",
            &[
                "objekte/steinkreis",
                "objekte/koenigsschwert",
                "objekte/banner-tafelritter",
            ],
        ),
    ] {
        assert_eq!(deep(world, "forest"), files.of_world(world), "{world}: oben alles");
        for level in ["cave", "mine", "ironhold", "crystal"] {
            let got = deep(world, level);
            assert!(stays.iter().all(|id| got.contains(*id)), "{world} {level}: {got:?}");
            assert!(
                got.iter().all(|id| !id.starts_with("gebaeude-paper/")),
                "{world} {level}: {got:?}"
            );
            assert!(got.len() < files.of_world(world).len());
        }
    }
    let known: Vec<_> = files.homes.worlds.values().flatten().collect();
    let worn = files.dressed();
    let odd = |n: &&String| !n.starts_with("landschaft-") && !known.contains(n) && !worn.contains(*n);
    assert_eq!(
        top.iter().filter(odd).collect::<Vec<_>>(),
        Vec::<&String>::new(),
        "gehört keiner Welt und wird von keiner ersetzt"
    );
}

/// Jedes eigene Bild einer Welt lädt in ihr mit mindestens einer Ebene oder einem Monarchen, auch wenn es kein gemeinsames ersetzt (Risse der Pagode).
/// Ausgenommen ist nur, was auch im Königswald nie lädt, weil das Spiel nicht danach fragt.
#[test]
fn jedes_eigene_bild_laedt_mit_seiner_welt() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    let mut idle = Vec::new();
    let plain = world_levels(&files, &planner, ("standard", &Rc::default()));
    let plain: BTreeSet<&String> = plain.values().flatten().collect();
    let unasked = |id: &String| {
        let base = files.stands_for(id);
        base.is_some_and(|b| files.jobs(&b).is_ok() && !plain.contains(&b))
    };
    for (world, skins) in worlds() {
        let levels = world_levels(&files, &planner, (world.as_str(), &skins));
        let ridden = riders(&rider_sheets().collect::<Vec<_>>());
        let ridden = files.dress(&ridden, Some(&world), &BTreeSet::new());
        let loaded: BTreeSet<&String> = levels.values().flatten().chain(&ridden).collect();
        let looks = files.homes.dress.get(&world).into_iter().flat_map(|d| d.values());
        let looks: Vec<&String> = looks.collect();
        let own = files
            .ids()
            .filter(|id| looks.iter().any(|l| id.starts_with(l.as_str())));
        let own = own.map(String::from).chain(files.of_world(&world));
        idle.extend(
            own.filter(|id| !loaded.contains(id) && !unasked(id))
                .map(|id| format!("{world}: {id}")),
        );
    }
    assert!(idle.is_empty(), "lädt nie: {idle:#?}");
}

/// Von der Landschaft des Königswalds und ihren Gegenstücken liegen in den Tiefen nur die gemeinsamen Stücke und Jungbäume.
#[test]
fn landschaft_der_oberflaeche_bleibt_oben() {
    let Some(files) = files() else { return };
    let planner = Planner::of_repo();
    for (world, skins) in worlds() {
        for (level, ids) in world_levels(&files, &planner, (world.as_str(), &skins)) {
            let tall = ids.iter().filter(|id| {
                let base = files.stands_for(id).unwrap_or_else(|| (*id).clone());
                ["burg", "krone-", "busch-", "wolke-"]
                    .iter()
                    .any(|n| base.starts_with(&format!("landschaft/{n}")))
            });
            let n = tall.count();
            assert_eq!(n > 0, level == "forest", "{world} {level}: {n}");
        }
    }
}
