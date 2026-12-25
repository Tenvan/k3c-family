//! Kronen, wenn die Monarchen in verschiedenen Ebenen stehen: verloren, geholfen, getragen, geraubt.

use super::*;
use crate::crown::drop_crown;
use crate::enemies::testutil::spawn;
use crate::island::switch_testutil::fell;

fn state(isl: &Island, index: i64) -> String {
    king(isl, index)
        .crown
        .as_ref()
        .map(|c| c.state.clone())
        .unwrap_or_default()
}

/// Lässt die Krone des Monarchen 1 (allein in Stufe 1) fallen und wartet, bis sie liegt. Liefert ihren Ort.
fn lose_below(isl: &mut Island, data: &Data) -> f64 {
    isl.stages[1].enemies.clear();
    drop_crown(&mut isl.stages[1], 0, "goblin");
    run(isl, data, 1.5);
    assert_eq!(state(isl, 1), "ground");
    king(isl, 1).crown.as_ref().expect("Krone").x
}

#[test]
fn allein_unten_ohne_krone_holt_man_sie_selbst() {
    let (data, mut isl) = split("allein", &[0, 1]);
    let x = lose_below(&mut isl, &data);
    // Ohne Krone keine Treppe, die Partie läuft in beiden Ebenen weiter.
    let before = isl.stages[0].time;
    to_stairs(&mut isl, 1, UP);
    tick(&mut isl, &data, &[1]);
    assert_eq!((stages(&isl), isl.over), ((Some(0), Some(1)), false));
    assert!(isl.stages[0].time > before);
    // Laufen geht: bis zur Krone, dann sitzt sie wieder und die Treppe nimmt ihn.
    let start = king(&isl, 1).x;
    let cmds = [
        PlayerCommand::default(),
        PlayerCommand {
            move_x: (x - start).signum(),
            ..PlayerCommand::default()
        },
    ];
    let mut seconds = 0.0;
    while king(&isl, 1).crown.is_some() && seconds < 60.0 {
        step_island(&mut isl, &cmds, &data.difficulty, DT);
        seconds += DT;
    }
    assert!(king(&isl, 1).crown.is_none(), "nach {seconds:.0} s noch ohne Krone");
    take_stairs(&mut isl, &data, 1, UP);
    assert_eq!(stages(&isl), (Some(0), Some(0)));
}

#[test]
fn der_andere_kommt_herunter_und_traegt_die_krone_zurueck() {
    let (data, mut isl) = split("helfer", &[0, 1]);
    let x = lose_below(&mut isl, &data);
    let far = isl.stages[1].hub_x + 60.0;
    put(&mut isl, 1, far);
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(stages(&isl), (Some(1), Some(1)));
    put(&mut isl, 0, x);
    tick(&mut isl, &data, &[]);
    assert_eq!(state(&isl, 1), "player", "der Helfer trägt sie");
    put(&mut isl, 0, far);
    run(&mut isl, &data, 0.1);
    assert!(king(&isl, 1).crown.is_none());
    take_stairs(&mut isl, &data, 1, UP);
}

/// Wer eine fremde Krone trägt und die Treppe nimmt, lässt sie an der Treppe liegen; sie geht nicht verloren.
#[test]
fn fremde_krone_bleibt_an_der_treppe_liegen() {
    let (data, mut isl) = split("traeger", &[0, 1]);
    let x = lose_below(&mut isl, &data);
    let far = isl.stages[1].hub_x - 60.0;
    put(&mut isl, 1, far);
    take_stairs(&mut isl, &data, 0, DOWN);
    put(&mut isl, 0, x);
    tick(&mut isl, &data, &[]);
    assert_eq!(state(&isl, 1), "player");
    let stairs = site_x(&isl.stages[1], UP);
    take_stairs(&mut isl, &data, 0, UP);
    assert_eq!(stages(&isl), (Some(0), Some(1)));
    assert_eq!(state(&isl, 1), "ground");
    assert_eq!(king(&isl, 1).crown.as_ref().map(|c| c.x), Some(stairs));
    put(&mut isl, 1, stairs);
    tick(&mut isl, &data, &[]);
    assert!(king(&isl, 1).crown.is_none(), "der Besitzer hebt sie dort auf");
}

