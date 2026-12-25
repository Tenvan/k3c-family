//! B-1396: Bürger stehen auch beim Bummeln, bei der Arbeit, am vollen Lager, an der Treppe und am Schutzplatz nebeneinander.

use super::spot_testutil::*;
use crate::enemies::testutil::{DT, built_site};
use crate::island::testutil::{must_island, test_data};
use crate::island::{Island, add_island_player, step_island};
use crate::state::{Job, ResourceNode, Troop, World};

/// Tickt `seconds` und prüft in jedem Takt: Wer seit drei Takten steht, steht allein.
fn standing_apart(w: &mut World, seconds: f64, mut tick: impl FnMut(&mut World)) {
    let mut last: Vec<(f64, usize)> = w.troops.iter().map(|t| (t.x, 0)).collect();
    for _ in 0..(seconds / DT) as usize {
        tick(w);
        for (l, t) in last.iter_mut().zip(&w.troops) {
            *l = (t.x, if l.0 == t.x { l.1 + 1 } else { 0 });
        }
        apart(last.iter().filter(|l| l.1 >= 3).map(|l| l.0).collect(), MIN);
    }
}

#[test]
fn bummelnde_buerger_stehen_nie_aufeinander() {
    let mut w = yard("groups", 44.0);
    citizens(&mut w, 16, false);
    run(&mut w, 20.0);
    let before: Vec<f64> = w.troops.iter().map(|t| t.x).collect();
    standing_apart(&mut w, 60.0, |w| run(w, DT));
    let moved = w
        .troops
        .iter()
        .zip(&before)
        .filter(|(t, b)| (t.x - **b).abs() > 0.5)
        .count();
    assert!(moved > 8, "nur {moved} von 16 bummeln noch");
}

#[test]
fn wartende_landstreicher_stehen_nebeneinander() {
    let mut w = yard("groups", 44.0);
    built_site(&mut w, "tavern", 230.0);
    citizens(&mut w, 4, false);
    for t in &mut w.troops {
        t.go_wild();
        (t.x, t.target_x, t.anchor_x) = (230.0, 230.0, 230.0);
    }
    run(&mut w, 10.0);
    standing_apart(&mut w, 60.0, |w| run(w, DT));
}

#[test]
fn bei_gefahr_steht_jeder_an_einem_eigenen_schutzplatz() {
    let mut w = yard("groups", 44.0);
    let ids = citizens(&mut w, 25, false);
    dummy(&mut w, 390.0); // ein Gegner einer Welle, weit weg: Gefahr
    run(&mut w, 20.0);
    let at = xs(&w, &ids);
    apart(at.clone(), MIN);
    let far = at.iter().map(|x| (x - w.hub_x).abs()).fold(0.0, f64::max);
    assert!(far < 18.0, "Schutzplätze bis {far:.0} Units von der Burg");
    run(&mut w, 5.0);
    assert_eq!(xs(&w, &ids), at, "am Schutzplatz zappelt jemand");
}

fn job(w: &mut World, id: i64, job: Job) {
    w.troop_mut(id).expect("Truppe").job = Some(job);
}

#[test]
fn zwei_bergleute_an_einer_ader_stehen_nebeneinander_und_arbeiten() {
    let mut w = yard("groups", 44.0);
    let ids = citizens(&mut w, 2, true);
    let id = w.new_id();
    w.nodes.push(ResourceNode {
        id,
        kind: "stoneVein".into(),
        x: 215.0,
        marked: true,
        ..ResourceNode::default()
    });
    for t in &ids {
        let j = Job {
            r#type: "gather".into(),
            node_id: id,
            ..Job::default()
        };
        job(&mut w, *t, j);
    }
    run(&mut w, 12.0);
    let at = xs(&w, &ids);
    apart(at.clone(), MIN);
    assert!(
        at.iter().all(|x| (x - 215.0).abs() < 2.5),
        "zu weit von der Ader: {at:.1?}"
    );
    assert!(at.contains(&215.0), "der Erste steht genau an der Ader: {at:.1?}");
    let done = |id: &i64| w.troop(*id).and_then(|t| t.job.as_ref()).map_or(0.0, |j| j.progress);
    let p: Vec<f64> = ids.iter().map(done).collect();
    assert!(
        p[0] > 0.1 && (p[0] - p[1]).abs() < 0.05,
        "beide bauen gleich schnell ab: {p:?}"
    );
}

#[test]
fn der_handwerker_findet_neben_der_reihe_platz_an_der_baustelle() {
    let mut w = yard("groups", 44.0);
    let mut ids = crowd(&mut w, "warrior", 30, 1.0);
    let si = built_site(&mut w, "workshop", 232.0);
    run(&mut w, 15.0);
    w.sites[si].hp = 10.0;
    let sid = w.sites[si].id;
    let c = citizens(&mut w, 1, true)[0];
    job(
        &mut w,
        c,
        Job {
            r#type: "repair".into(),
            site_id: sid,
            ..Job::default()
        },
    );
    w.troop_mut(c).expect("Truppe").x = 220.0;
    run(&mut w, 5.0);
    assert_eq!(x_of(&w, c), 232.0, "am Gebäude ist Platz gelassen");
    assert!(w.sites[si].hp > 10.0, "repariert nicht");
    ids.push(c);
    apart(xs(&w, &ids), MIN);
}

