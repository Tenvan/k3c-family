//! Einzelwechsel (Go: `island_travel_test.go`, SP12.2): ein Spieler wechselt allein, die anderen bleiben stehen. Die sieben
//! Go-Tests bauen eine Insel (`create_world_with`, `step`, `travel_points`, RU14) und tragen `ignore`. Die Tests ab `own_`
//! prüfen, was schon läuft: `insert_player` und `remove_player` mit zwei Spielern, `players`, `stage_of`, `stage_by_depth`
//! und `point_near`.
use std::collections::BTreeMap;

use super::switch_testutil::{built, fell};
use super::testutil::*;
use super::travel::{insert_player, point_near, remove_player};
use super::{Island, add_island_player, step_island};
use crate::state::links::TravelPoint;
use crate::state::{Player, PlayerCommand, World};

/// Go: `builtSite`, baut den ersten Platz der Art `kind` und liefert seine X-Position.
fn built_site(w: &mut World, kind: &str) -> f64 {
    let s = w.sites.iter_mut().find(|s| s.kind == kind).expect("Bauplatz");
    built(s);
    s.x
}

/// Der Weg nach unten (B-1385): die gebaute Treppe; liefert ihre X-Position.
fn down_x(w: &mut World) -> f64 {
    built_site(w, "stairsDown")
}

/// Go: `standFor` lässt die Insel `seconds` ticken und hält die Spieler (Stufe, Platz → x) dabei an ihrem
/// Platz.
fn stand_for(isl: &mut Island, data: &k3c_data::Data, seconds: f64, hold: &BTreeMap<(usize, usize), f64>) {
    let mut cmds = vec![PlayerCommand::default(); isl.next_player as usize];
    // Go hält die Spieler (Zeiger) fest, auch nach einem Stufenwechsel: Der Platz (Stufe, Position) gilt zu Beginn, danach
    // folgt der Halt dem Spieler über seinen Index.
    let holds: Vec<(i64, f64)> = hold
        .iter()
        .map(|(&(si, pi), &x)| (isl.stages[si].players[pi].index, x))
        .collect();
    // Die gehaltenen Spieler lassen erst los, drücken dann die Aktionstaste und halten sie (B-1385).
    let mut tm = 0.0;
    while tm < seconds {
        for &(index, x) in &holds {
            let Some(si) = isl.stage_of(index) else {
                continue;
            };
            if let Some(p) = isl.stages[si].players.iter_mut().find(|p| p.index == index) {
                p.x = x;
                p.vx = 0.0;
            }
        }
        for &(index, _) in &holds {
            cmds[index as usize].pay = tm > 0.0;
        }
        step_island(isl, &cmds, &data.difficulty, DT);
        tm += DT;
    }
}

#[test]
fn island_single_player_travels_down() {
    let data = test_data();
    let mut isl = must_island(&data, "reise-a", &[0, 1, 2]);
    let (a, b, c) = (
        add_island_player(&mut isl, 0),
        add_island_player(&mut isl, 0),
        add_island_player(&mut isl, 1),
    );
    isl.stages[0].players[a].gold = 55;
    isl.stages[0].players[b].gold = 33;
    let (bx, cx) = (isl.stages[0].players[b].x, isl.stages[1].players[c].x);
    let hold = BTreeMap::from([((0, a), down_x(&mut isl.stages[0]))]);
    stand_for(&mut isl, &data, 2.5, &hold);

    assert_eq!(isl.stage_of(0), Some(1), "Spieler 0 muss in der Höhle (Stufe 1) sein");
    assert!(
        isl.stage_of(1) == Some(0) && isl.stage_of(2) == Some(1),
        "andere Spieler dürfen nicht wechseln: {:?}, {:?}",
        isl.stage_of(1),
        isl.stage_of(2)
    );
    assert_eq!(isl.stages[0].players[0].x, bx, "andere Spieler bleiben stehen");
    assert_eq!(isl.stages[1].players[1].x, cx, "andere Spieler bleiben stehen");
    let moved = &isl.stages[1].players[0];
    assert!(
        moved.index == 0 && moved.gold == 55,
        "Index und Gold bleiben: {moved:?}"
    );
    assert!(
        isl.stages[1].players.len() == 2 && isl.stages[1].players[1].index == 2,
        "Reihenfolge in der Zielstufe nach Index"
    );
    let got: Vec<i64> = isl.players().iter().map(|p| p.index).collect();
    assert_eq!(got, [0, 1, 2], "players() nach Index sortiert erwartet");
}

