//! Gewünschte Reiter: eigenes Tier, jedes einmal, Vorladen am Gatter, Platzhalter für den fehlenden Spieler.

use k3c_sim::state::mount_view::MountGate;
use k3c_sim::state::{Player, World};

use super::*;
use crate::art::packs::IDLE;
use crate::art::packs_testutil::{grafik, rider};
use crate::art::{HORSE, QUEEN};
use crate::game::loading::beside::loading_beside_tests::{cave_from, run};

const CAMEL: &str = "figuren/monarch-kamel";
const QUEEN_CAMEL: &str = "figuren/monarchin-kamel";

fn world(players: &[(&str, f64)]) -> World {
    let player = |(i, (mount, x)): (usize, &(&str, f64))| Player {
        index: i64::try_from(i).unwrap(),
        mount: (*mount).to_string(),
        x: *x,
        ..Player::default()
    };
    World {
        players: players.iter().enumerate().map(player).collect(),
        mount_gate: Some(MountGate {
            x: 100.0,
            mount: "camel".into(),
            ..MountGate::default()
        }),
        ..World::default()
    }
}

fn wanted(worlds: &[World]) -> Vec<&'static str> {
    let mut w = Wanted::default();
    w.fill(worlds.iter(), false);
    w.list().to_vec()
}

#[test]
fn ohne_spiel_und_allein_liegen_beide_pferde() {
    assert_eq!(wanted(&[]), [HORSE, QUEEN]);
    assert_eq!(wanted(&[world(&[("", 0.0)])]), [HORSE, QUEEN]);
    assert_eq!(
        wanted(&[world(&[("camel", 0.0)])]),
        [CAMEL, QUEEN],
        "für den zweiten Spieler"
    );
}

/// B-1589: Mit der Einstellung reitet der erste Spieler als Königin.
#[test]
fn getauscht_reitet_der_erste_als_koenigin() {
    let mut w = Wanted {
        queen_first: true,
        ..Wanted::default()
    };
    w.fill([world(&[("camel", 0.0)])].iter(), false);
    assert_eq!(w.list(), [QUEEN_CAMEL, HORSE]);
}

/// Jeder Monarch braucht sein eigenes Blatt, auch auf demselben Tier (B-1589).
#[test]
fn jeder_monarch_hat_sein_blatt() {
    assert_eq!(wanted(&[world(&[("", 0.0), ("camel", 0.0)])]), [HORSE, QUEEN_CAMEL]);
    assert_eq!(
        wanted(&[world(&[("camel", 0.0), ("camel", 0.0)])]),
        [CAMEL, QUEEN_CAMEL]
    );
}

#[test]
fn am_gatter_laedt_das_neue_tier_vor() {
    let near = 100.0 - NEAR + 1.0;
    assert_eq!(
        wanted(&[world(&[("", 0.0), ("", 0.0)])]),
        [HORSE, QUEEN],
        "noch weit weg"
    );
    assert_eq!(wanted(&[world(&[("", near), ("", 0.0)])]), [HORSE, QUEEN, CAMEL]);
    let mut w = Wanted::default();
    w.fill([world(&[("", near), ("", near)])].iter(), true);
    assert_eq!(
        w.list(),
        [HORSE, QUEEN],
        "neben einem großen Bild wird nichts vorgeladen"
    );
}

/// B-1373: Zauber laden mit dem König, der sie gelernt hat, der Begleiter mit seinem Spieler; auf beide wartet kein Reiter.
#[test]
fn gelernte_zauber_und_begleiter_kommen_auf_zuruf() {
    let mut wd = world(&[("", 0.0), ("", 0.0)]);
    let all = |wd: &World| {
        let mut w = Wanted::default();
        w.fill([wd].into_iter(), false);
        assert_eq!(w.list(), [HORSE, QUEEN]);
        w.all().to_vec()
    };
    assert_eq!(all(&wd), [HORSE, QUEEN]);
    wd.players[0].skills = ["meteor", "arcanePower"].map(String::from).into();
    wd.players[1].skills = ["heal", "meteor"].map(String::from).into();
    assert_eq!(all(&wd), [HORSE, QUEEN, "zauber/meteor", "zauber/heilung"]);
    wd.companions.list.push(k3c_sim::companion::Companion::default());
    assert_eq!(all(&wd)[4..], [companion::SHEET]);
}

