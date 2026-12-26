//! Weltauswahl mit gemalten Karten (B-1383).

use std::cell::RefCell;
use std::rc::Rc;

use super::scenic_cards::{SHOWN, card_places};
use super::testutil::{FakeSession, PAD1, new_menus, press, step_through};
use super::worldpick::new_world_pick;
use super::{Probe, Shared};
use crate::view::input::Action;
use crate::view::session::WorldInfo;

fn worlds(n: usize) -> Vec<WorldInfo> {
    ["standard", "sengoku", "nil", "britannien", "eigene", "noch"]
        .into_iter()
        .take(n)
        .map(|id| WorldInfo {
            id: id.to_string(),
            name: id.to_string(),
            ..WorldInfo::default()
        })
        .collect()
}

fn menus(has: Probe) -> Shared {
    let m = new_menus();
    m.borrow_mut().painted = Some(has);
    m
}

/// Mit gemalten Bildern fragt die Auswahl je Welt die gemalte Karte und Trophäe an.
#[test]
fn auswahl_nimmt_gemalte_karten() {
    let asked = Rc::new(RefCell::new(Vec::new()));
    let log = Rc::clone(&asked);
    let m = menus(Box::new(move |a| {
        log.borrow_mut().push(a.to_string());
        true
    }));
    let mut s = FakeSession {
        worlds: Some(worlds(5)),
        ..FakeSession::default()
    };
    let mut sc = new_world_pick(&m, PAD1);
    step_through(&mut sc, &mut s, &[press(PAD1, &[Action::Right])]);
    sc.fill("de");
    let pg = sc.pg.borrow();
    assert_eq!(pg.card_sel, 1);
    let art: Vec<&str> = pg.cards.iter().map(|c| c.art.as_str()).collect();
    assert_eq!(art[1], "weltbilder/sengoku-karte");
    assert_eq!(art[4], "weltbilder/standard-karte", "eigene Welt ohne Bild");
    assert_eq!(pg.cards[3].trophy, "weltbilder/trophaee-britannien");
    assert!(asked.borrow().iter().all(|a| a.starts_with("weltbilder/")));
}

/// Ohne gemalte Bilder stehen dunkle Karten da, jede mit dem Namen ihrer Welt; die Auswahl bleibt bedienbar.
#[test]
fn ohne_gemalte_bilder_stehen_karten_mit_namen_da() {
    for m in [new_menus(), menus(Box::new(|_| false))] {
        let mut s = FakeSession {
            worlds: Some(worlds(3)),
            ..FakeSession::default()
        };
        let mut sc = new_world_pick(&m, PAD1);
        step_through(&mut sc, &mut s, &[press(PAD1, &[Action::Right])]);
        sc.fill("de");
        let pg = sc.pg.borrow();
        let names: Vec<&str> = pg.cards.iter().map(|c| c.name.as_str()).collect();
        assert_eq!((names, pg.card_sel), (vec!["standard", "sengoku", "nil"], 1));
        assert!(pg.cards.iter().all(|c| c.art.is_empty() && c.trophy.is_empty()));
    }
}

/// Vier Karten nebeneinander, die gewählte größer; ab der fünften schiebt die Reihe, die Wahl bleibt sichtbar.
#[test]
fn karten_stehen_nebeneinander_und_schieben() {
    for (n, sel) in [(1, 0), (4, 0), (4, 3), (6, 0), (6, 5), (6, 3)] {
        let (first, places) = card_places(n, sel);
        assert_eq!(places.len(), n.min(SHOWN));
        assert!((first..first + places.len()).contains(&sel), "{n}/{sel}");
        for (i, p) in places.iter().enumerate() {
            assert!(p.0 >= 0.0 && p.0 + p.2 <= 1920.0, "{n}/{sel}: {p:?}");
            assert_eq!(p.2 > 400.0, first + i == sel, "nur die gewählte ist größer");
        }
        for w in places.windows(2) {
            assert!(w[0].0 + w[0].2 < w[1].0, "keine Überlappung");
        }
    }
    assert_eq!(card_places(6, 5).0, 2);
}
