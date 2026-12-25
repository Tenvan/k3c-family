//! NW10.5: Kämpfer gehen als Wache in die Stufe, in der gearbeitet wird; oben bleiben genug, niemand pendelt.

use super::super::testutil::*;
use super::super::{Island, add_island_player, step_island};
use super::*;

/// Insel mit den Tiefen 0 bis `depths - 1`: Alle Treppen stehen, in jeder Tiefe arbeitet ein Bergmann ohne Ende, oben
/// stehen je Seite `n` Krieger und `n` Schützen; je ein König in den Stufen 1 und 2, soweit es sie gibt.
fn island(depths: i64, n: usize) -> Island {
    let all: Vec<i64> = (0..depths).collect();
    let mut isl = must_island(&test_data(), "wache", &all);
    for (i, w) in isl.stages.iter_mut().enumerate() {
        w.troops.clear();
        w.camps.clear();
        w.enemies.clear();
        w.portals.clear();
        w.cycle_speed = 0.0;
        w.nodes.iter_mut().for_each(|n| n.marked = false);
        for s in w.sites.iter_mut().filter(|s| s.kind.starts_with("stairs")) {
            s.state = "built".into();
            (s.hp, s.max_hp) = (200.0, 200.0);
        }
        if i > 0 {
            add(w, "citizen", 1.0);
        }
    }
    for side in [-1.0, 1.0] {
        for _ in 0..n {
            add(&mut isl.stages[0], "warrior", side);
            add(&mut isl.stages[0], "archer", side);
        }
    }
    for stage in 1..isl.stages.len().min(3) {
        add_island_player(&mut isl, stage);
    }
    isl.sync_stock();
    isl
}

fn add(w: &mut World, kind: &str, side: f64) {
    let (id, x) = (w.new_id(), w.hub_x + side);
    w.troops.push(Troop {
        id,
        kind: kind.into(),
        x,
        hp: 100.0,
        max_hp: 100.0,
        anchor_x: x,
        target_x: x,
        profession: if kind == "citizen" { "miner" } else { "" }.into(),
        ..Troop::default()
    });
}

/// Krieger und Schützen je Stufe.
fn guards(isl: &Island) -> Vec<(usize, usize)> {
    let n = |w: &World, warrior| w.troops.iter().filter(|t| is_kind(t, warrior)).count();
    isl.stages.iter().map(|w| (n(w, true), n(w, false))).collect()
}

/// Rechnet `seconds` Sekunden; die Bergleute tragen dabei immer etwas, arbeiten also. Zählt die Ankünfte von Kämpfern.
fn run(isl: &mut Island, seconds: f64, works: bool) -> usize {
    let data = test_data();
    let mut moves = 0;
    for _ in 0..(seconds / DT) as usize {
        for t in isl
            .stages
            .iter_mut()
            .skip(1)
            .flat_map(|w| &mut w.troops)
            .filter(|t| t.serving())
        {
            t.job = works.then(|| Job {
                r#type: "idle".into(),
                ..Job::default()
            });
        }
        step_island(isl, &[], &data.difficulty, DT);
        let events = isl.stages.iter().flat_map(|w| &w.events);
        moves += events
            .filter(|e| e["type"] == "stairsArrive" && e["kind"] != "citizen")
            .count();
    }
    moves
}

/// Stellt die Uhr der Stufe auf eine lange Nacht.
fn night(w: &mut World) {
    let cycle = &crate::world::base::base().expect("Daten").day_night;
    let at = |t: &f64| crate::world::cycle::cycle_at(cycle, *t).phase == "night";
    let start = (0..2000).map(f64::from).find(at).expect("Nacht") + 2.0;
    w.cycle_speed = 1e-3;
    w.time = start / w.cycle_speed;
}

fn sides(w: &World, warrior: bool) -> [usize; 2] {
    [-1.0, 1.0].map(|s| {
        w.troops
            .iter()
            .filter(|t| is_kind(t, warrior) && troop_side(w, t) == s)
            .count()
    })
}

