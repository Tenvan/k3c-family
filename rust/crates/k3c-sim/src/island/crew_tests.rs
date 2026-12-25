//! B-1392: Handwerker gehen von selbst über die Treppen dorthin, wo Arbeit wartet; oben bleibt genug, niemand pendelt.

use super::super::testutil::*;
use super::super::{Island, add_island_player, step_island};
use super::{MOVE_DOWN, REST_SECONDS, stairs_of};
use crate::state::{Troop, World};

const STONE: &str = "rock";

/// Insel mit den Tiefen 0 bis `deepest`: alle Treppen stehen, nichts ist markiert, keine Leute außer den angegebenen
/// Handwerkern je Stufe; je ein König in den Stufen 1 und 2, soweit es sie gibt.
fn island(crafts: &[usize]) -> Island {
    let depths: Vec<i64> = (0..crafts.len() as i64).collect();
    let mut isl = must_island(&test_data(), "leute", &depths);
    for (w, n) in isl.stages.iter_mut().zip(crafts) {
        w.troops.clear();
        w.drops.clear();
        w.camps.clear();
        w.cycle_speed = 1.0; // lange Tage: Nacht nur dort, wo eine Probe sie setzt
        w.nodes.iter_mut().for_each(|n| n.marked = false);
        for s in w.sites.iter_mut().filter(|s| s.kind.starts_with("stairs")) {
            s.state = "built".into();
            (s.hp, s.max_hp) = (200.0, 200.0);
        }
        (0..*n).for_each(|_| worker(w, true, ""));
    }
    for stage in 1..isl.stages.len().min(3) {
        add_island_player(&mut isl, stage);
    }
    isl.sync_stock();
    isl
}

fn worker(w: &mut World, hammer: bool, profession: &str) {
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "citizen".into(),
        x: w.hub_x,
        hp: 40.0,
        max_hp: 40.0,
        anchor_x: w.hub_x,
        target_x: w.hub_x,
        hammer,
        profession: profession.into(),
        ..Troop::default()
    });
}

/// Markiert die `n` Knoten der Art `kind`, die der Burg am nächsten stehen.
fn mark(w: &mut World, kind: &str, n: usize) {
    let hub = w.hub_x;
    let mut near: Vec<usize> = (0..w.nodes.len()).filter(|&i| w.nodes[i].kind == kind).collect();
    near.sort_by(|a, b| (w.nodes[*a].x - hub).abs().total_cmp(&(w.nodes[*b].x - hub).abs()));
    assert!(near.len() >= n, "{} {kind} in Tiefe {}", near.len(), w.biome.depth);
    near.truncate(n);
    near.into_iter().for_each(|i| w.nodes[i].marked = true);
}

fn people(isl: &Island) -> Vec<usize> {
    isl.stages
        .iter()
        .map(|w| w.troops.iter().filter(|t| t.serving()).count())
        .collect()
}

