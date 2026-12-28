//! NW10.5: Handwerker nehmen den nächsten Knoten und bauen bei Gefahr nur im Hof.

use super::jobs::{build_job, find_job, help_job};
use super::spot_testutil::*;
use crate::enemies::testutil::{DT, spawn};
use crate::state::{ResourceNode, Site, World};

const WALL: f64 = 30.0;

fn node(w: &mut World, x: f64) -> i64 {
    let id = w.new_id();
    w.nodes.push(ResourceNode {
        id,
        x: w.hub_x + x,
        kind: "tree".into(),
        marked: true,
        ..ResourceNode::default()
    });
    id
}

fn site(w: &mut World, x: f64) -> i64 {
    let id = w.new_id();
    w.sites.push(Site {
        id,
        x: w.hub_x + x,
        kind: "storage".into(),
        state: "waitingWorker".into(),
        max_hp: 100.0,
        ..Site::default()
    });
    id
}

fn craftsman(w: &mut World, x: f64) -> usize {
    let id = citizens(w, 1, true)[0];
    let ti = w.troops.iter().position(|t| t.id == id).expect("Handwerker");
    w.troops[ti].x = w.hub_x + x;
    ti
}

fn picked(w: &mut World, ti: usize) -> i64 {
    let v = vals(w);
    find_job(w, &v, ti, None).expect("Auftrag").node_id
}

/// Stellt die Uhr der Stufe auf eine lange Nacht.
fn night(w: &mut World) {
    let cycle = &crate::world::base::base().expect("Daten").day_night;
    let at = |t: &f64| crate::world::cycle::cycle_at(cycle, *t).phase == "night";
    let start = (0..2000).map(f64::from).find(at).expect("Nacht") + 2.0;
    w.cycle_speed = 1e-3;
    w.time = start / w.cycle_speed;
}

#[test]
fn er_nimmt_den_knoten_neben_sich() {
    let mut w = yard("groups", WALL);
    w.nodes.clear();
    let (near_hub, _, beside) = (node(&mut w, 6.0), node(&mut w, -18.0), node(&mut w, 20.0));
    let ti = craftsman(&mut w, 18.0);
    assert_eq!(picked(&mut w, ti), beside);
    // Gleich weit: der Knoten näher an der Burg.
    w.troops[ti].x = w.hub_x + 13.0;
    w.nodes.iter_mut().for_each(|n| n.worker_id = None);
    assert_eq!(picked(&mut w, ti), near_hub);
    // Ohne native Regeln zählt wie in Go der Abstand zur Burg.
    legacy(&mut w);
    w.troops[ti].x = w.hub_x + 18.0;
    w.nodes.iter_mut().for_each(|n| n.worker_id = None);
    assert_eq!(picked(&mut w, ti), near_hub);
}

#[test]
fn bei_gefahr_baut_er_nur_im_hof() {
    let mut w = yard("groups", WALL);
    let (out, inside) = (site(&mut w, WALL + 10.0), site(&mut w, 10.0));
    let ti = craftsman(&mut w, 25.0);
    let job = |w: &mut World| {
        w.sites.iter_mut().for_each(|s| s.worker_id = None);
        build_job(w, ti).map(|j| j.site_id)
    };
    assert_eq!(job(&mut w), Some(out), "bei Tag der nächste");
    w.cycle.phase = "night".into();
    assert_eq!(job(&mut w), Some(inside));
    w.sites.retain(|s| s.id != inside);
    assert_eq!(job(&mut w), None);
    // Am Tag ist der Weg zum Bauplatz versperrt.
    w.cycle.phase = "day".into();
    let x = w.hub_x + WALL + 12.0;
    spawn(&mut w, "goblin", x);
    assert_eq!(job(&mut w), None);
}

/// Zu Beginn der Gefahr lässt er den Bau vor der Mauer liegen, der Platz bleibt bezahlt; danach baut er weiter.
#[test]
fn nach_der_gefahr_wird_weitergebaut() {
    let mut w = yard("groups", WALL);
    let out = site(&mut w, WALL + 10.0);
    let ti = craftsman(&mut w, 25.0);
    run(&mut w, 1.0);
    assert_eq!(w.troops[ti].job.as_ref().map(|j| j.site_id), Some(out));
    night(&mut w);
    run(&mut w, DT);
    assert!(w.troops[ti].job.is_none());
    let state = |w: &World| w.site(out).map(|s| (s.state.clone(), s.worker_id));
    assert_eq!(state(&w), Some(("waitingWorker".into(), None)));
    run(&mut w, 10.0);
    assert!(w.troops[ti].x < w.hub_x + WALL, "im Hof");
    w.cycle_speed = 0.0;
    run(&mut w, 60.0);
    assert_eq!(state(&w).map(|s| s.0), Some("built".into()));
}

/// B-1539: Ein großer Bau nimmt bis zu drei Handwerker, ein kleiner nur einen; der Platz bleibt dem ersten.
#[test]
fn grosse_bauten_bekommen_helfer() {
    let mut w = yard("groups", WALL);
    let big = site(&mut w, 10.0);
    let crew: Vec<usize> = (0..3).map(|i| craftsman(&mut w, 8.0 + f64::from(i))).collect();
    let helpers = |w: &mut World, third: f64, second: f64| {
        let v = std::sync::Arc::make_mut(w.vals.as_mut().expect("Werte"));
        (v.economy.second_builder_seconds, v.economy.third_builder_seconds) = (second, third);
        w.sites.iter_mut().for_each(|s| s.worker_id = None);
        w.troops.iter_mut().for_each(|t| t.job = None);
        let jobs = crew.iter().filter(|ti| {
            w.troops[**ti].job = build_job(w, **ti).or_else(|| help_job(w, **ti));
            w.troops[**ti].job.as_ref().is_some_and(|j| j.site_id == big)
        });
        jobs.count()
    };
    assert_eq!(helpers(&mut w, 1.0, 1.0), 3);
    assert_eq!(helpers(&mut w, 1000.0, 1.0), 2);
    assert_eq!(helpers(&mut w, 1000.0, 1000.0), 1);
}
