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

/// Ein Bürger der Höhle holt oben gerade ein Schwert, als gespeichert wird. Nach dem Laden kehrt er heim (B-1435).
#[test]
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

/// Aus Höhle und Mine ist je ein Bürger oben, als gespeichert wird: Nach dem Laden kehrt jeder in seine Ebene zurück, der
/// aus der Mine nicht in die Höhle. Ein alter Stand ohne die Herkunft lädt weiter.
#[test]
fn buerger_zweier_ebenen_kehren_nach_dem_laden_heim() {
    let (data, mut isl) = split("zwei-weg", &[0, 1, 2]);
    take_stairs(&mut isl, &data, 1, DOWN);
    for w in &mut isl.stages {
        w.enemies.clear();
        w.troops.clear();
        w.drops.clear();
    }
    crate::island::testutil::raise_to(&mut isl.stages[0], 3); // so steht die Schmiede (B-1448)
    let si = build_site(&mut isl.stages[0], "smithy");
    isl.stages[0].sites[si].swords = 2;
    for i in [1, 2] {
        builder(&mut isl.stages[i]);
        isl.stages[i].troops[0].hammer = false;
    }
    let mut seconds = 0.0;
    while isl.stages[0].troops.len() < 2 && seconds < 60.0 {
        tick(&mut isl, &data, &[]);
        seconds += DT;
    }
    let away = |isl: &Island| [0, 1, 2].map(|i| isl.stages[i].troops.len());
    assert_eq!(away(&isl), [2, 0, 0], "beide sind oben");
    let raw = save_json(&isl, NOW);
    let mut back = load_island(&data, &raw);
    assert_eq!(stages(&back), (Some(0), Some(2)));
    back.stages.iter_mut().for_each(|w| w.cycle_speed = 0.0);
    run(&mut back, &data, 60.0);
    assert_eq!(away(&back), [0, 1, 1]);
    let old = raw.replace(",\"errandFrom\":2", "").replace(",\"errandFrom\":3", "");
    assert!(!old.contains("errandFrom"));
    assert_eq!(load_island(&data, &old).stages[0].troops.len(), 2);
}