#[test]
fn island_travel_via_stairs() {
    let data = test_data();
    let mut isl = must_island(&data, "reise-b", &[0, 1]);
    let p = add_island_player(&mut isl, 0);
    let down = built_site(&mut isl.stages[0], "stairsDown");
    stand_for(&mut isl, &data, 2.5, &BTreeMap::from([((0, p), down)]));
    assert_eq!(isl.stage_of(0), Some(1), "Treppe runter: Spieler muss in Stufe 1 sein");
    let up = built_site(&mut isl.stages[1], "stairsUp");
    stand_for(&mut isl, &data, 2.5, &BTreeMap::from([((1, 0), up)]));
    assert_eq!(
        isl.stage_of(0),
        Some(0),
        "Treppe hoch: Spieler muss zurück in Stufe 0 sein"
    );
}

#[test]
fn island_travel_needs_built_stairs() {
    let data = test_data();
    let mut isl = must_island(&data, "reise-c", &[0, 1]);
    let p = add_island_player(&mut isl, 0);
    let down = isl.stages[0]
        .sites
        .iter()
        .find(|s| s.kind == "stairsDown")
        .map(|s| s.x)
        .expect("Treppe");
    stand_for(&mut isl, &data, 3.0, &BTreeMap::from([((0, p), down)]));
    assert_eq!(isl.stage_of(0), Some(0), "ungebaute Treppe darf nicht reisen lassen");
}

/// B-1385 AC-06: Stehen allein wechselt nie, ein Druck wechselt genau einmal, gehalten führt er nicht zurück.
#[test]
fn island_travel_needs_a_new_press() {
    let data = test_data();
    let mut isl = must_island(&data, "druck", &[0, 1]);
    let p = add_island_player(&mut isl, 0);
    let down = down_x(&mut isl.stages[0]);
    let up = built_site(&mut isl.stages[1], "stairsUp");
    let step = |isl: &mut Island, pay: bool, x: f64, seconds: f64| {
        let mut changes = 0;
        for _ in 0..(seconds / DT) as usize {
            let si = isl.stage_of(0).expect("Spieler");
            isl.stages[si].players[0].x = x;
            isl.stages[si].players[0].gold = 9;
            let cmd = PlayerCommand {
                pay,
                ..PlayerCommand::default()
            };
            step_island(isl, &[cmd], &data.difficulty, DT);
            changes += i32::from(isl.stage_of(0) != Some(si));
            assert_eq!(
                isl.stages.iter().map(|w| w.coins.len()).sum::<usize>(),
                0,
                "keine Münze fällt"
            );
        }
        changes
    };
    assert_eq!(step(&mut isl, false, down, 30.0), 0, "langes Stehen wechselt nie");
    assert_eq!(isl.stage_of(0), Some(0));
    assert_eq!(step(&mut isl, true, down, 0.1), 1, "ein Druck wechselt sofort");
    assert_eq!(
        step(&mut isl, true, up, 10.0),
        0,
        "die gehaltene Taste führt nicht zurück"
    );
    assert_eq!((isl.stage_of(0), isl.stages[1].players[p].gold), (Some(1), 9));
    assert_eq!(step(&mut isl, false, up, 1.0), 0, "Loslassen allein");
    assert_eq!(step(&mut isl, true, up, 0.1), 1, "neuer Druck");
    assert_eq!(isl.stage_of(0), Some(0));
}

/// B-1385 AC-06: Zwei Spieler an derselben Treppe sind unabhängig.
#[test]
fn island_travel_press_is_per_player() {
    let data = test_data();
    let mut isl = must_island(&data, "zwei", &[0, 1]);
    let (a, b) = (add_island_player(&mut isl, 0), add_island_player(&mut isl, 0));
    let down = down_x(&mut isl.stages[0]);
    isl.stages[0].players[a].x = down;
    isl.stages[0].players[b].x = down;
    let cmds = [
        PlayerCommand::default(),
        PlayerCommand {
            pay: true,
            ..PlayerCommand::default()
        },
    ];
    step_island(&mut isl, &cmds, &data.difficulty, DT);
    assert_eq!((isl.stage_of(0), isl.stage_of(1)), (Some(0), Some(1)));
}

