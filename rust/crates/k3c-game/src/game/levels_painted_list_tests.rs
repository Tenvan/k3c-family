//! Die Liste der verlangten Stücke (`data/painted-packs.json › pieces`): Jeder Name, nach dem das Spiel fragt, steht darin, und
//! die gemalten Bilder des Repos erfüllen sie. Dass sie zu `tools/paint` passt, prüft `tools/paint/registry.test.ts`.

use std::collections::BTreeSet;
use std::rc::Rc;

use k3c_data::painted::PAINTED_LEVELS;

use super::levels_painted_tests::{files, need, worlds};
use super::*;
use crate::art::complete::{check, wanted};
use crate::art::effect_sheets::{NEEDED, SHEETS};
use crate::art::packs::shared;
use crate::art::{WorldViews, rider_sheets};

/// Alle Namen, die `Planner` für irgendeine Ebene, Welt und jeden Endboss nennt.
fn asked(planner: &Planner) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    let bosses = planner.data.bosses.end_bosses.iter().map(|b| Lair::Boss(b.id.clone()));
    let lairs: Vec<Lair> = bosses.chain([Lair::None, Lair::Usual, Lair::Guest]).collect();
    for level in PAINTED_LEVELS {
        let river = planner.river(&need(level, Lair::None)).unwrap_or_default();
        out.extend(river.own.into_iter().chain(river.old));
        for (world, skins) in worlds() {
            for lair in &lairs {
                let n = Need {
                    skins: Rc::clone(&skins),
                    world: Some(world.as_str().into()),
                    ..need(level, lair.clone())
                };
                out.extend(planner.pieces(&n).unwrap());
            }
        }
    }
    out
}

/// Was die übrigen Teile des Spiels beim Namen nennen: Welt- und Ladebilder, Effekte, Wetter, Reiter.
fn named() -> BTreeSet<String> {
    let views = WorldViews::read().unwrap();
    let worlds = views.worlds.into_values().flat_map(|v| [v.big, v.card, v.trophy]);
    let effects = NEEDED.iter().chain(&SHEETS).map(|(id, _)| *id);
    let fixed = effects.chain(rider_sheets()).map(String::from);
    worlds.chain(views.levels.into_values()).chain(fixed).collect()
}

/// Ein Name mit Bindestrich am Ende meint alle, die so beginnen; davon muss es mindestens einen geben.
#[test]
fn jeder_verlangte_name_steht_in_der_liste() {
    let list: BTreeSet<String> = wanted();
    let there = |n: &String| match n.ends_with('-') {
        true => list.iter().any(|id| id.starts_with(n.as_str())),
        // Manchen Monarchen gibt es nur im Kleid seiner Welt (`sengoku-monarchin-rappe`)
        false => {
            list.contains(n)
                || n.strip_prefix("figuren/")
                    .is_some_and(|m| list.iter().any(|id| id.ends_with(&format!("-{m}"))))
        }
    };
    let all = &asked(&Planner::open().unwrap()) | &named();
    assert!(all.len() > 200, "{}", all.len());
    let lost: Vec<&String> = all.iter().filter(|n| !there(n)).collect();
    assert!(
        lost.is_empty(),
        "das Spiel fragt danach, data/painted-packs.json › pieces kennt sie nicht: {lost:?}"
    );
}

#[test]
fn die_bilder_des_repos_sind_vollstaendig() {
    let Some(files) = files() else { return };
    let gaps = check(&files);
    assert!(gaps.is_empty(), "{gaps:#?}");
}

/// Eine neue Quellgruppe landet nicht still im gemeinsamen Paket: Sie steht in `data/painted-packs.json` bei ihren Ebenen oder
/// mit Absicht unter `shared`.
#[test]
fn gemeinsam_ist_nur_was_so_gewollt_ist() {
    let Some(files) = files() else { return };
    let stray: BTreeSet<String> = shared(&files)
        .iter()
        .map(|id| (id, files.source(id)))
        .filter(|(_, (source, wanted))| !source.is_empty() && !wanted.contains(*source)) // leer: wird gerade gemalt
        .map(|(id, (source, _))| format!("{id} aus {source:?}"))
        .collect();
    assert!(stray.is_empty(), "ohne Zuordnung: {stray:#?}");
}

/// Neue Gegner und Bosse fallen von selbst in das Paket ihrer Tiefe; keines bleibt liegen, keines ist doppelt.
#[test]
fn jeder_gegner_hat_sein_paket() {
    let planner = Planner::of_repo();
    let ids = |level: &str, lair| planner.pieces(&need(level, lair)).unwrap();
    let wald = ids("forest", Lair::None);
    for id in [
        "gegner/gier",
        "gegner/wolf",
        "gegner/alphawolf",
        "gegner/goblin",
        "bosse/goblin-anfuehrer",
    ] {
        assert!(wald.iter().any(|w| w == id), "{id}");
    }
    let own = "bosse/wald-haeuptling".to_string();
    let boss = Lair::Boss("forestChieftain".into());
    assert_eq!(
        [wald.contains(&own), ids("forest", boss).contains(&own)],
        [false, true],
        "nur mit Bau"
    );
    assert!(ids("forest", Lair::Usual).contains(&own));
    assert!(
        !wald.iter().any(|w| w.starts_with("truppen/")),
        "Truppen sind gemeinsam"
    );

    let foes = |depth: i64| planner.enemies(&need("", Lair::None), depth).len();
    assert!((0..5).all(|d| foes(d) >= 3), "jede Tiefe kennt ihre Gegner");
    let Some(files) = files() else { return };
    let worlds = worlds();
    let levels = planner.data.biomes.iter().flat_map(|b| {
        worlds.iter().map(|(_, skins)| Need {
            skins: Rc::clone(skins),
            ..need(&b.id, Lair::Usual)
        })
    });
    let known: BTreeSet<String> = levels.flat_map(|n| planner.creatures(&n).unwrap()).collect();
    let lost: Vec<&str> = files
        .ids()
        .filter(|id| id.starts_with("gegner/") || id.starts_with("bosse/"))
        .filter(|id| !known.contains(*id))
        .collect();
    assert!(lost.is_empty(), "Blätter ohne Gegner: {lost:?}");
}