/// Ein Dieb trägt die Krone in der Höhle ins Portal: Die Insel endet auch für den Monarchen im Wald.
#[test]
fn kronenraub_unten_beendet_die_partie_fuer_beide() {
    let (data, mut isl) = split("raub", &[0, 1]);
    let x = lose_below(&mut isl, &data);
    let away = isl.stages[1].hub_x;
    put(&mut isl, 1, away);
    let portal = isl.stages[1].portals.first().copied().expect("Portal in der Höhle");
    spawn(&mut isl.stages[1], "skeleton", x);
    tick(&mut isl, &data, &[]);
    assert_eq!(state(&isl, 1), "enemy");
    // Kurz vor dem Portal nimmt der Helfer die Treppe: Der Dieb läuft weiter, die Partie auch.
    for e in isl.stages[1].enemies.iter_mut().filter(|e| e.crown.is_some()) {
        (e.x, e.home_x) = (portal + 3.0, portal);
    }
    tick(&mut isl, &data, &[]);
    assert!(!isl.over);
    let gone = run(&mut isl, &data, 5.0);
    assert!(isl.over);
    assert_eq!(count(&gone[1], "gameOver"), 1);
    assert_eq!(count(&gone[0], "gameOver"), 0, "das Ereignis steht nur in der Höhle");
    for told in &gone[..2] {
        assert_eq!(count(told, "crownStolen"), 1, "beide lesen vom Kronenraub");
    }
    let time = isl.stages[0].time;
    tick(&mut isl, &data, &[]);
    assert_eq!(isl.stages[0].time, time, "die ganze Insel steht");
}

/// Der Dieb verliert die Krone, wenn man ihn stellt, auch durch den Helfer von oben.
#[test]
fn der_helfer_stellt_den_dieb() {
    let (data, mut isl) = split("dieb", &[0, 1]);
    let x = lose_below(&mut isl, &data);
    let away = isl.stages[1].hub_x;
    put(&mut isl, 1, away);
    spawn(&mut isl.stages[1], "skeleton", x);
    tick(&mut isl, &data, &[]);
    assert_eq!(state(&isl, 1), "enemy");
    take_stairs(&mut isl, &data, 0, DOWN);
    assert_eq!(state(&isl, 1), "enemy", "der Wechsel ändert am Raub nichts");
    let thief = isl.stages[1].enemies.iter_mut().find(|e| e.crown.is_some());
    thief.expect("Dieb").hp = 0.0;
    tick(&mut isl, &data, &[]);
    assert_eq!(state(&isl, 1), "ground");
    assert!(!isl.over);
}

/// Beide ohne Krone in verschiedenen Ebenen: niemand ist gefangen, keine Partie endet von allein.
#[test]
fn beide_ohne_krone_in_zwei_ebenen() {
    let (data, mut isl) = split("beide-ohne", &[0, 1]);
    isl.stages.iter_mut().for_each(|w| w.enemies.clear());
    fell(&mut isl.stages[0], 0);
    fell(&mut isl.stages[1], 0);
    for i in [0, 1] {
        let hub = isl.stages[i as usize].hub_x;
        king_mut(&mut isl, i).crown.as_mut().expect("Krone").x = hub + 10.0;
        put(&mut isl, i, hub);
    }
    run(&mut isl, &data, 3.0);
    assert_eq!((state(&isl, 0), state(&isl, 1)), ("ground".into(), "ground".into()));
    for i in [0, 1] {
        let hub = isl.stages[i as usize].hub_x;
        put(&mut isl, i, hub + 10.0);
    }
    tick(&mut isl, &data, &[]);
    assert!(king(&isl, 0).crown.is_none() && king(&isl, 1).crown.is_none());
    assert!(!isl.over);
}
