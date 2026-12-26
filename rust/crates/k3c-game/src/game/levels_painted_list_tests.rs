//! Die Liste der verlangten Stücke (`data/painted-packs.json › pieces`): Jeder Name, nach dem das Spiel fragt, steht darin, und
//! die gemalten Bilder des Repos erfüllen sie. Dass sie zu `tools/paint` passt, prüft `tools/paint/registry.test.ts`.

use std::collections::BTreeSet;
use std::rc::Rc;

use k3c_data::painted::PAINTED_LEVELS;

use super::levels_painted_tests::{files, need, worlds};
use super::*;
use crate::art::complete::{check, wanted};
use crate::art::effect_sheets::{NEEDED, SHEETS};
use crate::art::{RIDER_SHEETS, WorldViews};

/// Alle Namen, die `Planner` für irgendeine Ebene, Welt und jeden Endboss nennt.
fn asked(planner: &Planner) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    let bosses = planner.data.bosses.end_bosses.iter().map(|b| Lair::Boss(b.id.clone()));
    let lairs: Vec<Lair> = bosses.chain([Lair::None, Lair::Usual, Lair::Guest]).collect();
    for level in PAINTED_LEVELS {
        let river = planner.river(level).unwrap_or_default();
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
    let fixed = effects.chain(RIDER_SHEETS).map(String::from);
    worlds.chain(views.levels.into_values()).chain(fixed).collect()
}

/// Ein Name mit Bindestrich am Ende meint alle, die so beginnen; davon muss es mindestens einen geben.
#[test]
fn jeder_verlangte_name_steht_in_der_liste() {
    let list: BTreeSet<String> = wanted();
    let there = |n: &String| match n.ends_with('-') {
        true => list.iter().any(|id| id.starts_with(n.as_str())),
        false => list.contains(n),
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
