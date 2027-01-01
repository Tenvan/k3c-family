//! B-1418: Vorrang des Schwerts im Stein vor einem nahen Bauplatz; wie oft die besonderen Bauten auf 50 Inseln Platz finden, wenn je Seite die beiden inneren Mauern stehen und die
//! Burg voll ausgebaut ist. Die Breiten kommen aus data/sizes.json, gemessen an den Bildern.

use std::collections::BTreeMap;

use super::special::*;
use super::special_tests::blood_moon;
use crate::island::house_move::settle;
use crate::island::house_testutil::{build, game_island, game_world, plots};
use crate::island::houses::missing_houses;
use crate::state::World;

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

/// Ein freier Turmplatz liegt näher am König als der Stein: Im Blutmond zieht er trotzdem das Schwert, erst der nächste
/// Druck gilt dem Turm.
#[test]
fn das_schwert_geht_dem_nahen_bauplatz_vor() {
    let mut w = blood_moon(1.0);
    let stone = w.sites.iter().find(|s| s.kind == SWORD_STONE).expect("Stein").x;
    let si = super::testutil::built_site(&mut w, "tower", stone + 0.2);
    w.sites[si].state = "unpaid".into();
    for s in w.sites.iter_mut().filter(|s| s.kind == SWORD_STONE) {
        s.x = stone + 0.8;
    }
    let (spot, purse) = (w.sites[si].x, w.players[0].gold);
    let push = |w: &mut World| {
        for pay in [true, false] {
            (w.players[0].x, w.players[0].vx) = (spot, 0.0);
            let mut cmds = vec![crate::state::PlayerCommand::default(); w.players.len()];
            cmds[0].pay = pay;
            crate::world::step(w, &cmds, None, crate::enemies::testutil::DT);
        }
    };
    push(&mut w);
    assert!(w.players[0].king_sword, "das Schwert zuerst");
    assert_eq!((w.players[0].gold, w.sites[si].paid_gold), (purse, 0));
    push(&mut w);
    assert_eq!(w.players[0].gold, purse - 1, "danach der Turm");
}
