//! Zusammenspiel der eigenen Leute (NW10.7, AC-02): Gefolge in der Tiefe, Horn-Angriff samt Rückruf oben, Flächenschläge in
//! beiden Ebenen, Verletzte und Wache zugleich, mit zwei Monarchen.

use std::collections::BTreeSet;

use k3c_data::Data;

use super::testutil::*;
use super::{Island, add_island_player, step_island};
use crate::combat::{SpotKind, combat_spots};
use crate::enemies::testutil::{build_site, line_site, spawn};
use crate::state::{Job, PlayerCommand, Troop, Windup, World};
use crate::world::testutil::sturdy;

fn add(w: &mut World, kind: &str, x: f64) -> i64 {
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: kind.into(),
        x,
        hp: 4000.0,
        max_hp: 4000.0,
        anchor_x: x,
        target_x: x,
        profession: if kind == "citizen" { "miner" } else { "" }.into(),
        ..Troop::default()
    });
    id
}

/// Zwei Ebenen mit Treppen und Heilplatz, oben Mauern, je Seite Krieger und Schützen, unten ein Bergmann. Beide Monarchen
/// stehen oben: 0 am rechten Horn mit einer Gruppe, 1 an der Treppe mit zwei Kriegern im Gefolge.
fn island(data: &Data) -> Island {
    let mut isl = must_island(data, "zusammenspiel", &[0, 1]);
    for w in &mut isl.stages {
        w.troops.clear();
        w.camps.clear();
        w.enemies.clear();
        w.cycle_speed = 0.0;
        w.nodes.iter_mut().for_each(|n| n.marked = false);
        raise_to(w, 3); // so steht der Heilplatz (B-1448)
        if w.biome.depth > 0 {
            for s in w.sites.iter_mut().filter(|s| s.kind == "wall") {
                s.state = "unpaid".into(); // unten steht kein Tor
            }
        }
        for kind in [if w.biome.depth == 0 { "stairsDown" } else { "stairsUp" }, "healer"] {
            let si = build_site(w, kind);
            sturdy(&mut w.sites[si]);
        }
    }
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    let w = &mut isl.stages[0];
    for side in [-1, 1] {
        let si = line_site(w, "wall", side, 1);
        sturdy(&mut w.sites[si]);
        let x = w.hub_x + side as f64;
        for _ in 0..5 {
            add(w, "warrior", x);
            add(w, "archer", x);
        }
    }
    let lead = add(w, "warrior", w.hub_x + 1.0);
    let man = add(w, "warrior", w.hub_x + 1.0);
    for t in w.troops.iter_mut().filter(|t| t.id == lead || t.id == man) {
        (t.leader, t.group) = (t.id == lead, lead);
    }
    let stairs = super::errand::built_stairs(w, "stairsDown").expect("Treppe");
    let lord = w.players[1].id;
    (w.players[1].x, w.players[1].banner) = (stairs, 1);
    for d in [-1.0, 1.0] {
        let id = add(w, "warrior", stairs + d);
        w.troops.iter_mut().filter(|t| t.id == id).for_each(|t| t.group = lord);
    }
    let v = w.vals.clone().expect("Wertesatz");
    let horn = combat_spots(w, &v)
        .into_iter()
        .find(|s| s.kind == SpotKind::Trigger && s.side == 1);
    (w.players[0].x, w.players[0].gold) = (horn.expect("Horn").x, 50);
    let hub = isl.stages[1].hub_x;
    add(&mut isl.stages[1], "citizen", hub);
    isl.sync_stock();
    isl
}

/// Ein ferner, harmloser Gegner kündigt eine Fläche auf der ersten passenden Truppe an.
fn strike(w: &mut World, hit: impl Fn(&Troop) -> bool) {
    let x = w.troops.iter().find(|t| hit(t)).expect("Ziel").x;
    let ei = spawn(w, "goblin", w.hub_x - 90.0);
    let e = &mut w.enemies[ei];
    (e.speed, e.damage) = (0.0, 0.0);
    e.windup = Some(Windup {
        x,
        r: 3.0,
        left: 0.7,
        ..Windup::default()
    });
}

fn fighters(isl: &Island) -> usize {
    let all = isl.stages.iter().flat_map(|w| &w.troops);
    all.filter(|t| t.kind != "citizen").count()
}

/// Ein Takt; `pay` drückt die Aktionstaste je Monarch. Danach gilt: niemand ist doppelt, verloren oder nirgendwo, und wer
/// folgt oder angreift, rastet nicht.
fn tick(isl: &mut Island, data: &Data, pay: [bool; 2], want: usize) {
    for t in isl.stages[1].troops.iter_mut().filter(|t| t.kind == "citizen") {
        t.job = Some(Job {
            r#type: "idle".into(),
            ..Job::default()
        });
    }
    let cmds = pay.map(|pay| PlayerCommand {
        pay,
        ..PlayerCommand::default()
    });
    step_island(isl, &cmds, &data.difficulty, DT);
    assert_eq!(fighters(isl), want, "Kämpfer verloren oder verdoppelt");
    for w in &isl.stages {
        let ids: BTreeSet<i64> = w.troops.iter().map(|t| t.id).collect();
        assert_eq!(ids.len(), w.troops.len(), "doppelte Kennung");
        for t in &w.troops {
            assert!(t.x >= 0.0 && t.x <= w.width_units, "{} bei {}", t.kind, t.x);
            assert!(
                !t.resting || (t.group == 0 && t.sortie == 0.0),
                "{} rastet im Trupp",
                t.id
            );
        }
    }
}