/// Zwei Ebenen mit je einem König: Beide werden bis zum Soll aufgefüllt, danach geht fünf Minuten niemand mehr.
#[test]
fn zwei_ebenen_bekommen_ihre_wache_und_niemand_pendelt() {
    let mut isl = island(3, 5);
    assert_eq!(run(&mut isl, 90.0, true), 8);
    assert_eq!(guards(&isl), [(6, 6), (2, 2), (2, 2)]);
    assert_eq!(
        [sides(&isl.stages[0], true), sides(&isl.stages[0], false)],
        [[3, 3], [3, 3]]
    );
    assert_eq!(run(&mut isl, 300.0, true), 0);
}

#[test]
fn vorhandene_zaehlen_mit_und_ohne_arbeit_geht_niemand() {
    let mut isl = island(2, 5);
    assert_eq!(run(&mut isl, 30.0, false), 0);
    add(&mut isl.stages[1], "archer", 1.0);
    add(&mut isl.stages[1], "archer", -1.0);
    assert_eq!(run(&mut isl, 60.0, true), 2, "nur die zwei Krieger");
    assert_eq!(guards(&isl)[1], (2, 2));
}

#[test]
fn oben_bleiben_je_seite_zwei() {
    let mut isl = island(2, 2);
    assert_eq!(run(&mut isl, 40.0, true), 0);
    add(&mut isl.stages[0], "warrior", 1.0);
    assert_eq!(run(&mut isl, 40.0, true), 1);
    assert_eq!(
        [sides(&isl.stages[0], true), sides(&isl.stages[0], false)],
        [[2, 2], [2, 2]]
    );
}

#[test]
fn bei_gefahr_oben_bricht_ab_wer_noch_unterwegs_ist() {
    let mut isl = island(2, 4);
    run(&mut isl, 1.5, true);
    let on_way = |isl: &Island| isl.stages[0].troops.iter().filter(|t| target(t).is_some()).count();
    assert!(on_way(&isl) > 0);
    isl.stages.iter_mut().for_each(night);
    let came = run(&mut isl, DT, true);
    assert_eq!((on_way(&isl), came), (0, 0));
    assert_eq!(run(&mut isl, 30.0, true), 0, "nachts geht niemand");
    isl.stages.iter_mut().for_each(|w| w.cycle_speed = 0.0);
    run(&mut isl, 60.0, true);
    assert_eq!(guards(&isl)[1], (2, 2));
}

/// Ruhende, Verletzte, Turmschützen und Gruppen bleiben.
#[test]
fn nur_freie_und_gesunde_gehen() {
    let mut isl = island(2, 3);
    let w = &mut isl.stages[0];
    for t in &mut w.troops {
        match (is_soldier(t), t.id % 3) {
            (true, 0) => t.resting = true,
            (true, 1) => t.hp = 49.0,
            (true, _) => t.group = 7,
            _ => t.tower_id = Some(1),
        }
    }
    assert_eq!(
        (
            pick(&isl.stages[0], &isl.values(), true),
            pick(&isl.stages[0], &isl.values(), false)
        ),
        (None, None)
    );
    isl.stages[0].troops.iter_mut().for_each(|t| t.tower_id = None);
    assert!(pick(&isl.stages[0], &isl.values(), false).is_some());
}

/// Die Wache auf dem Weg nimmt den Arbeitern keine offene Stelle weg.
#[test]
fn arbeiter_gehen_auch_waehrend_die_wache_unterwegs_ist() {
    let mut isl = island(2, 5);
    for _ in 0..2 {
        add(&mut isl.stages[0], "citizen", 1.0);
    }
    let mates = isl.stages[0].troops.iter_mut().filter(|t| t.serving());
    mates.for_each(|t| (t.hammer, t.profession) = (true, String::new()));
    run(&mut isl, 1.5, true);
    let w = &mut isl.stages[1];
    let hub = w.hub_x;
    let rocks = w.nodes.iter_mut().filter(|n| n.kind == "rock");
    let near = rocks.min_by(|a, b| (a.x - hub).abs().total_cmp(&(b.x - hub).abs()));
    near.expect("Fels").marked = true;
    run(&mut isl, 1.0, true);
    let on_way = |serving: bool| {
        let all = isl.stages[0].troops.iter();
        all.filter(|t| t.serving() == serving && target(t).is_some()).count()
    };
    assert!(on_way(false) > 0, "Wache unterwegs");
    assert_eq!(on_way(true), 1, "ein Handwerker geht mit");
}
