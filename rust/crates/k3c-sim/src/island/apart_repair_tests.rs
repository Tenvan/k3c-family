//! Wer zahlt die Reparatur (B-1435)? Der gesteuerte König mit Krone und dem meisten Gold der ganzen Insel, egal in welcher
//! Ebene er steht (docs/rules/materialien-gebaeude.md § 4).

use super::*;
use crate::island::switch_testutil::fell;
use k3c_data::hub::Stock;

/// König 0 und 1 mit `gold` in den Stufen `at`; jede Stufe in `broken` hat nur einen halb zerstörten Turm und davor einen
/// Handwerker. Der Vorrat ist voll.
fn broken(at: [usize; 2], gold: [i64; 2], broken: &[usize]) -> (Data, Island) {
    let (data, mut isl) = apart("zahler", &[0, 1, 2]);
    for (i, to) in [0, 1].into_iter().zip(at) {
        (0..to).for_each(|_| take_stairs(&mut isl, &data, i, DOWN));
        king_mut(&mut isl, i).gold = gold[i as usize];
    }
    for w in &mut isl.stages {
        w.enemies.clear();
        w.troops.clear();
        w.sites.iter_mut().for_each(|s| s.hp = s.max_hp);
    }
    broken.iter().for_each(|&i| damage(&mut isl.stages[i], "tower"));
    isl.stock = Stock {
        wood: 50,
        stone: 50,
        ..Stock::default()
    };
    isl.sync_stock();
    (data, isl)
}

/// Halb zerstörtes Gebäude der Art `kind` mit einem Handwerker davor.
fn damage(w: &mut World, kind: &str) {
    let si = build_site(w, kind);
    w.sites[si].hp = w.sites[si].max_hp * 0.5;
    let x = w.sites[si].x;
    builder(w);
    if let Some(t) = w.troops.last_mut() {
        t.x = x;
    }
}

fn gold(isl: &Island) -> [i64; 2] {
    [0, 1].map(|i| king(isl, i).gold)
}

/// Laufende Reparaturen je Stufe.
fn repairs(isl: &Island) -> [usize; 3] {
    let busy = |t: &&Troop| t.job.as_ref().is_some_and(|j| j.r#type == "repair");
    [0, 1, 2].map(|i| isl.stages[i].troops.iter().filter(busy).count())
}

fn material(isl: &Island) -> i64 {
    isl.stock.wood + isl.stock.stone
}

/// Der Turm steht im Wald; die Könige stehen mal dort, mal in verschiedenen Ebenen darunter.
#[test]
fn der_reichste_koenig_der_insel_zahlt() {
    let cases = [
        ([1, 2], [20, 11], [18, 11]),
        ([1, 2], [11, 20], [11, 18]),
        ([0, 1], [5, 30], [5, 28]),
        ([0, 1], [30, 5], [28, 5]),
        ([0, 0], [7, 9], [7, 7]),
        ([1, 1], [9, 9], [9, 7]),
    ];
    for (at, before, after) in cases {
        let (data, mut isl) = broken(at, before, &[0]);
        tick(&mut isl, &data, &[]);
        assert_eq!(repairs(&isl), [1, 0, 0], "{at:?} {before:?}");
        assert_eq!(gold(&isl), after, "{at:?} {before:?}");
        assert_eq!(material(&isl), 99, "ein Material");
        run(&mut isl, &data, 2.0);
        assert_eq!(gold(&isl), after, "der Auftrag kostet einmal");
    }
}

/// Wer nicht spielt oder keine Krone trägt, zahlt nicht, weder vor Ort noch aus einer anderen Ebene.
#[test]
fn abwesende_und_kronenlose_zahlen_nicht() {
    for at in [[0, 0], [1, 2]] {
        let (data, mut isl) = broken(at, [50, 40], &[0]);
        king_mut(&mut isl, 0).free = true;
        let w = &mut isl.stages[at[1]];
        let pi = w.players.iter().position(|p| p.index == 1).expect("König 1");
        fell(w, pi);
        let far = w.hub_x + 70.0;
        w.players[pi].crown.as_mut().expect("Krone").x = far;
        run(&mut isl, &data, 1.0);
        assert_eq!((repairs(&isl), gold(&isl)), ([0, 0, 0], [50, 40]), "{at:?}");
        assert_eq!(material(&isl), 100, "nichts gebucht");
        king_mut(&mut isl, 0).free = false;
        tick(&mut isl, &data, &[]);
        assert_eq!(
            (repairs(&isl), gold(&isl)),
            ([1, 0, 0], [48, 40]),
            "{at:?}: er spielt wieder"
        );
    }
}

/// Zwei Ebenen im selben Takt: Es wird nie mehr abgebucht, als da ist; die zweite wartet, bis wieder Gold da ist.
#[test]
fn zwei_ebenen_im_selben_takt_teilen_einen_beutel() {
    let (data, mut isl) = broken([2, 2], [3, 0], &[0, 1]);
    tick(&mut isl, &data, &[]);
    assert_eq!(
        (repairs(&isl), gold(&isl)),
        ([1, 0, 0], [1, 0]),
        "die obere Ebene zuerst"
    );
    assert_eq!(material(&isl), 99);
    king_mut(&mut isl, 1).gold = 2;
    tick(&mut isl, &data, &[]);
    assert_eq!((repairs(&isl), gold(&isl)), ([1, 1, 0], [1, 0]));
    let (data, mut isl) = broken([1, 2], [3, 2], &[0, 1]);
    tick(&mut isl, &data, &[]);
    assert_eq!((repairs(&isl), gold(&isl)), ([1, 1, 0], [1, 0]), "jeder zahlt einmal");
}

/// Zwei Aufträge einer Ebene im selben Takt: Nach dem ersten ist der andere der Reichste.
#[test]
fn zwei_auftraege_im_selben_takt_teilen_sich_die_koenige() {
    let (data, mut isl) = broken([1, 2], [10, 9], &[0]);
    damage(&mut isl.stages[0], "wall");
    tick(&mut isl, &data, &[]);
    assert_eq!((repairs(&isl), gold(&isl)), ([2, 0, 0], [8, 7]));
}

/// Zahlt ein König von unten und fällt im selben Takt die Burg, wird der Rest halbiert, nie der alte Betrag.
#[test]
fn reparatur_und_burgfall_im_selben_takt() {
    let (data, mut isl) = broken([1, 2], [3, 9], &[0]);
    isl.options.defeat = "resources".into();
    isl.stages[0].castle.hp = 0.0;
    tick(&mut isl, &data, &[]);
    assert_eq!(gold(&isl), [1, 3], "erst zwei Gold, dann die Hälfte");
}

#[test]
fn ohne_zwei_gold_wartet_die_reparatur() {
    let (data, mut isl) = broken([1, 2], [1, 1], &[0]);
    run(&mut isl, &data, 1.0);
    assert_eq!((repairs(&isl), gold(&isl), material(&isl)), ([0, 0, 0], [1, 1], 100));
}