/// Auf der offenen Skill-Seite lädt, was der Spieler lernen kann, nur für ihn und nur solange sie offen ist.
#[test]
fn offene_skill_seite_laedt_lernbare_zauber_vor() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut k3c_platform::Frame::new();
        let mut g = cave_from(grafik("reiter-skillseite"), c, &[0.0, 0.0]);
        let w = g.frame.stages[0].world.as_mut().unwrap();
        let w = std::rc::Rc::make_mut(w);
        w.skill_points += 1;
        let spells = |g: &mut Game, pages: [bool; 2]| {
            g.load.beside.pages[..2].copy_from_slice(&pages);
            g.sync_levels();
            let all = g.load.beside.riders.all().iter();
            all.filter(|s| s.starts_with("zauber/")).count()
        };
        assert_eq!(spells(&mut g, [false, false]), 0);
        assert!(spells(&mut g, [false, true]) > 0, "der zweite blättert");
        assert_eq!(spells(&mut g, [false, false]), 0);
    });
}

/// B-1422: Zwei Tiere und zwei Gatter in zwei Ebenen: Die gerittenen gehen vor, vorgeladen wird nur eines.
#[test]
fn hoechstens_drei_reiter_liegen_zugleich() {
    let at = |mount: &str, gate: &str| {
        let mut w = world(&[(mount, 100.0)]);
        w.mount_gate.as_mut().unwrap().mount = gate.into();
        w
    };
    let mut both = [at("pegasus", "camel"), at("elephant", "wolf")];
    both[0].players.push(Player {
        index: 1,
        x: -500.0,
        mount: "elephant".into(),
        ..Player::default()
    });
    both[1].players[0].index = 1;
    let list = wanted(&both);
    assert_eq!(list, ["figuren/monarch-pegasus", "figuren/monarchin-elefant", CAMEL]);
}

/// Ein Spielstand auf dem Kamel beginnt hinter der Blende, bis es liegt; danach steigt der Spieler ohne Blende um.
#[test]
fn beginn_wartet_auf_das_reittier_umsteigen_nicht() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut k3c_platform::Frame::new();
        let root = grafik("reiter-beginn");
        [HORSE, QUEEN, CAMEL].iter().for_each(|id| rider(&root, id));
        let mut g = cave_from(root, c, &[0.0]);
        ride(&mut g, "camel");
        g.sync_levels();
        assert!(g.held(0), "ohne Bild des Kamels bleibt es dunkel");
        for _ in 0..2000 {
            run(&mut g, c, 1);
            if !g.held(0) {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(1));
        }
        assert!(!g.held(0) && has(&g, CAMEL));
        for _ in 0..IDLE + 1 {
            run(&mut g, c, 1);
        }
        assert!(has(&g, QUEEN), "ihr Pferd wartet auf den zweiten Spieler");
        ride(&mut g, "");
        g.sync_levels();
        assert!(
            !g.held(0) && has(&g, CAMEL),
            "das Kamel bleibt im Bild, bis das Pferd liegt"
        );
    });
}

fn ride(g: &mut Game, mount: &str) {
    for w in g.frame.stages.iter_mut().filter_map(|s| s.world.as_mut()) {
        std::rc::Rc::make_mut(w).players[0].mount = mount.into();
    }
}

fn has(g: &Game, sheet: &str) -> bool {
    let lib = g.parts.art.as_ref().unwrap().borrow();
    lib.packs.as_ref().unwrap().art().has(sheet)
}

/// B-1579: Am Gatter lädt das zurückgelassene Tier vor, damit es nach dem Rücktausch sofort im Bild steht.
#[test]
fn das_zurueckgelassene_tier_laedt_vor() {
    let mut w = world(&[("camel", 100.0), ("camel", 0.0)]);
    assert_eq!(wanted(std::slice::from_ref(&w)), [CAMEL, QUEEN_CAMEL]);
    if let Some(g) = &mut w.mount_gate {
        g.left.insert(0, String::new());
    }
    assert_eq!(wanted(std::slice::from_ref(&w)), [CAMEL, QUEEN_CAMEL, HORSE]);
    // auch ohne Reiter fürs Gatter: vor dem Kauf das eigene, danach das zurückgelassene
    let steeds = |w: &World| {
        let mut l = Wanted::default();
        l.fill([w].into_iter(), true);
        let all = l.all().iter().copied();
        all.filter(|s| s.starts_with("reittiere/")).collect::<Vec<_>>()
    };
    assert_eq!(steeds(&w), ["reittiere/kamel", "reittiere/pferd"]);
    w.players[0].x = 0.0;
    assert!(steeds(&w).is_empty(), "weit weg lädt nichts");
}