/// B-1385: Liegt ein bezahlbarer Platz näher als die Treppe, gehört ihm der Druck.
#[test]
fn island_nearer_pay_target_wins_over_stairs() {
    let data = test_data();
    let mut isl = must_island(&data, "vorrang", &[0, 1]);
    let p = add_island_player(&mut isl, 0);
    let down = down_x(&mut isl.stages[0]);
    let id = isl.stages[0].new_id();
    let x = down - 2.5;
    isl.stages[0].troops.push(crate::state::Troop {
        id,
        kind: crate::state::CITIZEN.into(),
        wild: true,
        x,
        hp: 10.0,
        max_hp: 10.0,
        anchor_x: x,
        target_x: x,
        ..crate::state::Troop::default()
    });
    assert!(
        isl.stages[0].troops.last().is_some_and(|t| t.is_wild()),
        "Landstreicher"
    );
    isl.stages[0].players[p].x = x + 0.3;
    let player = isl.stages[0].players[p].clone();
    assert!(
        crate::world::travel::stairs_at(&isl.stages[0], None, &player).is_none(),
        "das Ziel ist näher"
    );
    isl.stages[0].players[p].x = down - 0.3;
    let player = isl.stages[0].players[p].clone();
    assert!(
        crate::world::travel::stairs_at(&isl.stages[0], None, &player).is_some(),
        "die Treppe ist näher"
    );
}

#[test]
fn island_travel_aborts_when_leaving_point() {
    let data = test_data();
    let mut isl = must_island(&data, "reise-d", &[0, 1]);
    let mut v = (*isl.values()).clone();
    v.native_rules = false; // Stehen als Reise kennt nur Go
    let v = std::sync::Arc::new(v);
    isl.stages
        .iter_mut()
        .for_each(|w| w.vals = Some(std::sync::Arc::clone(&v)));
    let p = add_island_player(&mut isl, 0);
    let x = down_x(&mut isl.stages[0]);
    stand_for(&mut isl, &data, 1.2, &BTreeMap::from([((0, p), x)]));
    stand_for(&mut isl, &data, 0.5, &BTreeMap::from([((0, p), x - 20.0)])); // weg vom Punkt: Fortschritt zurück auf 0
    stand_for(&mut isl, &data, 1.2, &BTreeMap::from([((0, p), x)]));
    assert_eq!(
        isl.stage_of(0),
        Some(0),
        "nach Verlassen des Punkts muss die Zeit neu laufen"
    );
    stand_for(&mut isl, &data, 1.2, &BTreeMap::from([((0, p), x)]));
    assert_eq!(isl.stage_of(0), Some(1), "nach 2 s am Stück muss der Wechsel erfolgen");
}

#[test]
fn island_dead_and_free_players_do_not_travel() {
    let data = test_data();
    let mut isl = must_island(&data, "reise-e", &[0, 1]);
    let (dead, free) = (add_island_player(&mut isl, 0), add_island_player(&mut isl, 0));
    fell(&mut isl.stages[0], dead);
    isl.stages[0].players[free].free = true;
    let x = down_x(&mut isl.stages[0]);
    stand_for(&mut isl, &data, 3.0, &BTreeMap::from([((0, dead), x), ((0, free), x)]));
    assert!(
        isl.stage_of(0) == Some(0) && isl.stage_of(1) == Some(0),
        "tote und freie Spieler wechseln nicht"
    );
}

#[test]
fn island_travel_without_target_stage_stays() {
    let data = test_data();
    let mut isl = must_island(&data, "reise-f", &[0, 1]); // Tiefe 2 gibt es global, aber nicht in dieser Insel
    let p = add_island_player(&mut isl, 1);
    let x = down_x(&mut isl.stages[1]);
    stand_for(&mut isl, &data, 3.0, &BTreeMap::from([((1, p), x)]));
    assert_eq!(isl.stage_of(0), Some(1), "ohne Zielstufe bleibt der Spieler stehen");
}

#[test]
fn island_travel_deterministic() {
    let data = test_data();
    let run = || {
        let mut isl = must_island(&data, "reise-g", &[0, 1, 2]);
        let (a, b) = (add_island_player(&mut isl, 0), add_island_player(&mut isl, 1));
        let xa = down_x(&mut isl.stages[0]);
        stand_for(&mut isl, &data, 2.5, &BTreeMap::from([((0, a), xa)]));
        let xb = down_x(&mut isl.stages[1]);
        stand_for(&mut isl, &data, 5.0, &BTreeMap::from([((1, b), xb)]));
        island_json(&isl)
    };
    let (x, y) = (run(), run());
    for (i, (a, b)) in x.iter().zip(&y).enumerate() {
        assert_eq!(a, b, "Stufe {i}: Reise ist nicht deterministisch");
    }
}

