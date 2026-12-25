//! Ein Gerät, zwei Monarchen in verschiedenen Ebenen (Frage von Ralf, 2026-12-25): dazukommen, gehen, wiederkommen,
//! speichern und laden, während sie getrennt sind. Der Raum läuft wie im Spiel mit nativen Regeln.

use std::collections::BTreeMap;

use k3c_sim::crown::CROWN_GROUND;
use k3c_sim::state::shared::Crown;
use k3c_sim::state::{Player, PlayerCommand};

use crate::room::save_testutil::{leave, logged, saved};
use crate::room::testutil::{Inbox, TestManager, create_room, manager, move_to_exit, peer, rm, ticks};
use crate::room::types::Options;

const PC: &str = "pc";

fn stages(m: &mut TestManager, code: &str) -> (Option<usize>, Option<usize>) {
    let r = rm(m, code);
    (r.isl.stage_of(0), r.isl.stage_of(1))
}

fn king<'a>(m: &'a mut TestManager, code: &str, index: i64) -> &'a mut Player {
    let all = rm(m, code).isl.stages.iter_mut().flat_map(|w| w.players.iter_mut());
    all.into_iter().find(|p| p.index == index).expect("Monarch")
}

/// Drückt für Monarch `i` die Treppe nach unten und lässt wieder los.
fn go_down(m: &mut TestManager, code: &str, i: i64) {
    ticks(m, code, 1);
    move_to_exit(rm(m, code), i);
    ticks(m, code, 1);
    rm(m, code).monarchs[i as usize].input.pay = false;
    ticks(m, code, 1);
}

/// Monarch 0 im Wald, Monarch 1 eine Ebene tiefer, beide an einem Gerät; der Tag steht still.
fn split(name: &str) -> (TestManager, String, Inbox) {
    let (mut m, _) = manager();
    let (code, inbox) = create_room(&mut m, PC, 1, name, 0, &[0, 1]);
    for w in &mut rm(&mut m, &code).isl.stages {
        w.cycle_speed = 0.0;
        w.enemies.clear();
    }
    go_down(&mut m, &code, 1);
    assert_eq!(stages(&mut m, &code), (Some(0), Some(1)));
    (m, code, inbox)
}

/// Spieler 2 legt das Pad weg, während er unten ist: Sein Monarch bleibt dort stehen, verliert nichts und ist nicht
/// angreifbar. Kommt er wieder, steht er noch am selben Ort.
#[test]
fn spieler_zwei_geht_unten_und_kommt_wieder() {
    let (mut m, code, _inbox) = split("pause-unten");
    king(&mut m, &code, 1).gold = 13;
    let x = king(&mut m, &code, 1).x;
    let gone = m.with_room(&code, |r, env| r.remove_slot(env, PC, 1, 1)).expect("Raum");
    assert!(gone.is_ok());
    ticks(&mut m, &code, 90);
    assert!(king(&mut m, &code, 1).free, "ohne Spieler");
    assert_eq!(stages(&mut m, &code), (Some(0), Some(1)));
    // Der andere geht weiter durch die Ebenen, auch an dem Wartenden vorbei.
    go_down(&mut m, &code, 0);
    go_down(&mut m, &code, 0);
    assert_eq!(stages(&mut m, &code), (Some(2), Some(1)));
    assert_eq!(rm(&mut m, &code).add_slot(PC, 1, 1), Ok(()));
    ticks(&mut m, &code, 1);
    let p = king(&mut m, &code, 1);
    assert!(!p.free && p.gold == 13 && p.x == x, "{} {} {}", p.free, p.gold, p.x);
    go_down(&mut m, &code, 1);
    assert_eq!(stages(&mut m, &code), (Some(2), Some(2)));
}

/// Geht Spieler 2 ohne Krone, sitzt sie wieder auf: Niemand kann sie rauben, solange er weg ist.
#[test]
fn spieler_zwei_geht_ohne_krone() {
    let (mut m, code, _inbox) = split("krone-weg");
    let w = &mut rm(&mut m, &code).isl.stages[1];
    k3c_sim::crown::drop_crown(w, 0, "goblin");
    ticks(&mut m, &code, 60);
    assert!(king(&mut m, &code, 1).crown.is_some());
    let gone = m.with_room(&code, |r, env| r.remove_slot(env, PC, 1, 1)).expect("Raum");
    assert!(gone.is_ok());
    ticks(&mut m, &code, 2);
    assert!(king(&mut m, &code, 1).crown.is_none());
}

/// Spieler 2 kommt erst dazu, als Monarch 0 schon in der dritten Ebene ist: Er beginnt dort, nicht allein im Wald.
#[test]
fn spieler_zwei_kommt_spaet_dazu() {
    let (mut m, _) = manager();
    let (code, mut inbox) = create_room(&mut m, PC, 1, "spaet", 0, &[0]);
    go_down(&mut m, &code, 0);
    go_down(&mut m, &code, 0);
    assert_eq!(rm(&mut m, &code).add_slot(PC, 1, 1), Ok(()));
    ticks(&mut m, &code, 1);
    assert_eq!(stages(&mut m, &code), (Some(2), Some(2)));
    let (w, players) = {
        let w = &rm(&mut m, &code).isl.stages[2];
        (w.width_units, w.players.clone())
    };
    assert!(players.iter().all(|p| (0.0..=w).contains(&p.x) && p.crown.is_none()));
    assert_eq!(inbox.seats_now().matches('{').count(), 2);
}

