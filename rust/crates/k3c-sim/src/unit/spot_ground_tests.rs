//! B-1396: Plätze und Umgebung: Lava, Flut, Türme, Laden, Rüstungsholer und die Dev-Aktion, die Kämpfer setzt.

use super::spot_testutil::*;
use super::{ARRIVE, step_troops};
use crate::enemies::testutil::{DT, built_site};
use crate::island::testutil::{load_island, must_island, save_json, test_data};
use crate::island::{Island, add_island_player, step_island};
use crate::state::weather_view::FloodZone;
use crate::state::{Job, World};

#[test]
fn niemand_bekommt_einen_platz_in_der_lava() {
    let mut w = yard("groups", 44.0);
    lava(&mut w, 235.0, 240.0);
    let ids = crowd(&mut w, "warrior", 12, 1.0);
    run(&mut w, 15.0);
    let at = xs(&w, &ids);
    apart(at.clone(), MIN);
    assert!(at.iter().all(|x| *x < 235.0 || *x > 240.0), "in der Lava: {at:.1?}");
    assert!(
        at.iter().any(|x| *x > 240.0) && at.iter().any(|x| *x < 235.0),
        "{at:.1?}"
    );
}

/// Die Flut reicht bis hinter die Mauer: Die Reihe zieht ins Trockene und danach zurück.
#[test]
fn bei_flut_steht_die_reihe_im_trockenen_und_kehrt_danach_zurueck() {
    let mut w = yard("groups", 44.0);
    let ids = crowd(&mut w, "warrior", 10, 1.0);
    ids_run(&mut w, 15.0);
    let before = xs(&w, &ids);
    w.flood_zones = vec![FloodZone {
        from: 236.0,
        to: w.width_units,
    }];
    ids_run(&mut w, 8.0);
    let wet = xs(&w, &ids);
    apart(wet.clone(), MIN);
    assert!(wet.iter().all(|x| *x < 236.0), "im Wasser: {wet:.1?}");
    w.flood_zones.clear();
    ids_run(&mut w, 8.0);
    for (now, was) in xs(&w, &ids).iter().zip(&before) {
        assert!((now - was).abs() < 1e-9, "nicht zurück: {was} -> {now}");
    }
}

/// Nur die Truppen rechnen: Der ganze Takt nähme die von Hand gesetzte Flut zurück.
fn ids_run(w: &mut World, seconds: f64) {
    let v = vals(w);
    (0..(seconds / DT) as usize).for_each(|_| step_troops(w, &v, None, DT));
}

#[test]
fn auf_dem_turm_bleiben_die_festen_plaetze() {
    let mut w = yard("groups", 44.0);
    built_site(&mut w, "tower", 236.0);
    let ids = crowd(&mut w, "archer", 6, 1.0);
    run(&mut w, 15.0);
    let up = |id: &&i64| w.troop(**id).is_some_and(|t| t.tower_id.is_some());
    let (top, ground): (Vec<i64>, Vec<i64>) = ids.iter().partition(|id| up(id));
    assert_eq!(xs(&w, &top), [236.0; 2]);
    apart(xs(&w, &ground), MIN);
}

/// Insel mit Mauern am Hub, 12 Kriegern und 8 Schützen, nach einer Minute.
fn garrison() -> (Island, k3c_data::Data) {
    let data = test_data();
    let mut isl = must_island(&data, "garnison", &[0]);
    let w = &mut isl.stages[0];
    let hub = w.hub_x;
    w.troops.clear();
    w.cycle_speed = 1.0;
    for s in w
        .sites
        .iter_mut()
        .filter(|s| s.kind == "wall" && (s.x - hub).abs() < 60.0)
    {
        s.state = "built".into();
        (s.hp, s.max_hp) = (200.0, 200.0);
    }
    for side in [-1.0, 1.0] {
        crowd(w, "warrior", 6, side);
        crowd(w, "archer", 4, side);
    }
    ticks(&mut isl, &data, 25.0);
    (isl, data)
}

fn ticks(isl: &mut Island, data: &k3c_data::Data, seconds: f64) {
    (0..(seconds / DT) as usize).for_each(|_| step_island(isl, &[], &data.difficulty, DT));
}