fn player(index: i64) -> Player {
    Player {
        index,
        ..Player::default()
    }
}

fn indexes(players: &[Player]) -> Vec<i64> {
    players.iter().map(|p| p.index).collect()
}

#[test]
fn own_insert_player_haelt_die_reihenfolge_nach_index() {
    let mut list = vec![player(0), player(2)];
    assert_eq!(insert_player(&mut list, player(1)), 1, "Position von Spieler 1");
    assert_eq!(indexes(&list), [0, 1, 2]);
    assert_eq!(insert_player(&mut list, player(5)), 3, "hinten anfügen");
    assert_eq!(insert_player(&mut list, player(-1)), 0, "vorne einfügen");
    assert_eq!(indexes(&list), [-1, 0, 1, 2, 5]);
    // gleicher Index: nach den vorhandenen (wie Go: `players[i-1].Index > p.Index`)
    let mut a = player(1);
    a.gold = 7;
    assert_eq!(insert_player(&mut list, a), 3);
    assert_eq!(list[2].gold, 0);
    assert_eq!(list[3].gold, 7);
}

#[test]
fn own_remove_player_nimmt_nur_den_einen_und_behaelt_die_reihenfolge() {
    let mut list = vec![player(0), player(1), player(2)];
    list[1].gold = 9;
    let got = remove_player(&mut list, 1).expect("Spieler 1");
    assert_eq!(got.gold, 9, "der Spieler selbst kommt zurück");
    assert_eq!(indexes(&list), [0, 2]);
    assert!(
        remove_player(&mut list, 1).is_none(),
        "ein zweites Mal gibt es ihn nicht"
    );
    assert_eq!(indexes(&list), [0, 2]);
}

#[test]
fn own_wechsel_zweier_spieler_haelt_die_reihenfolge_wie_go() {
    // Spieler 0 und 2 stehen in Stufe 1, Spieler 1 wechselt von Stufe 0 dorthin: Reihenfolge 0, 1, 2.
    let mut from = vec![player(1), player(3)];
    let mut to = vec![player(0), player(2)];
    let moved = remove_player(&mut from, 1).expect("Spieler 1");
    insert_player(&mut to, moved);
    assert_eq!(indexes(&from), [3]);
    assert_eq!(indexes(&to), [0, 1, 2]);
}

/// Eine Insel von Hand: je Stufe (Tiefe, Spieler-Indizes), ohne `create_world_with`.
fn hand_island(stages: &[(i64, &[i64])]) -> Island {
    let mut isl = Island::default();
    for (depth, idx) in stages {
        let mut w = World::default();
        w.biome.depth = *depth;
        w.players = idx.iter().map(|&i| player(i)).collect();
        isl.stages.push(w);
    }
    isl
}

#[test]
fn own_players_stage_of_und_stage_by_depth() {
    let isl = hand_island(&[(0, &[0, 2]), (1, &[1]), (4, &[])]);
    let got: Vec<i64> = isl.players().iter().map(|p| p.index).collect();
    assert_eq!(got, [0, 1, 2], "nach Index sortiert über alle Stufen");
    assert_eq!(isl.stage_of(1), Some(1));
    assert_eq!(isl.stage_of(2), Some(0));
    assert_eq!(isl.stage_of(7), None, "Go: -1");
    assert_eq!(isl.stage_by_depth(4), Some(2));
    assert_eq!(isl.stage_by_depth(2), None, "Go: -1");
    assert_eq!(isl.player_count(), 3);
}

#[test]
fn own_point_near_nimmt_den_ersten_punkt_in_reichweite() {
    let pt = |x: f64, to_depth: i64| TravelPoint {
        x,
        to_depth,
        via: String::new(),
    };
    let points = [pt(10.0, 1), pt(12.0, 2), pt(40.0, 3)];
    assert_eq!(
        point_near(&points, 11.0, 2.0).map(|p| p.to_depth),
        Some(1),
        "der erste in Reichweite"
    );
    assert_eq!(point_near(&points, 12.0, 0.5).map(|p| p.to_depth), Some(2));
    assert_eq!(
        point_near(&points, 40.0, 0.0).map(|p| p.to_depth),
        Some(3),
        "Rand zählt (<=)"
    );
    assert!(point_near(&points, 25.0, 2.0).is_none());
    assert!(point_near(&[], 0.0, 9.0).is_none());
}
