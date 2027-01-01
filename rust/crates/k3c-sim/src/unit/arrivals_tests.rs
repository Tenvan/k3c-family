//! B-1246 (WK2.1 AC-01): In der Welt Standard kommen je Tag zwei neue Bürger je Stufe, egal wie viele Lager sie hat
//! (data/worlds/standard.json › overrides.economy.recruitCamp.perDay); andere Welten behalten den Nachwuchs je Lager.

use k3c_data::{Data, Source, load_all};

use crate::island::testutil::{DT, load_island, save_json, standard_world, test_rules};
use crate::island::worlds::load_world;
use crate::island::{CreateOptions, Island, add_island_player, create_island, step_island};
use crate::state::{Camp, PlayerCommand, World};
use crate::unit::{spawn_vagrant, step_camps};
use crate::world::base::base;
use crate::world::cycle::{cycle_at, cycle_phases};
use crate::world::values_room::{resolve_world, values};

const SEED: &str = "wk21-spawn";
const SPEED: f64 = 1.0;

fn data() -> Data {
    let mut d = load_all(&Source::Embedded).expect("eingebettete Daten");
    crate::island::testutil::no_fixed_camps(&mut d);
    d
}

/// Standard-Insel mit zwei Stufen und je einem Spieler.
fn island(data: &Data) -> Island {
    let world = standard_world(data);
    let mut isl = create_island(data, &world, SEED, &[0, 1], SPEED, CreateOptions::default()).expect("Insel");
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 1);
    isl
}

fn waiting(w: &World) -> usize {
    w.troops.iter().filter(|t| t.is_wild()).count()
}

fn waiting_per_stage(isl: &Island) -> Vec<usize> {
    isl.stages.iter().map(waiting).collect()
}

fn recruit_all(isl: &mut Island) {
    for w in &mut isl.stages {
        w.troops.retain(|t| !t.is_wild());
    }
}

/// Setzt alle Stufen auf kurz vor das nächste Morgengrauen und rechnet einen Takt der Insel.
fn next_dawn(isl: &mut Island, data: &Data) {
    let (phases, length) = cycle_phases(&base().expect("Basis").day_night);
    let day_night = &base().expect("Basis").day_night;
    for w in &mut isl.stages {
        let now = w.time * w.cycle_speed;
        let mut dawn = (now / length).floor() * length + phases[3].start;
        if dawn <= now {
            dawn += length;
        }
        w.time = (dawn - DT / 2.0) / w.cycle_speed;
        w.cycle = cycle_at(day_night, w.time * w.cycle_speed);
    }
    let cmds = vec![PlayerCommand::default(); 2];
    step_island(isl, &cmds, &data.difficulty, DT);
    assert!(
        isl.stages.iter().all(|w| w.cycle.phase == "dawn"),
        "Morgengrauen erreicht"
    );
}

/// Hängt der Stufe Lager an (ohne Wächter-Bäume im Wald würden sie zerstört, darum nur unter Tage).
fn add_camps(w: &mut World, n: usize) {
    for i in 0..n {
        let x = w.hub_x + 40.0 + 10.0 * i as f64;
        w.camps.push(Camp { x, ..Camp::default() });
    }
}

#[test]
fn erster_tag_zwei_buerger_nur_oben() {
    let data = data();
    let isl = island(&data);
    assert_eq!(
        waiting_per_stage(&isl),
        vec![2, 0],
        "unter Tage gibt es kein Lager (B-1392)"
    );
}

#[test]
fn am_tag_waechst_nichts_nach_zeit_nach() {
    let data = data();
    let mut isl = island(&data);
    recruit_all(&mut isl);
    for w in &mut isl.stages {
        let v = values(w);
        step_camps(w, &v, 1000.0);
    }
    assert_eq!(waiting_per_stage(&isl), vec![0, 0]);
}

#[test]
fn je_morgen_zwei_je_lager() {
    let data = data();
    let mut isl = island(&data);
    add_camps(&mut isl.stages[1], 4);
    for _ in 0..3 {
        recruit_all(&mut isl);
        next_dawn(&mut isl, &data);
        assert_eq!(waiting_per_stage(&isl), vec![2, 8]);
    }
}

#[test]
fn volle_lager_nehmen_niemanden_mehr_auf() {
    let data = data();
    let mut isl = island(&data);
    recruit_all(&mut isl);
    isl.stages[0].camps.truncate(1);
    for _ in 0..3 {
        next_dawn(&mut isl, &data);
    }
    assert_eq!(waiting(&isl.stages[0]), 2, "ein Lager hält höchstens maxVagrants");
}

