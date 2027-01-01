//! B-1431: Ninja-Dojo, Hinterhalt und Rückweg, je mit zwei Königen.

use std::sync::Arc;

use super::super::spot_testutil::*;
use super::*;
use crate::enemies::testutil::{DT, built_site, count_events, spawn};
use crate::island::house_testutil::{WORLDS, game_island, game_world, house};
use crate::island::houses::missing_houses;
use crate::island::testutil::{load_into, on_stage, save_json};
use crate::state::ResourceNode;
use crate::world::base::base;
use crate::world::cycle::cycle_phases;
use crate::world::values_room::default_values;

const WALL: f64 = 20.0;

/// Nacht im Hof, auf jeder Seite Bäume im Abstand `trees` vor der Mauer und `n` Ninjas am Hub.
fn night(n: usize, trees: &[f64]) -> (World, [Vec<i64>; 2]) {
    let mut w = yard("groups", WALL);
    let mut v = (*vals(&w)).clone();
    v.ambush = default_values().ambush.clone();
    w.vals = Some(Arc::new(v));
    for side in [-1.0, 1.0] {
        trees.iter().for_each(|d| tree(&mut w, side * (WALL + d)));
    }
    let ids = [-1.0, 1.0].map(|side| crowd(&mut w, NINJA, n, side));
    set_phase(&mut w, 2);
    (w, ids)
}

fn tree(w: &mut World, d: f64) {
    let (id, x) = (w.new_id(), w.hub_x + d);
    let kind = "tree".into();
    w.nodes.push(ResourceNode {
        id,
        kind,
        x,
        ..ResourceNode::default()
    });
}

/// Stellt die Uhr kurz hinter den Anfang der Phase `i` (0 Tag, 2 Nacht).
fn set_phase(w: &mut World, i: usize) {
    let (phases, _) = cycle_phases(&base().expect("Basis").day_night);
    w.cycle_speed = 1.0;
    w.time = phases[i].start + 1.0;
    w.cycle.phase = phases[i].name.into();
}

fn hidden(w: &World, ids: &[i64]) -> usize {
    ids.iter().filter(|id| w.troop(**id).expect("Ninja").hidden).count()
}

/// Abstand vor der Mauer, negativ dahinter.
fn before(w: &World, id: i64) -> f64 {
    (x_of(w, id) - w.hub_x).abs() - WALL
}

/// AC-01: Nur Sengoku hat das Dojo, ab seiner Hub-Stufe steht es, auch wenn zwei Könige spielen.
#[test]
fn das_dojo_gibt_es_nur_in_sengoku() {
    for id in WORLDS {
        let (data, world) = game_world(id);
        let mut isl = game_island(&data, &world, "dojo");
        for si in 0..isl.stages.len() {
            let w = &mut isl.stages[si];
            w.hub_level = 5;
            for x in [70.0, 90.0] {
                crate::island::house_testutil::wall_at(w, -1.0, x);
                crate::island::house_testutil::wall_at(w, 1.0, x);
            }
            crate::island::house_move::settle(w);
            let there = house(w, DOJO, -1.0).is_some_and(|s| s.state == "built");
            assert_eq!(
                there,
                id == "sengoku" && si == 0,
                "{id} Stufe {si}: {:?}",
                missing_houses(w)
            );
        }
    }
}

/// Ein Hof am Tag mit Dojo und `katanas` im Regal; liefert den Index des Dojos.
fn dojo(katanas: i64) -> (World, usize) {
    let mut w = yard("groups", WALL);
    set_phase(&mut w, 0);
    let x = w.hub_x + 8.0;
    let si = built_site(&mut w, DOJO, x);
    w.sites[si].swords = katanas;
    (w, si)
}

fn ninjas(w: &World) -> usize {
    w.troops.iter().filter(|t| t.kind == NINJA).count()
}

/// AC-01: Zwei Könige zahlen, das Dojo zieht Holz ab und schmiedet, ein Krieger holt das Katana und wird Ninja.
#[test]
fn ein_krieger_mit_katana_wird_ninja() {
    let (mut w, si) = dojo(0);
    let x = w.sites[si].x;
    let (v, cost) = (vals(&w), vals(&w).troops[NINJA].cost.clone());
    assert!(cost.gold > 1 && cost.wood > 0, "Gold und Holz");
    w.stock.wood = cost.wood;
    for i in 0..cost.gold {
        assert_eq!(super::super::warrior::sword_at(&w, &v, None, x, true), Some(si));
        super::super::warrior::pay_sword(&mut w, &v, None, (i % 2) as usize, si);
    }
    let id = crowd(&mut w, "warrior", 1, 1.0)[0];
    run(&mut w, 5.0);
    assert_eq!((w.stock.wood, w.sites[si].swords), (0, 0), "in Arbeit");
    assert_eq!(w.troop(id).expect("Krieger").kind, "warrior");
    run(&mut w, 15.0);
    assert_eq!(w.troop(id).expect("Ninja").kind, NINJA);
}