/// Während sie getrennt sind, bekommt das Gerät in jedem Takt beide Ebenen, nach dem Zusammenkommen nur noch eine.
#[test]
fn das_geraet_bekommt_beide_ebenen() {
    let (mut m, code, mut inbox) = split("bilder");
    let from = inbox.msgs().len();
    ticks(&mut m, &code, 30);
    let got = inbox.msgs()[from..].to_vec();
    let of = |list: &[String], s: &str| list.iter().filter(|m| *m == s).count();
    assert_eq!((of(&got, "state 0"), of(&got, "state 1")), (30, 30));
    assert_eq!(
        of(&got, "level 0") + of(&got, "level 1"),
        0,
        "kein neues Level ohne Wechsel"
    );
    go_down(&mut m, &code, 0);
    let from = inbox.msgs().len();
    ticks(&mut m, &code, 30);
    let got = inbox.msgs()[from..].to_vec();
    assert_eq!((of(&got, "state 0"), of(&got, "state 1")), (0, 30));
}

/// Fällt die Burg im Wald, liest es das Gerät für jede Ebene, in der einer seiner Könige steht (B-1435), auch wenn im Wald
/// keiner mehr ist.
#[test]
fn burgfall_kommt_in_jeder_ebene_am_geraet_an() {
    let (mut m, code, mut inbox) = split("burgfall");
    let mut fall = |m: &mut TestManager| {
        let from = inbox.events().len();
        rm(m, &code).isl.stages[0].castle.hp = 0.0;
        ticks(m, &code, 1);
        let new = inbox.events().split_off(from).into_iter();
        let told = new.flat_map(|(_, stage, all)| all.into_iter().map(move |e| (stage, e)));
        let fallen = told.filter(|(_, e)| e["type"] == "castleFallen");
        fallen
            .map(|(stage, e)| (stage, e["depth"].as_i64()))
            .collect::<Vec<_>>()
    };
    assert_eq!(fall(&mut m), [(0, Some(0)), (1, Some(0))]);
    go_down(&mut m, &code, 0);
    assert_eq!(fall(&mut m), [(1, Some(0))], "beide in der Höhle");
}

/// Eingaben gehen an den richtigen Monarchen, egal in welcher Ebene er steht und in welcher Reihenfolge sie liegen.
#[test]
fn eingaben_treffen_den_richtigen_monarchen() {
    let (mut m, code, _inbox) = split("eingabe");
    let start = [king(&mut m, &code, 0).x, king(&mut m, &code, 1).x];
    let walk = |x: f64| PlayerCommand {
        move_x: x,
        ..PlayerCommand::default()
    };
    let both = BTreeMap::from([(0, walk(1.0)), (1, walk(-1.0))]);
    assert_eq!(rm(&mut m, &code).input(PC, 1, &both), Ok(()));
    ticks(&mut m, &code, 30);
    let now = [king(&mut m, &code, 0).x, king(&mut m, &code, 1).x];
    assert!(now[0] > start[0] && now[1] < start[1], "{start:?} -> {now:?}");
}

/// Beide verlassen das Spiel getrennt; beim Laden steht jeder wieder in seiner Ebene, auch wenn erst nur einer spielt.
#[test]
fn getrennt_beenden_und_weiterspielen() {
    let (mut m, code, _inbox) = split("weiter");
    king(&mut m, &code, 0).gold = 6;
    king(&mut m, &code, 1).gold = 17;
    leave(&mut m, &code, PC, 1);
    assert_eq!(saved(&m, "weiter").players.len(), 2);
    m.rooms.clear();
    let (p, _again) = peer(2);
    let code = m
        .create(PC, p, "weiter", false, 0, &[0], Options::default())
        .expect("laden");
    ticks(&mut m, &code, 2);
    assert_eq!(stages(&mut m, &code), (Some(0), Some(1)));
    assert!(king(&mut m, &code, 1).free, "der zweite wartet unten");
    assert_eq!(rm(&mut m, &code).add_slot(PC, 2, 1), Ok(()));
    ticks(&mut m, &code, 1);
    assert_eq!(stages(&mut m, &code), (Some(0), Some(1)));
    let gold = (king(&mut m, &code, 0).gold, king(&mut m, &code, 1).gold);
    assert_eq!(gold, (6, 17));
    assert!(!logged(&m, "💥"), "kein Fehler im Log");
}

/// B-1008: Spieler 2 hat beim Beenden seine Krone verloren. Sie liegt nach dem Laden noch da, auch solange er fehlt, und er
/// hebt sie nach dem Beitritt auf.
#[test]
fn verlorene_krone_wartet_auf_den_zweiten() {
    let (mut m, code, _inbox) = split("krone");
    let x = king(&mut m, &code, 1).x + 20.0;
    king(&mut m, &code, 1).crown = Some(Crown {
        owner: 1,
        state: CROWN_GROUND.into(),
        x,
        ..Crown::default()
    });
    leave(&mut m, &code, PC, 1);
    assert_eq!(saved(&m, "krone").players[1].crown_x, Some(x));
    m.rooms.clear();
    let (p, _again) = peer(2);
    let code = m
        .create(PC, p, "krone", false, 0, &[0], Options::default())
        .expect("laden");
    ticks(&mut m, &code, 5);
    assert!(king(&mut m, &code, 1).free, "der zweite fehlt noch");
    let lies = |m: &mut TestManager, code: &str| king(m, code, 1).crown.as_ref().map(|c| c.x);
    assert_eq!(lies(&mut m, &code), Some(x));
    assert_eq!(rm(&mut m, &code).add_slot(PC, 2, 1), Ok(()));
    ticks(&mut m, &code, 5);
    assert_eq!(lies(&mut m, &code), Some(x), "beim Beitritt nicht geschenkt");
    king(&mut m, &code, 1).x = x;
    ticks(&mut m, &code, 1);
    assert_eq!(lies(&mut m, &code), None, "aufgehoben");
}
