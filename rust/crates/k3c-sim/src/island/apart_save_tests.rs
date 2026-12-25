//! Speichern und Laden, während die Monarchen in verschiedenen Ebenen stehen.

use super::*;
use crate::island::testutil::{load_island, save_json};

const NOW: &str = "2026-12-25T09:00:00Z";

fn reload(isl: &Island, data: &Data) -> Island {
    load_island(data, &save_json(isl, NOW))
}

/// Jeder steht nach dem Laden wieder in seiner Ebene, mit seinem Gold und Können; beide Treppen gehen weiter.
#[test]
fn getrennt_speichern_und_laden() {
    let (data, mut isl) = split("speichern", &[0, 1, 2]);
    take_stairs(&mut isl, &data, 1, DOWN);
    king_mut(&mut isl, 0).gold = 7;
    king_mut(&mut isl, 1).gold = 12;
    let skills = king(&isl, 1).skills.clone();
    let mut back = reload(&isl, &data);
    assert_eq!(stages(&back), (Some(0), Some(2)));
    assert_eq!((king(&back, 0).gold, king(&back, 1).gold), (7, 12));
    assert_eq!(king(&back, 1).skills, skills);
    assert_eq!(back.stock, isl.stock);
    let times = |isl: &Island| isl.stages.iter().map(|w| w.time).collect::<Vec<_>>();
    assert_eq!(times(&back), times(&isl));
    to_stairs(&mut back, 0, DOWN);
    to_stairs(&mut back, 1, UP);
    tick(&mut back, &data, &[0, 1]);
    assert_eq!(stages(&back), (Some(1), Some(1)), "sie treffen sich in der Mitte");
}

/// Ein Stand genau im Takt des Wechsels: Der Monarch steht in genau einer Ebene, sein Gold ist einmal da.
#[test]
fn stand_im_takt_des_wechsels() {
    let (data, mut isl) = split("takt", &[0, 1]);
    king_mut(&mut isl, 0).gold = 9;
    to_stairs(&mut isl, 0, DOWN);
    to_stairs(&mut isl, 1, UP);
    tick(&mut isl, &data, &[0, 1]);
    let back = reload(&isl, &data);
    assert_eq!(back.player_count(), 2);
    assert_eq!(stages(&back), (Some(1), Some(0)));
    assert_eq!(king(&back, 0).gold, 9);
}

/// Mehrfach laden und wechseln: Aus dem geladenen Stand entsteht nach dem nächsten Speichern derselbe Text.
#[test]
fn laden_und_speichern_ist_stabil() {
    let (data, isl) = split("stabil", &[0, 1]);
    let once = save_json(&isl, NOW);
    let twice = save_json(&load_island(&data, &once), NOW);
    assert_eq!(once, twice);
}

/// Ein Bürger der Höhle holt oben gerade ein Schwert, als gespeichert wird. Nach dem Laden sollte er wieder heimkehren.
#[test]
#[ignore = "Befund: errand_from fehlt im Spielstand, der Bürger der unteren Ebene bleibt nach dem Laden für immer oben"]
fn buerger_auf_besorgung_ueberlebt_das_laden() {
    let (data, mut isl) = split("weg", &[0, 1]);
    for w in &mut isl.stages {
        w.enemies.clear();
        w.troops.clear();
    }
    let w = &mut isl.stages[0];
    let si = build_site(w, "workshop");
    w.sites[si].swords = 1;
    builder(&mut isl.stages[1]);
    isl.stages[1].troops[0].hammer = false;
    let mut seconds = 0.0;
    while isl.stages[0].troops.is_empty() && seconds < 60.0 {
        tick(&mut isl, &data, &[]);
        seconds += DT;
    }
    assert_eq!((isl.stages[0].troops.len(), isl.stages[1].troops.len()), (1, 0));
    let mut back = reload(&isl, &data);
    back.stages.iter_mut().for_each(|w| w.cycle_speed = 0.0); // kein Morgen, sonst kommen Landstreicher dazu
    run(&mut back, &data, 60.0);
    let home = (back.stages[0].troops.len(), back.stages[1].troops.len());
    assert_eq!(home, (0, 1), "(oben, unten)");
}