fn working(w: &World) -> usize {
    let busy = |t: &&Troop| {
        t.job
            .as_ref()
            .is_some_and(|j| matches!(j.r#type.as_str(), "gather" | "carry" | "build"))
    };
    w.troops.iter().filter(busy).count()
}

fn moving(isl: &Island) -> usize {
    let jobs = isl.stages.iter().flat_map(|w| &w.troops).filter_map(|t| t.job.as_ref());
    jobs.filter(|j| j.r#type != "ascend" && stairs_of(&j.r#type).is_some())
        .count()
}

/// Rechnet `seconds` Sekunden Takt für Takt und zählt, wie oft jemand unterwegs die Stufe gewechselt hat.
fn run(isl: &mut Island, seconds: f64) -> usize {
    let data = test_data();
    let mut moves = 0;
    for _ in 0..(seconds / DT) as usize {
        step_island(isl, &[], &data.difficulty, DT);
        moves += isl
            .stages
            .iter()
            .map(|w| count(&w.events, "stairsArrive"))
            .sum::<usize>();
    }
    moves
}

/// AC-02: Zwei Ebenen mit markierter Arbeit und je einem König darin: Die freien Handwerker der Oberfläche verteilen sich
/// auf beide und bauen dort ab; oben bleibt der letzte.
#[test]
fn freie_handwerker_verteilen_sich_auf_zwei_ebenen() {
    let mut isl = island(&[5, 0, 0]);
    mark(&mut isl.stages[1], STONE, 4);
    mark(&mut isl.stages[2], STONE, 4);
    let before: Vec<usize> = isl.stages.iter().map(|w| w.nodes.len()).collect();
    let mut both = false;
    for _ in 0..60 {
        run(&mut isl, 1.0);
        both |= working(&isl.stages[1]) == 2 && working(&isl.stages[2]) == 2;
    }
    assert!(both, "in beiden Ebenen arbeiten zwei: {:?}", people(&isl));
    assert_eq!(people(&isl), [1, 2, 2]);
    for i in [1, 2] {
        assert!(isl.stages[i].nodes.len() < before[i], "Stufe {i}: etwas ist abgebaut");
    }
}

/// Beispiel des Tickets: zwei Stellen in der Höhle, zwei freie Handwerker gehen, ein dritter wird nicht gebraucht.
#[test]
fn es_gehen_nur_so_viele_wie_arbeit_wartet() {
    let mut isl = island(&[4, 0]);
    mark(&mut isl.stages[1], STONE, 2);
    assert_eq!(run(&mut isl, 40.0), 2);
    assert_eq!(people(&isl), [2, 2]);
}

/// Oben bleiben so viele freie Leute, wie dort Arbeit wartet; ein bezahlter Bauplatz unten zählt als Arbeit.
#[test]
fn oben_bleibt_genug_fuer_die_eigene_arbeit() {
    let mut isl = island(&[4, 0]);
    mark(&mut isl.stages[0], "tree", 3);
    let w = &mut isl.stages[1];
    let wall = w.sites.iter_mut().find(|s| s.kind == "wall").expect("Mauer");
    wall.state = "waitingWorker".into();
    let x = wall.x;
    mark(w, STONE, 5);
    run(&mut isl, 1.5);
    assert_eq!(working(&isl.stages[0]), 3, "drei fällen oben");
    assert_eq!(moving(&isl), 1, "nur der vierte geht");
    for _ in 0..120 {
        run(&mut isl, 1.0);
        if isl.stages[1].sites.iter().any(|s| s.x == x && s.state == "built") {
            return;
        }
    }
    panic!("die Mauer unten steht nicht: {:?}", people(&isl));
}

/// Der Bergmann (ohne Gürtel) geht zuerst, Bürger ohne Gürtel und Beruf gehen nie: Sie können unten nichts abbauen.
#[test]
fn bergleute_gehen_zuerst_buerger_ohne_guertel_nie() {
    let mut isl = island(&[2, 0]);
    worker(&mut isl.stages[0], false, "miner");
    worker(&mut isl.stages[0], false, "");
    mark(&mut isl.stages[1], STONE, 1);
    run(&mut isl, 30.0);
    let down: Vec<&str> = isl.stages[1].troops.iter().map(|t| t.profession.as_str()).collect();
    assert_eq!(down, ["miner"]);
    assert_eq!(people(&isl)[0], 3);
}

/// Ohne gebaute Treppe geht niemand nach unten; die Lücke in der Mitte sperrt auch die Ebene darunter.
#[test]
fn ohne_treppe_geht_niemand() {
    for gap in [0, 1] {
        let mut isl = island(&[4, 0, 0]);
        for s in isl.stages[gap].sites.iter_mut().filter(|s| s.kind == "stairsDown") {
            s.state = "unpaid".into();
        }
        mark(&mut isl.stages[2], STONE, 4);
        run(&mut isl, 30.0);
        assert_eq!(people(&isl), [4, 0, 0], "Lücke unter Stufe {gap}");
    }
}

/// Nachts geht niemand los, und wer unterwegs ist, kehrt um; am Ausgang mit Gegnern wartet er, bis der Weg frei ist.
#[test]
fn bei_nacht_und_gefahr_wartet_er() {
    let mut isl = island(&[2, 0]);
    mark(&mut isl.stages[1], STONE, 1);
    let exit = super::super::errand::built_stairs(&isl.stages[1], "stairsUp").expect("Treppe");
    let guard = crate::enemies::testutil::spawn(&mut isl.stages[1], "goblin", exit);
    isl.stages[1].enemies[guard].guard = true;
    isl.stages[1].enemies[guard].home_x = exit;
    // der Auftrag steht schon, als der Gegner am Ausgang erscheint
    isl.stages[0].troops[0].job = Some(crate::state::Job {
        r#type: MOVE_DOWN.into(),
        site_id: 1,
        ..Default::default()
    });
    run(&mut isl, 8.0);
    assert_eq!(people(&isl), [2, 0], "er wartet oben an der Treppe");
    isl.stages[1].enemies.clear();
    run(&mut isl, 2.0);
    assert_eq!(people(&isl), [1, 1], "der Weg ist frei");
    let mut night = island(&[3, 0]);
    mark(&mut night.stages[1], STONE, 2);
    let cycle = &crate::world::base::base().expect("Daten").day_night;
    let at = |t: &f64| crate::world::cycle::cycle_at(cycle, *t).phase == "night";
    let start = (0..2000).map(f64::from).find(at).expect("Nacht") + 2.0;
    night.stages.iter_mut().for_each(|w| w.time = start / w.cycle_speed);
    run(&mut night, 5.0);
    assert_eq!((people(&night), moving(&night)), (vec![3, 0], 0));
}

/// Kein Pendeln: Wer unten nichts mehr zu tun hat, bleibt, solange es auch oben nichts gibt; wartet oben Arbeit, geht er
/// erst nach der Ruhezeit. Der letzte Handwerker einer Stufe bleibt dort.
#[test]
fn rueckweg_erst_nach_der_ruhezeit_und_nur_mit_arbeit() {
    let mut isl = island(&[1, 3]);
    assert_eq!(run(&mut isl, REST_SECONDS * 2.0), 0, "nirgends Arbeit: alle bleiben");
    let mut isl = island(&[3, 0]);
    mark(&mut isl.stages[1], STONE, 2);
    assert_eq!(run(&mut isl, 12.0), 2, "zwei gehen hinunter");
    mark(&mut isl.stages[0], "tree", 40);
    isl.stages[1].nodes.iter_mut().for_each(|n| n.marked = false);
    isl.stages[1].troops.iter_mut().for_each(|t| t.job = None);
    assert_eq!(run(&mut isl, REST_SECONDS - 10.0), 0, "noch keine Ruhezeit vorbei");
    assert_eq!(run(&mut isl, 40.0), 1, "einer geht hinauf, der letzte bleibt");
    assert_eq!(people(&isl), [2, 1]);
}

/// Fällt die Burg der tiefen Ebene, sind ihre Leute weg; sobald dort wieder Arbeit wartet, kommen neue von oben.
#[test]
fn nach_dem_fall_der_tiefen_burg_kommen_wieder_leute() {
    let mut isl = island(&[3, 2]);
    crate::world::castle_losses(&mut isl.stages[1]);
    assert_eq!(people(&isl), [3, 0]);
    let w = &mut isl.stages[1];
    w.sites.iter_mut().find(|s| s.kind == "tower").expect("Turm").state = "waitingWorker".into();
    run(&mut isl, 40.0);
    assert_eq!(people(&isl), [2, 1]);
}

/// Speichern mitten auf dem Weg: Der Auftrag ist flüchtig, nach dem Laden geht derselbe Handwerker neu los.
#[test]
fn speichern_auf_dem_weg_nach_unten() {
    let data = test_data();
    let mut isl = island(&[2, 0]);
    mark(&mut isl.stages[1], STONE, 1);
    run(&mut isl, 1.5);
    assert_eq!(moving(&isl), 1, "einer ist unterwegs");
    let mut back = load_island(&data, &save_json(&isl, "2026-12-25T00:00:00Z"));
    assert_eq!((people(&back), moving(&back)), (vec![2, 0], 0));
    run(&mut back, 20.0);
    assert_eq!(people(&back), [1, 1]);
}

/// Gleiche Eingabe, gleicher Ablauf; ohne native Regeln wechselt niemand die Stufe.
#[test]
fn verteilung_ist_deterministisch_und_nur_nativ() {
    let snap = |isl: &Island| -> Vec<(i64, f64)> {
        isl.stages
            .iter()
            .flat_map(|w| w.troops.iter().map(|t| (t.id, t.x)))
            .collect()
    };
    let build = || {
        let mut isl = island(&[5, 1, 1]);
        mark(&mut isl.stages[1], STONE, 3);
        mark(&mut isl.stages[2], STONE, 3);
        isl
    };
    let (mut a, mut b) = (build(), build());
    run(&mut a, 30.0);
    run(&mut b, 30.0);
    assert_eq!(snap(&a), snap(&b));
    let mut go = build();
    for w in &mut go.stages {
        let mut v = (*crate::world::vals(w)).clone();
        v.native_rules = false;
        w.vals = Some(std::sync::Arc::new(v));
    }
    assert_eq!(run(&mut go, 20.0), 0);
}