#[test]
fn an_der_mauer_reparieren_zwei_innen_nebeneinander() {
    let mut w = yard("groups", 44.0);
    let ids = citizens(&mut w, 2, true);
    let hub = w.hub_x;
    let s = w.sites.iter_mut().find(|s| s.x > hub).expect("Mauer");
    s.hp = 1e6;
    let sid = s.id;
    for c in &ids {
        job(
            &mut w,
            *c,
            Job {
                r#type: "repair".into(),
                site_id: sid,
                ..Job::default()
            },
        );
    }
    for t in &mut w.troops {
        t.x = 230.0;
    }
    run(&mut w, 6.0);
    let at = xs(&w, &ids);
    apart(at.clone(), MIN);
    assert!(at.iter().all(|x| *x <= 244.0 && *x > 241.0), "{at:.1?}");
}

fn home(stages: &[i64]) -> Island {
    let mut isl = must_island(&test_data(), "plaetze", stages);
    for w in &mut isl.stages {
        w.troops.clear();
        w.camps.clear();
        w.cycle_speed = 1.0;
        w.nodes.iter_mut().for_each(|n| n.marked = false);
    }
    isl
}

fn worker(w: &mut World, x: f64, job: Option<Job>) -> i64 {
    let id = w.new_id();
    let hub = w.hub_x;
    w.troops.push(Troop {
        id,
        kind: crate::state::CITIZEN.into(),
        x,
        hp: 40.0,
        max_hp: 40.0,
        anchor_x: hub,
        target_x: hub,
        hammer: true,
        job,
        ..Troop::default()
    });
    id
}

#[test]
fn traeger_warten_am_vollen_lager_nebeneinander_und_geben_danach_ab() {
    let data = test_data();
    let mut isl = home(&[0]);
    isl.stock.wood = 300;
    isl.sync_stock();
    let hub = isl.stages[0].hub_x;
    let wood = |n: i64| Job {
        r#type: "carry".into(),
        resource: "wood".into(),
        amount: n,
        ..Job::default()
    };
    let ids: Vec<i64> = (0..6)
        .map(|i| worker(&mut isl.stages[0], hub + 20.0 + f64::from(i), Some(wood(2))))
        .collect();
    let run = |isl: &mut Island, seconds: f64| {
        for _ in 0..(seconds / DT) as usize {
            step_island(isl, &[], &data.difficulty, DT);
        }
    };
    run(&mut isl, 15.0);
    let at = xs(&isl.stages[0], &ids);
    apart(at.clone(), MIN);
    assert!(at.iter().all(|x| (x - hub).abs() < 8.0), "zu weit vom Lager: {at:.1?}");
    isl.stock.wood = 200;
    isl.sync_stock();
    run(&mut isl, 6.0);
    assert_eq!(isl.stock.wood, 212, "alle sechs haben abgegeben");
}

#[test]
fn vor_der_treppe_warten_sie_nebeneinander() {
    let data = test_data();
    let mut isl = home(&[0, 1]);
    for w in &mut isl.stages {
        for s in w.sites.iter_mut().filter(|s| s.kind.starts_with("stairs")) {
            s.state = "built".into();
            (s.hp, s.max_hp) = (200.0, 200.0);
        }
    }
    let stairs = |w: &World, kind: &str| w.sites.iter().find(|s| s.kind == kind).expect("Treppe").x;
    let (down, exit) = (stairs(&isl.stages[0], "stairsDown"), stairs(&isl.stages[1], "stairsUp"));
    isl.stages[1].nodes.iter_mut().take(8).for_each(|n| n.marked = true);
    dummy(&mut isl.stages[1], exit);
    let go = || Job {
        r#type: crate::island::crew::MOVE_DOWN.into(),
        site_id: 1,
        ..Job::default()
    };
    let ids: Vec<i64> = (0..4)
        .map(|_| worker(&mut isl.stages[0], down - 6.0, Some(go())))
        .collect();
    for _ in 0..240 {
        step_island(&mut isl, &[], &data.difficulty, DT);
    }
    let at = xs(&isl.stages[0], &ids);
    apart(at.clone(), MIN);
    assert!(
        at.iter().all(|x| (x - down).abs() < 5.0),
        "zu weit von der Treppe: {at:.1?}"
    );
}

/// Zwei Könige in getrennten Ebenen: In beiden Stufen stehen alle nebeneinander, Bürger wie Kämpfer.
#[test]
fn in_zwei_ebenen_zugleich_steht_niemand_auf_dem_anderen() {
    let data = test_data();
    let mut isl = home(&[0, 1]);
    for i in 0..2 {
        add_island_player(&mut isl, i);
        let w = &mut isl.stages[i];
        let hub = w.hub_x;
        for s in w
            .sites
            .iter_mut()
            .filter(|s| s.kind == "wall" && (s.x - hub).abs() < 60.0)
        {
            s.state = "built".into();
            (s.hp, s.max_hp) = (1e9, 1e9);
        }
        w.sites.retain(|s| s.kind != "tower");
        for side in [-1.0, 1.0] {
            crowd(w, "warrior", 10, side);
            crowd(w, "archer", 6, side);
        }
    }
    for _ in 0..1800 {
        step_island(&mut isl, &[], &data.difficulty, DT);
    }
    for w in &isl.stages {
        let at: Vec<f64> = w
            .troops
            .iter()
            .filter(|t| !t.serving() && !t.is_wild())
            .map(|t| t.x)
            .collect();
        assert_eq!(at.len(), 32);
        apart(at, MIN);
    }
}
