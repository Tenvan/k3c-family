//! Die Zauber eines Films liegen geladen da, bevor die Einstellung beginnt, die sie zeigt.

use std::collections::BTreeSet;

use k3c_platform::{Frame as Batch, InputState};

use crate::art::HORSE;
use crate::art::packs_testutil::{grafik, piece, rider};
use crate::fx::spells::{RECIPES, Recipe};
use crate::game::film::tale::tale_tests::world_def;
use crate::game::film::tales::TALES;
use crate::game::film::{Film, Phase};
use crate::game::levels::levels_tests::painted;
use crate::game::loading::beside::film_need;
use crate::game::testutil::{FakeSim, Log, parts};
use crate::game::{Args, Game};
use crate::view::frame::Frame;
use crate::view::screen::StepKind;

fn sheet(skill: &str) -> Option<&'static str> {
    Recipe::of(skill).map(|r| r.sheet)
}

/// Der Startfilm in der Schleife: Bei jedem Zauber lag sein Blatt schon am Anfang der Einstellung.
#[test]
fn jeder_zauber_des_startfilms_liegt_vor_seiner_einstellung() {
    let root = grafik("film-zauber");
    rider(&root, HORSE);
    let film = Film::open(true).expect("Film");
    let spells: BTreeSet<&str> = RECIPES.iter().map(|r| r.sheet).collect();
    spells.iter().for_each(|id| piece(&root, id));
    let c = &mut Batch::new();
    let lib = painted(root, film_need(), c);
    let mut p = parts(StepKind::Stay, &Log::default(), Vec::new());
    p.art = Some(lib);
    let sim = FakeSim::new(0).0.with_script(vec![Frame::default()]); // noch kein Spiel
    let mut g = Game::new(p, Box::new(sim), Args::default()).expect("Schleife");
    g.film = Some(film);
    let (mut shot, mut there, mut seen) = (usize::MAX, BTreeSet::new(), BTreeSet::new());
    while g.film.as_ref().is_some_and(|f| f.phase() == Phase::Rolling) {
        g.advance(&InputState::new());
        g.run_pending_load(c);
        let now = g.film.as_ref().expect("Film").shot;
        if now != shot {
            let lib = g.parts.art.as_ref().expect("Grafik").borrow();
            let art = lib.packs.as_ref().expect("Pakete").art();
            there = spells.iter().filter(|s| art.has(s)).copied().collect();
            shot = now;
        }
        for e in g.frame.events.iter().filter(|e| e.type_() == "skillCast") {
            let skill = e.data["skill"].as_str().expect("Fertigkeit");
            let Some(id) = sheet(skill) else { continue };
            assert!(there.contains(id), "Einstellung {shot}: {id} fehlt");
            seen.insert(id);
        }
    }
    assert!(seen.len() >= 11, "{seen:?}");
    assert_eq!(g.film_spells(), [""; 0], "die Kulisse gibt sie wieder frei");
}

/// Kein Film wirkt einen Zauber, den die Probe nicht kennt; gilt für jedes Drehbuch.
#[test]
fn die_probe_kennt_jeden_zauber() {
    let tale = |t: &str| Film::tale(&world_def(t)).expect("Intro").expect("Bühne");
    let mut films = vec![Film::open(true).expect("Film")];
    films.extend(TALES.iter().map(|t| tale(t.world)));
    for mut film in films {
        while film.phase() == Phase::Rolling {
            film.step();
            let mut f = Frame::default();
            film.fill(&mut f);
            for e in f.events.iter().filter(|e| e.type_() == "skillCast") {
                let id = e.data["skill"].as_str().and_then(sheet);
                assert!(id.is_none_or(|id| film.spells().contains(&id)), "{id:?}");
            }
        }
    }
}