#[test]
fn zwei_spieler_werben_an_und_am_morgen_kommen_zwei_neue() {
    let data = data();
    let mut isl = island(&data);
    let second = isl.stages[1].players.remove(0); // beide Könige stehen oben, nur dort wartet jemand
    isl.stages[0].players.push(second);
    let cmds = vec![
        PlayerCommand {
            pay: true,
            ..PlayerCommand::default()
        };
        2
    ];
    for _ in 0..600 {
        if waiting_per_stage(&isl) == vec![0, 0] {
            break;
        }
        let w = &mut isl.stages[0];
        let places: Vec<f64> = w.troops.iter().filter(|t| t.is_wild()).map(|t| t.x).collect();
        for (p, x) in w.players.iter_mut().zip(places) {
            p.x = x;
        }
        step_island(&mut isl, &cmds, &data.difficulty, DT);
    }
    assert_eq!(waiting_per_stage(&isl), vec![0, 0], "beide Spieler haben angeworben");
    next_dawn(&mut isl, &data);
    assert_eq!(waiting_per_stage(&isl), vec![2, 0]);
}

#[test]
fn gleicher_seed_gleiche_ankunft() {
    let data = data();
    let run = || {
        let mut isl = island(&data);
        recruit_all(&mut isl);
        next_dawn(&mut isl, &data);
        isl.stages
            .iter()
            .flat_map(|w| w.troops.iter().filter(|t| t.is_wild()).map(|t| (t.x, t.anchor_x)))
            .collect::<Vec<_>>()
    };
    assert_eq!(run(), run());
}

#[test]
fn laden_mitten_am_tag_fuellt_die_lager_nicht_neu() {
    let data = data();
    let mut isl = island(&data);
    let first = isl.stages[0].troops.iter().position(|t| t.is_wild()).expect("wartet");
    isl.stages[0].troops.remove(first);
    isl.stages[1].troops.retain(|t| !t.is_wild());
    let before: Vec<(f64, f64)> = wild_places(&isl.stages[0]);

    let loaded = load_island(&data, &save_json(&isl, "jetzt"));

    assert_eq!(waiting_per_stage(&loaded), vec![1, 0]);
    assert_eq!(wild_places(&loaded.stages[0]), before);
    let again = load_island(&data, &save_json(&loaded, "jetzt"));
    let ids = |i: &Island| i.stages.iter().map(|w| w.next_id).collect::<Vec<_>>();
    assert_eq!(ids(&again), ids(&loaded), "Laden verbraucht keine IDs zusätzlich");
}

#[test]
fn stand_ohne_feld_startet_mit_dem_ersten_bestand() {
    let data = data();
    let mut isl = island(&data);
    recruit_all(&mut isl);
    let mut raw: serde_json::Value = serde_json::from_str(&save_json(&isl, "jetzt")).expect("JSON");
    for stage in raw["stages"].as_array_mut().expect("Stufen") {
        stage.as_object_mut().expect("Stufe").remove("vagrants");
    }

    let loaded = load_island(&data, &raw.to_string());

    assert_eq!(waiting_per_stage(&loaded), vec![2, 0]);
}

fn wild_places(w: &World) -> Vec<(f64, f64)> {
    w.troops
        .iter()
        .filter(|t| t.is_wild())
        .map(|t| (t.x, t.anchor_x))
        .collect()
}

/// B-1587: In keiner Welt kommt über den Tag jemand nach, erst am Morgen sind es wieder zwei.
#[test]
fn jede_welt_schickt_zwei_landstreicher_am_tag() {
    let data = data();
    let rules = test_rules(&data);
    let dir = Source::Dir(std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../data"));
    let lookup = |id: &str| load_world(&dir, id, &data, &rules);
    for id in ["standard", "britannien", "nil", "sengoku"] {
        let world = lookup(id).expect("Welt");
        let world = resolve_world(&world, &dir, &data, &rules, &lookup).expect("Werte");
        let v = world.values.expect("Wertesatz");
        let mut w = World {
            vals: Some(v.clone()),
            camps: vec![Camp::default()],
            ..World::default()
        };
        spawn_vagrant(&mut w, 0.0, 0.0);
        step_camps(&mut w, &v, v.economy.recruit_camp.respawn_seconds + 1.0);
        assert_eq!(waiting(&w), 1, "{id}: kein Nachwuchs nach Zeit");
        crate::unit::arrivals::arrive_at_dawn(&mut w, &v);
        assert_eq!(waiting(&w), 2, "{id}: am Morgen");
    }
}