fn kings_men(isl: &Island) -> usize {
    let w = &isl.stages[1];
    let lord = w.players.iter().find(|p| p.index == 1).expect("unten").id;
    w.troops.iter().filter(|t| t.group == lord).count()
}

fn sorties(isl: &Island) -> usize {
    isl.stages[0]
        .troops
        .iter()
        .filter(|t| t.leader && t.sortie != 0.0)
        .count()
}

/// Ein Lauf von rund 100 s; liefert den Stand am Ende.
fn play(data: &Data) -> Vec<String> {
    let mut isl = island(data);
    let want = fighters(&isl);
    let wait = |isl: &mut Island, pay, ticks: usize| (0..ticks).for_each(|_| tick(isl, data, pay, want));
    wait(&mut isl, [false, false], 1);
    wait(&mut isl, [false, true], 1);
    assert_eq!(isl.stage_of(1), Some(1), "Monarch 1 ist unten");
    let men = kings_men(&isl); // das Banner sammelt oben noch Freie ein
    assert!(men >= 2, "sein Gefolge auch");
    let mut presses = 0;
    while sorties(&isl) == 0 {
        wait(&mut isl, [true, false], 1);
        presses += 1;
        assert!(presses < 300, "das Horn schickt niemanden los");
    }
    // Flächenschläge oben am Tor und unten im Gefolge, dazu zwei Verletzte ohne Trupp.
    strike(&mut isl.stages[0], |t| t.group == 0);
    strike(&mut isl.stages[1], |t| t.group != 0);
    for t in isl.stages[0].troops.iter_mut().filter(|t| t.group == 0).take(2) {
        t.hp = 0.3 * t.max_hp;
    }
    wait(&mut isl, [false, false], 180);
    assert_eq!(kings_men(&isl), men, "das Gefolge bleibt beim Monarchen");
    for w in &mut isl.stages {
        w.enemies.clear();
    }
    presses = 0;
    while sorties(&isl) > 0 {
        wait(&mut isl, [true, false], 1);
        presses += 1;
        assert!(presses < 300, "der Rückruf wirkt nicht");
    }
    wait(&mut isl, [false, false], 900);
    assert_eq!(
        kings_men(&isl),
        men,
        "der Rückruf oben gilt nicht für das Gefolge unten"
    );
    assert!(isl.stages[0].troops.iter().any(|t| t.resting), "ein Verletzter rastet");
    // Das Gefolge zählt unten als Wache; erst wenn der Monarch es wieder mit hinaufnimmt, geht eine Wache hinab.
    let below = |isl: &Island| isl.stages[1].troops.iter().filter(|t| t.kind != "citizen").count();
    assert_eq!(below(&isl), men, "neben dem Gefolge braucht es keine Wache");
    let up = super::errand::built_stairs(&isl.stages[1], "stairsUp").expect("Treppe");
    isl.stages[1].players[0].x = up;
    wait(&mut isl, [false, false], 180); // die Leute schließen auf
    wait(&mut isl, [false, true], 1);
    assert_eq!(isl.stage_of(1), Some(0), "Monarch 1 ist wieder oben");
    assert_eq!(below(&isl), 0, "sein Gefolge auch");
    wait(&mut isl, [false, false], 1800);
    let guards = |t: &&Troop| t.kind != "citizen" && t.group == 0;
    assert!(
        isl.stages[1].troops.iter().any(|t| guards(&t)),
        "eine Wache beim Bergmann"
    );
    island_json(&isl)
}

#[test]
fn alle_regeln_zugleich_zweimal_derselbe_stand() {
    let data = test_data();
    assert_eq!(play(&data), play(&data));
}

/// NW10.7: Unter Tage gibt es kein Tor; dort nimmt das Gefolge niemanden mehr auf, die Wache bleibt bei den Bergleuten.
#[test]
fn ohne_tor_rueckt_keine_wache_ins_gefolge() {
    let data = test_data();
    let mut isl = island(&data);
    let want = fighters(&isl);
    tick(&mut isl, &data, [false, false], want);
    tick(&mut isl, &data, [false, true], want);
    let men = kings_men(&isl);
    let w = &mut isl.stages[1];
    assert!(
        [-1.0, 1.0]
            .iter()
            .all(|s| crate::state::common::outer_wall(w, *s).is_none())
    );
    for side in [-1.0, 1.0] {
        let x = w.hub_x + side;
        add(w, "warrior", x);
        add(w, "archer", x);
    }
    for _ in 0..300 {
        tick(&mut isl, &data, [false, false], want + 4);
    }
    assert_eq!(kings_men(&isl), men);
}
