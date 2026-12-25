//! Gewünschte Reiter: eigenes Tier in eigener Farbe, Vorladen am Gatter, Platzhalter für den fehlenden Spieler.

use k3c_sim::state::mount_view::MountGate;
use k3c_sim::state::{Player, World};

use super::*;
use crate::art::packs::IDLE;
use crate::art::packs_testutil::{grafik, rider};
use crate::game::loading::beside::loading_beside_tests::{cave_from, run};

const CAMEL: &str = "figuren/monarch-kamel";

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

fn wanted(worlds: &[World]) -> Vec<(&'static str, bool)> {
    let mut w = Wanted::default();
    w.fill(worlds.iter(), false);
    w.list().iter().map(|r| (r.sheet, r.second)).collect()
}

#[test]
fn ohne_spiel_und_allein_liegt_das_pferd_beider_farben() {
    let home = [(HORSE, false), (HORSE, true)];
    assert_eq!(wanted(&[]), home);
    assert_eq!(wanted(&[world(&[("", 0.0)])]), home);
}

#[test]
fn jeder_reitet_nur_seine_farbe() {
    assert_eq!(
        wanted(&[world(&[("", 0.0), ("camel", 0.0)])]),
        [(HORSE, false), (CAMEL, true)]
    );
    assert_eq!(wanted(&[world(&[("camel", 0.0)])]), [(CAMEL, false), (HORSE, true)]);
}

#[test]
fn am_gatter_laedt_das_neue_tier_vor() {
    let near = 100.0 - NEAR + 1.0;
    assert_eq!(
        wanted(&[world(&[("", near), ("", 0.0)])]),
        [(HORSE, false), (HORSE, true), (CAMEL, false)]
    );
    let owns = [(CAMEL, false), (HORSE, true)];
    assert_eq!(wanted(&[world(&[("camel", near), ("", 0.0)])]), owns, "hat es schon");
    assert_eq!(wanted(&[world(&[("", near), ("", near)])]).len(), MOST);
    let mut w = Wanted::default();
    w.fill([world(&[("", near), ("", near)])].iter(), true);
    assert_eq!(w.list(), HOME, "neben einem großen Bild wird nichts vorgeladen");
}

/// Ein Spielstand auf dem Kamel beginnt hinter der Blende, bis es liegt; danach steigt der Spieler ohne Blende um.
#[test]
fn beginn_wartet_auf_das_reittier_umsteigen_nicht() {
    k3c_data::look::with_profile("k2c", || {
        let c = &mut k3c_platform::Frame::new();
        let root = grafik("reiter-beginn");
        [HORSE, CAMEL].iter().for_each(|id| rider(&root, id));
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
        assert!(!has(&g, HORSE), "das Pferd dieser Farbe ist frei");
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
    let lib = g.parts.art.as_ref().and_then(|a| a.library()).unwrap();
    let lib = lib.borrow();
    lib.packs.as_ref().unwrap().art().has_rider(sheet, false)
}
