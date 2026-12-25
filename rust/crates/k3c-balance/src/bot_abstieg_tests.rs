//! Tests zu `bot_abstieg.rs` (Port von `engine/balance/bot_abstieg_test.go`).

use crate::bot_abstieg::{descent_decide, may_descend, mini_boss_id, mini_defeated, pump_node};
use crate::bot_wirtschaft::FIGHTER_WANT;
use crate::bots::Bot;
use crate::run::{Matrix, run};
use crate::testutil::scenario_island;
use k3c_data::hub::Stock;
use k3c_sim::island::{Island, add_island_player};
use k3c_sim::state::Troop;

/// BS11.2/AC-03 (B-642/AC-03): Der Bot steigt erst ab, wenn der Miniboss seiner Stufe besiegt ist, und nur mit ungeradem
/// Index, wenn mehrere Monarchen spielen. Den ganzen Abstieg bis zur tiefsten Stufe sichert der Stufen-Test
/// `task balance:fullgame STUFE=2` (Build-Tag fullgame, nicht in check:diff).
#[test]
fn bots_steigen_erst_nach_dem_miniboss() {
    let mut isl = scenario_island("k3c-dev", 2);
    assert_eq!(mini_boss_id(0), Some("goblinLeader"), "Miniboss des Waldes");
    assert!(
        !mini_defeated(&isl, 0),
        "Miniboss noch nicht besiegt, Abstieg trotzdem frei"
    );
    isl.defeated_bosses.push("goblinLeader".into());
    assert!(mini_defeated(&isl, 0), "Miniboss besiegt, Abstieg gesperrt");
    let w = &isl.stages[0];
    let (p0, p1) = (&w.players[0], &w.players[1]);
    assert!(
        !may_descend(&isl, w, p0) && may_descend(&isl, w, p1),
        "bei zwei Monarchen steigt zuerst nur der mit ungeradem Index ab: {} {}",
        p0.index,
        p1.index
    );
    assert!(
        mini_boss_id(99).is_none() && mini_defeated(&isl, 99),
        "Stufe ohne Miniboss muss frei sein"
    );
}

/// Go: `TestOhneWorldKeinAbstieg` läuft über `mustRun` (`run.rs`) und liest `ReachedDepth` und `Stages` der Kennzahlen:
/// ohne `World` im Szenario erreicht `coop2` Tiefe 0.
#[test]
fn ohne_world_kein_abstieg() {
    let m = Matrix {
        seeds: vec!["k3c-dev".into()],
        players: vec![2],
        bots: vec!["coop2".into()],
        depths: vec![0],
        days: 1,
        ..Matrix::default()
    };
    let r = run(&m).expect("Lauf");
    let m = r.results[0].metrics.as_ref().expect("Kennzahlen");
    assert!(
        m.reached_depth == 0 && m.stages.is_empty(),
        "ohne Welt: Tiefe {}, Stufen {:?}",
        m.reached_depth,
        m.stages
    );
}

/// Die Höhle am sicheren Tag: ein Monarch, Mauern der Linie 1 gebaut, 8 Kämpfer, Vorrat leer, Treppe unbezahlt.
fn sichere_hoehle() -> Island {
    let mut isl = scenario_island("k3c-dev", 0);
    add_island_player(&mut isl, 1);
    let w = &mut isl.stages[1];
    w.cycle.phase = "day".into();
    w.cycle.day = 3;
    for s in w.sites.iter_mut().filter(|s| s.kind == "wall") {
        s.state = "built".into();
    }
    w.troops = (0..FIGHTER_WANT)
        .map(|i| Troop {
            id: 9000 + i,
            kind: "archer".into(),
            x: w.hub_x,
            hp: 10.0,
            ..Troop::default()
        })
        .collect();
    isl.stock = Stock::default();
    isl.stages[1].stock = Stock::default();
    isl.stages[1].players[0].gold = 20;
    isl
}

/// Der Befehl führt zu einem unmarkierten Knoten und drückt dort die Taste (markieren).
fn zum_knoten(isl: &Island) -> bool {
    let w = &isl.stages[1];
    let mut p = w.players[0].clone();
    let n = pump_node(isl, w, &p).expect("Knoten in der Höhle");
    p.x = n.x;
    let cmd = descent_decide(&Bot::Passive, 4, isl, w, &p);
    cmd.pay && cmd.move_x == 0.0
}

/// B-1385: Gepumpt wird unabhängig von der Treppe (unbezahlt, Vorrat leer), solange der Miniboss lebt; danach wird das
/// Material der Treppe markiert.
#[test]
fn pumpen_und_treppenmaterial_ohne_bezahlbare_treppe() {
    let mut isl = sichere_hoehle();
    assert!(!mini_defeated(&isl, 1), "Miniboss der Höhle lebt");
    assert!(zum_knoten(&isl), "Miniboss lebt: pumpen");
    isl.defeated_bosses.extend(mini_boss_id(1).map(str::to_string));
    assert!(zum_knoten(&isl), "Miniboss besiegt: Material der Treppe markieren");
}

/// B-1419: Der Bot greift nur den tiefsten Endboss an. Ein freiwilliger Bau hebt sein Heer-Ziel nicht an, und er hält
/// davon Abstand, auch mit großem Heer.
#[test]
fn bot_meidet_freiwillige_baue() {
    use crate::bot_clear::near_lair;
    use crate::bot_wirtschaft::fighter_target;
    let isl = scenario_island("k3c-dev", 2);
    let w = &isl.stages[0];
    let x = w.level.entities.iter().find(|e| e.kind == "lair").map(|e| e.x);
    assert!(w.side_lair && x.is_some(), "Tiefe 0 trägt einen freiwilligen Bau");
    assert_eq!(fighter_target(w), FIGHTER_WANT);
    assert!(near_lair(w, x.unwrap_or_default()));
}
