//! B-1418: Wie oft die besonderen Bauten auf 50 Inseln Platz finden, wenn je Seite die beiden inneren Mauern stehen und die
//! Burg voll ausgebaut ist. Die Breiten kommen aus data/sizes.json, gemessen an den Bildern.

use std::collections::BTreeMap;

use super::special::*;
use crate::island::house_move::settle;
use crate::island::house_testutil::{build, game_island, game_world, plots};
use crate::island::houses::missing_houses;

const ISLANDS: usize = 50;

/// Auf wie vielen Inseln der Welt jeder besondere Bau fehlt.
fn missing(id: &str) -> BTreeMap<String, usize> {
    let (data, world) = game_world(id);
    let mut out = BTreeMap::new();
    for n in 0..ISLANDS {
        let mut isl = game_island(&data, &world, &format!("platz-{n}"));
        let w = &mut isl.stages[0];
        w.hub_level = 5;
        for side in [-1.0, 1.0] {
            for wall in plots(w, "wall", side).into_iter().take(2) {
                build(w, wall);
            }
        }
        settle(w);
        for kind in missing_houses(w).into_iter().filter(|k| is_special(k)) {
            *out.entry(kind).or_default() += 1;
        }
    }
    out
}

#[test]
fn bei_zwei_mauern_je_seite_fehlt_selten_ein_bau() {
    // Höchstens so oft wie gemessen (B-1584: der Hafen steht immer auf Platz −1 und nimmt dort Platz); wer ein Bild verbreitert, sieht es hier
    let most = [("nileGauge", 4), ("sunTemple", 7), ("teaHouse", 4), ("roundTable", 8)];
    let mut wrong = Vec::new();
    for id in ["nil", "sengoku", "britannien"] {
        let got = missing(id);
        eprintln!("{id}: es fehlen auf {ISLANDS} Inseln {got:?}");
        for (kind, n) in got {
            let limit = most.iter().find(|(k, _)| *k == kind).map_or(0, |(_, n)| *n);
            if n > limit {
                wrong.push(format!("{kind} fehlt auf {n} von {ISLANDS} Inseln, erlaubt {limit}"));
            }
        }
    }
    assert!(wrong.is_empty(), "{wrong:#?}");
}