/// AC-01: Nur Krieger da: Aus drei Katanas werden drei Ninjas, nie laufen mehr los, als Katanas da sind. Ihre Schwerter
/// füllen das Regal der Schmiede, das letzte verfällt.
#[test]
fn drei_katanas_machen_drei_krieger_zu_ninjas() {
    let (mut w, si) = dojo(3);
    let x = w.hub_x - 8.0;
    let smithy = built_site(&mut w, "smithy", x);
    let rack = sword_rack(&vals(&w), "smithy");
    w.sites[smithy].swords = rack - 2;
    crowd(&mut w, "warrior", 3, -1.0);
    crowd(&mut w, "warrior", 3, 1.0);
    for _ in 0..(20.0 / DT) as usize {
        run(&mut w, DT);
        let going = w.troops.iter().filter(|t| katana_job(t).is_some()).count() as i64;
        assert!(going <= w.sites[si].swords, "{going} unterwegs");
    }
    assert_eq!((ninjas(&w), w.troops.len()), (3, 6));
    assert_eq!((w.sites[si].swords, w.sites[smithy].swords), (0, rack));
}

/// AC-01: Bürger holen kein Katana, weder aus dem Regal noch vom Boden; ein Krieger hebt es auf.
#[test]
fn buerger_holen_kein_katana() {
    let (mut w, si) = dojo(1);
    let (id, x) = (w.new_id(), w.hub_x + 5.0);
    let kind = NINJA.into();
    w.drops.push(crate::state::ItemDrop {
        id,
        kind,
        x,
        work_site: 0,
    });
    citizens(&mut w, 3, false);
    run(&mut w, 20.0);
    assert_eq!((ninjas(&w), w.sites[si].swords, w.drops.len()), (0, 1, 1));
    crowd(&mut w, "warrior", 2, 1.0);
    run(&mut w, 20.0);
    assert_eq!((ninjas(&w), w.sites[si].swords, w.drops.len()), (2, 0, 0));
}

/// AC-01: Wer gebunden ist, geht nicht: Gruppe, Führer, Schild, Angriff, Held; ebenso niemand nachts oder bei einem Feind.
#[test]
fn nur_freie_krieger_holen_ein_katana() {
    type Bind = fn(&mut Troop);
    let binds: [Bind; 6] = [
        |t| t.group = 77,
        |t| t.leader = true,
        |t| t.shield_fetch = true,
        |t| t.attacking = true,
        |t| t.sortie = 1.0,
        |t| t.hero = "roundTable".into(),
    ];
    let sent = |w: &mut World| {
        let v = vals(w);
        call_warrior(w, &v, None);
        w.troops.iter().any(|t| katana_job(t).is_some())
    };
    let one = || {
        let (mut w, _) = dojo(1);
        crowd(&mut w, "warrior", 1, 1.0);
        w
    };
    assert!(sent(&mut one()));
    for (i, bind) in binds.iter().enumerate() {
        let mut w = one();
        bind(&mut w.troops[0]);
        assert!(!sent(&mut w), "Bindung {i}");
    }
    let mut w = one();
    set_phase(&mut w, 2);
    assert!(!sent(&mut w), "nachts");
    let mut w = one();
    let x = w.troops[0].x + 3.0;
    dummy(&mut w, x);
    assert!(!sent(&mut w), "Feind in der Nähe");
}

/// AC-02: Der Gegner läuft am Versteck vorbei, ohne ihn zu bemerken; der erste Schlag trifft härter und von hinten, danach
/// verschwindet der Ninja im nächsten Versteck. Auf beiden Seiten zugleich.
#[test]
fn hinterhalt_und_zurueck_ins_naechste_versteck() {
    let (mut w, ids) = night(1, &[8.0, 10.0]);
    run(&mut w, 15.0);
    let ids = ids.concat();
    assert_eq!(hidden(&w, &ids), 2);
    let foes = [-1.0, 1.0].map(|side| {
        let x = w.hub_x + side * (WALL + 14.0);
        let id = dummy(&mut w, x);
        let e = w.enemies.iter_mut().find(|e| e.id == id).expect("Gegner");
        (e.speed, e.damage, e.range) = (3.0, 1.0, 1.0);
        id
    });
    let (v, old) = (vals(&w), xs(&w, &ids));
    let damage = v.troops[NINJA].damage;
    let mut first = None;
    for _ in 0..(6.0 / DT) as usize {
        run(&mut w, DT);
        if hurt(&w, foes[1]) > 0.0 && first.is_none() {
            first = Some(hurt(&w, foes[1]));
            let e = foe(&w, foes[1]).expect("Gegner");
            assert!(e.x <= old[1] + 0.2, "erst wenn er vorbei ist");
            assert_eq!(hidden(&w, &ids[1..]), 0, "der Schlag verrät ihn");
            assert!(count_events(&w, "ambush") > 0);
        }
        if first.is_none() {
            assert_eq!(w.troop(ids[1]).expect("Ninja").hp, 1e9, "unbemerkt");
        }
    }
    assert_eq!(first, Some(damage * v.ambush.strike_factor));
    assert!(hurt(&w, foes[0]) >= damage * v.ambush.strike_factor);
    w.enemies.clear();
    run(&mut w, 5.0);
    assert_eq!(hidden(&w, &ids), 2, "wieder versteckt");
    for (id, old) in ids.iter().zip(old) {
        assert!((x_of(&w, *id) - old).abs() > 1.0, "im anderen Versteck");
    }
}

