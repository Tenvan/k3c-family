//! Haufen: viele Münzen an einer Stelle werden ein Hügel, einzelne bleiben einzeln.

use std::rc::Rc;

use k3c_sim::state::{Coin, World};

use super::coin_heap::heap_of;
use super::plan::Planner;
use super::testutil::{StubSheets, camera};
use crate::art::Painted;
use crate::view::cell::Camera;

/// Bild und Ort der Münzen `xs` für eine Kamera `k`.
fn placed(xs: &[f64], k: &Camera) -> Vec<(&'static str, f64)> {
    let coin = |(i, x): (usize, &f64)| Coin {
        id: i as i64,
        x: *x,
        ..Coin::default()
    };
    let w = World {
        coins: xs.iter().enumerate().map(coin).collect(),
        ..World::default()
    };
    let mut p = Planner::new(Some(StubSheets::rc()));
    p.art = Some(Rc::new(Painted::default()));
    p.coins(&w, k);
    p.body.iter().map(|i| (i.look.anim, i.x)).collect()
}

fn drawn(xs: &[f64]) -> Vec<&'static str> {
    placed(xs, &Camera::default()).iter().map(|i| i.0).collect()
}

#[test]
fn endboss_hinterlaesst_einen_haufen_keine_reihe() {
    let row: Vec<f64> = (0..40).map(|i| 50.0 + 0.075 * f64::from(i)).collect();
    assert_eq!(drawn(&row), ["gross"]);
    let mixed = [10.0, 10.1, 10.2, 10.3, 10.4, 10.5, 14.0, 20.0];
    let all = drawn(&mixed);
    assert_eq!(all[0], "klein");
    assert_eq!(all.len(), 3, "zwei Münzen liegen für sich: {all:?}");
    assert_eq!(drawn(&[1.0, 1.2, 1.4]).len(), 3, "wenige bleiben einzeln");
}

#[test]
fn haufen_schrumpft_mit_der_zahl() {
    let anim = |n| heap_of(n, 0.0, 2.0).map(|(l, _)| l.anim);
    assert_eq!(
        [anim(5), anim(6), anim(14), anim(32)],
        [None, Some("klein"), Some("mittel"), Some("gross")]
    );
}

/// Lange Münzreihe: Wer links einsammelt oder die Kamera schwenkt, verschiebt keinen Haufen weiter rechts.
#[test]
fn lange_reihe_behaelt_ihre_haufen() {
    let row: Vec<f64> = (0..600).map(|i| 100.0 + 0.1 * f64::from(i)).collect();
    let all = placed(&row, &Camera::default());
    assert!(all.len() >= 18, "{all:?}");
    for taken in 1..100 {
        let rest = placed(&row[taken..], &Camera::default());
        // Höchstens der angefangene Haufen ganz links ändert sich
        let same = rest.iter().filter(|h| all.contains(h)).count();
        let right = all.iter().filter(|h| h.1 > row[taken] + 1.7).count();
        assert!(same >= right, "{taken} aufgehoben: {rest:?}");
    }
    let whole = |at: f64| placed(&row, &camera(at));
    let (left, right) = (whole(105.0), whole(150.0));
    for halves in [&left, &right] {
        assert!(
            !halves.is_empty() && halves.iter().all(|h| all.contains(h)),
            "{halves:?}"
        );
    }
    assert!(
        left.len() < all.len() && right.len() < all.len(),
        "die Kamera sieht nicht alles"
    );
}