fn places(isl: &Island) -> Vec<f64> {
    let own = isl.stages[0].troops.iter().filter(|t| !t.is_wild());
    own.map(|t| t.x).collect()
}

#[test]
fn nach_dem_laden_bleibt_jeder_wo_er_stand() {
    let (isl, data) = garrison();
    let mut again = load_island(&data, &save_json(&isl, ""));
    assert_eq!(places(&again), places(&isl));
    ticks(&mut again, &data, 3.0);
    assert_eq!(places(&again), places(&isl), "nach dem Laden ordnen sie sich neu");
}

/// Eine Lücke bleibt auch über das Laden hinweg offen: Vorn fällt je Seite ein Krieger, danach rückt niemand auf.
#[test]
fn nach_dem_laden_rueckt_niemand_in_eine_luecke() {
    let (mut isl, data) = garrison();
    let hub = isl.stages[0].hub_x;
    for side in [-1.0, 1.0] {
        let out = |t: &crate::state::Troop| (t.x - hub) * side;
        let w = &mut isl.stages[0];
        let front = w.troops.iter().map(out).fold(0.0, f64::max);
        w.troops.retain(|t| out(t) < front);
    }
    let mut again = load_island(&data, &save_json(&isl, ""));
    ticks(&mut again, &data, 5.0);
    assert_eq!(places(&again), places(&isl), "nach dem Laden rücken sie auf");
}

#[test]
fn wer_unterwegs_gespeichert_wurde_geht_nach_dem_laden_an_die_mauer() {
    let (mut isl, data) = garrison();
    let hub = isl.stages[0].hub_x;
    isl.stages[0].troops[6].x = hub + 5.0;
    let mut again = load_island(&data, &save_json(&isl, ""));
    ticks(&mut again, &data, 20.0);
    let at = again.stages[0].troops[6].x;
    assert!(
        at.abs() > 0.0 && (at - hub).abs() > 25.0,
        "bleibt bei Hub {:+.1} stehen",
        at - hub
    );
    apart(places(&again), MIN);
}

#[test]
fn der_platz_dessen_der_ruestung_holt_bleibt_frei() {
    let mut w = yard("groups", 44.0);
    let ids = crowd(&mut w, "warrior", 6, 1.0);
    run(&mut w, 15.0);
    let before = xs(&w, &ids);
    let si = built_site(&mut w, "armory", 190.0);
    w.sites[si].armors = 1;
    let job = Job {
        r#type: super::armor::FETCH_ARMOR.into(),
        site_id: w.sites[si].id,
        ..Job::default()
    };
    w.troop_mut(ids[0]).expect("Truppe").job = Some(job);
    run(&mut w, 5.0);
    let new = crowd(&mut w, "warrior", 1, 1.0)[0];
    run(&mut w, 40.0);
    assert_eq!(w.troop(ids[0]).expect("Truppe").kind, "eliteWarrior");
    assert_eq!(xs(&w, &ids), before);
    assert!((x_of(&w, new) - before[0]).abs() > ARRIVE);
}

/// Die Dev-Aktion verteilt Kämpfer auf beide Seiten; auch sie stehen danach nebeneinander.
#[test]
fn gesetzte_kaempfer_verteilen_sich_auf_beide_seiten() {
    let data = test_data();
    let mut isl = must_island(&data, "armee", &[0]);
    add_island_player(&mut isl, 0);
    let w = &mut isl.stages[0];
    w.troops.clear();
    w.cycle_speed = 1.0;
    let hub = w.hub_x;
    w.sites.retain(|s| s.kind != "tower");
    for kind in ["warrior", "archer"] {
        let set = crate::dev::spawn::dev_spawn_units(&mut isl, &data.difficulty, 0, "troop", kind, 15);
        assert_eq!(set.ok(), Some(15));
    }
    ticks(&mut isl, &data, 60.0); // der König steht am Hafen, der Weg ist weit
    let at = places(&isl);
    apart(at.clone(), MIN);
    let left = at.iter().filter(|x| **x < hub).count();
    assert!((13..=17).contains(&left), "{left} von 30 stehen links");
}