/// AC-02: Gegner wählen den Versteckten nicht, ein Flächenschlag trifft ihn trotzdem.
#[test]
fn flaechenschlaege_treffen_auch_im_versteck() {
    let (mut w, [_, right]) = night(1, &[8.0]);
    run(&mut w, 15.0);
    let x = x_of(&w, right[0]);
    let ei = spawn(&mut w, "goblin", x + 0.5);
    let v = vals(&w);
    let target = |w: &World| crate::enemies::target::choose_target(w, &v, ei, -1.0, None).map(|t| t.id);
    assert_eq!(target(&w), None);
    w.troops.iter_mut().for_each(|t| t.hidden = false);
    assert_eq!(target(&w), Some(right[0]), "sichtbar wäre er das Ziel");
    w.troops.iter_mut().for_each(|t| t.hidden = true);
    let hit = crate::enemies::traits::aoe_targets(&w, &vals(&w), x, 2.0);
    assert!(hit.iter().any(|t| t.id == right[0]));
}

/// AC-03: Ein Baum je Seite für drei Ninjas: einer versteckt sich, die anderen stehen einzeln hinter der Mauer. Fällt der
/// Baum, geht auch er hinein; ein Busch genügt als neues Versteck.
#[test]
fn ohne_versteck_hinter_der_mauer_und_nie_zwei_zusammen() {
    let (mut w, ids) = night(3, &[8.0, 8.3]);
    run(&mut w, 15.0);
    for side in &ids {
        assert_eq!(hidden(&w, side), 1, "zwei Bäume dicht beieinander sind ein Versteck");
        assert_eq!(side.iter().filter(|id| before(&w, **id) < 0.0).count(), 2);
        apart(xs(&w, side), MIN);
    }
    w.nodes.clear();
    run(&mut w, 15.0);
    let all = ids.concat();
    assert_eq!(hidden(&w, &all), 0);
    assert!(all.iter().all(|id| before(&w, *id) < 0.0));
    let x = w.hub_x + WALL + 6.0;
    let kind = "bush".into();
    w.level.entities.push(k3c_level::types::Entity {
        kind,
        x,
        ..Default::default()
    });
    run(&mut w, 15.0);
    assert_eq!((hidden(&w, &ids[0]), hidden(&w, &ids[1])), (0, 1));
}

/// AC-02, AC-03: Verletzte und alle am Tag bleiben hinter der Mauer.
#[test]
fn verletzt_und_am_tag_hinter_der_mauer() {
    let (mut w, [left, right]) = night(1, &[8.0]);
    run(&mut w, 15.0);
    w.troops.iter_mut().find(|t| t.id == left[0]).expect("Ninja").hp = 0.4e9;
    run(&mut w, 15.0);
    assert!(before(&w, left[0]) < 0.0 && before(&w, right[0]) > 0.0);
    set_phase(&mut w, 0);
    run(&mut w, 15.0);
    assert!(before(&w, right[0]) < 0.0 && hidden(&w, &right) == 0);
}

/// Der Spielstand bringt Ninja, Katana und Versteck zurück.
#[test]
fn der_spielstand_behaelt_das_versteck() {
    let (data, world) = game_world("sengoku");
    let mut isl = game_island(&data, &world, "ninja");
    let w = &mut isl.stages[0];
    w.troops.clear();
    let wall = crate::island::house_testutil::plots(w, "wall", 1.0)[0];
    crate::island::house_testutil::build(w, wall);
    let (x, hub) = (w.site(wall).expect("Mauer").x + 8.0, w.hub_x);
    tree(w, x - hub);
    let ti = super::super::spawn_vagrant(w, hub, x);
    super::super::jobs::make_fighter(w, ti, NINJA);
    w.troops[ti].anchor_x = hub + 1.0;
    let saved = save_json(&isl, "2026-12-30T00:00:00Z");
    let mut isl = load_into(&data, &saved, world).expect("laden");
    isl.stages[0].cycle.phase = "night".into();
    on_stage(&mut isl, &data, 0, |w, r| {
        let v = vals(w);
        super::super::step_troops(w, &v, Some(r), DT);
    });
    let t = isl.stages[0].troops.iter().find(|t| t.kind == NINJA).expect("Ninja");
    assert!(t.hidden && (t.x - x).abs() < 0.3, "{} {x}", t.x);
}
