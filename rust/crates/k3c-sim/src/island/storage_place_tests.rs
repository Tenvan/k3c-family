//! B-1391: Auf jeder Seite steht ein Lager hinter der äußersten gebauten Mauer; der Ort folgt den Mauern, Stufe und HP
//! bleiben am Gebäude, Handwerker liefern im Lager ihrer Seite ab.

use std::path::PathBuf;

use k3c_data::Source;
use k3c_level::rules::Rules;

use super::*;
use crate::island::storage::{capacity, deposit_point};
use crate::island::testutil::*;
use crate::island::{add_island_player, create_island_in, load_world, step_island};
use crate::state::mount_view::MountGate;
use crate::state::{Job, Troop};
use crate::world::values_room::resolve_world;

const WORLDS: [&str; 4] = ["standard", "britannien", "sengoku", "nil"];

fn out(w: &World, side: f64, x: f64) -> f64 {
    (x - w.hub_x) * side
}

/// Die Mauer-Plätze der Seite, von innen nach außen.
pub(super) fn walls(w: &World, side: f64) -> Vec<usize> {
    let mut v: Vec<usize> = (0..w.sites.len())
        .filter(|&i| w.sites[i].kind == "wall" && !w.sites[i].ruin && out(w, side, w.sites[i].x) > 0.0)
        .collect();
    v.sort_by(|a, b| out(w, side, w.sites[*a].x).total_cmp(&out(w, side, w.sites[*b].x)));
    v
}

pub(super) fn build(w: &mut World, si: usize) {
    let s = &mut w.sites[si];
    s.state = "built".into();
    (s.hp, s.max_hp) = (200.0, 200.0);
}

/// Abstand des Lagers der Seite von der Burg.
pub(super) fn at(w: &World, side: f64) -> f64 {
    let si = storage_on(w, side).expect("Lager der Seite");
    out(w, side, w.sites[si].x)
}

/// Das äußerste andere Gebäude (ohne Mauer, Turm, Treppe) innerhalb von `wall`.
fn last_building(w: &World, side: f64, wall: f64) -> f64 {
    let sites = w.sites.iter().filter(|s| {
        !matches!(
            s.kind.as_str(),
            "wall" | "tower" | "storage" | "stairsUp" | "stairsDown"
        ) || (s.kind == KIND && s.ruin)
    });
    sites
        .map(|s| out(w, side, s.x))
        .filter(|d| *d < wall)
        .fold(0.0, f64::max)
}

/// Eine Insel mit drei Stufen, je ein König in Stufe 1 und 2, ohne Leute und mit langen Tagen.
pub(super) fn island() -> Island {
    let mut isl = must_island(&test_data(), "lager", &[0, 1, 2]);
    for w in &mut isl.stages {
        w.troops.clear();
        w.drops.clear();
        w.camps.clear();
        w.cycle_speed = 1.0;
        w.nodes.iter_mut().for_each(|n| n.marked = false);
    }
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 1);
    isl
}

fn steps(isl: &mut Island, seconds: f64) {
    let data = test_data();
    for _ in 0..(seconds / DT) as usize {
        step_island(isl, &[], &data.difficulty, DT);
    }
}

pub(super) fn worker(w: &mut World, x: f64, job: Job) -> usize {
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "citizen".into(),
        x,
        hp: 40.0,
        max_hp: 40.0,
        anchor_x: x,
        target_x: x,
        hammer: true,
        job: Some(job),
        ..Troop::default()
    });
    w.troops.len() - 1
}

fn load(amount: i64) -> Job {
    Job {
        r#type: "carry".into(),
        resource: "wood".into(),
        amount,
        ..Job::default()
    }
}

/// B-1391/AC-01: In jeder Welt und Tiefe steht das Lager beider Seiten burgseitig der äußersten gebauten Mauer, ohne ein
/// anderes Gebäude dazwischen; nur wo zwischen Gebäude und Mauer kein Platz für zwei Zahlabstände ist, steht es davor.
#[test]
fn auf_beiden_seiten_hinter_der_aeussersten_mauer() {
    let src = Source::Dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data"));
    let data = k3c_data::load_game(&src).expect("Daten");
    let rules = Rules::from_data(&data, &src.read("hub.json").expect("hub.json")).expect("Regeln");
    let (mut seen, mut squeezed) = (0, 0);
    for id in WORLDS {
        // wie der Raum des Spiels: Daten aus `load_game`, Wertesatz über `resolve_world`
        let lookup = |parent: &str| load_world(&src, parent, &data, &rules);
        let world = resolve_world(&lookup(id).expect(id), &src, &data, &rules, &lookup).expect(id);
        let first = &world.islands[0];
        for seed in ["a", "b", "c", "d", "e", "f"] {
            let opts = first.create_options(&data.biomes);
            let mut isl = create_island_in(&data, &world, seed, &first.depths, 1.0, opts).expect(id);
            for w in &mut isl.stages {
                assert_eq!(
                    w.sites.iter().filter(|s| s.kind == KIND && !s.ruin).count(),
                    2,
                    "{id} {seed}"
                );
                for side in SIDES {
                    let ws = walls(w, side);
                    assert!(
                        crate::world::lines::site_cleared(w, w.sites[ws[0]].x),
                        "innerste Mauer sofort baubar"
                    );
                    let innermost = out(w, side, w.sites[ws[0]].x);
                    let label = format!("{id} {seed} Tiefe {} Seite {side}", w.biome.depth);
                    let free = at(w, side);
                    assert!(
                        free < innermost && free > last_building(w, side, innermost),
                        "{label}: ohne Mauer {free}"
                    );
                    for wi in ws {
                        build(w, wi);
                        settle(w);
                        let (d, wall) = (at(w, side), out(w, side, w.sites[wi].x));
                        assert!(d <= wall - 4.0 && d > 12.0, "{label}: Lager {d}, Mauer {wall}");
                        let near = |s: &crate::state::Site| s.kind != KIND && (out(w, side, s.x) - d).abs() < 4.0 - EPS;
                        assert!(!w.sites.iter().any(near), "{label}: Zahlziel näher als 4 Units an {d}");
                        let last = last_building(w, side, wall);
                        seen += 1;
                        squeezed += usize::from(d <= last);
                        assert!(
                            d > last || wall - last < 20.0,
                            "{label}: Gebäude {last} vor Lager {d}, Mauer {wall}"
                        );
                    }
                }
            }
        }
    }
    assert!(seen > 2000 && squeezed * 200 < seen, "{squeezed} von {seen} ohne Lücke");
}

/// B-1391/AC-02: Eine neue äußere Mauer zieht das Lager nach außen, ihr Verlust wieder nach innen; Stufe, HP und Kennung
/// bleiben, die andere Seite und die andere Ebene merken nichts.
#[test]
fn neue_und_verlorene_mauer_ziehen_das_lager_nach() {
    let mut isl = island();
    for stage in [0, 1] {
        for side in SIDES {
            let w = &mut isl.stages[stage];
            let (ws, si) = (walls(w, side), storage_on(w, side).expect("Lager"));
            build(w, si);
            (w.sites[si].level, w.sites[si].hp, w.sites[si].max_hp) = (3, 555.0, 700.0);
            build(w, ws[0]);
            let id = w.sites[si].id;
            steps(&mut isl, 1.1);
            let (inner, other) = (at(&isl.stages[stage], side), isl.stages[1 - stage].sites.clone());
            let outer = *ws.last().expect("Mauern");
            build(&mut isl.stages[stage], outer);
            steps(&mut isl, 1.1);
            let far = at(&isl.stages[stage], side);
            assert!(far > inner + 20.0, "{inner} → {far}");
            isl.stages[stage].sites[outer].state = "unpaid".into();
            steps(&mut isl, 1.1);
            let w = &isl.stages[stage];
            assert_eq!(at(w, side), inner, "zurück hinter die nächste stehende Mauer");
            let s = &w.sites[storage_on(w, side).expect("Lager")];
            assert_eq!((s.id, s.level, s.hp, s.max_hp), (id, 3, 555.0, 700.0));
            assert_eq!(isl.stages[1 - stage].sites.len(), other.len());
            for (a, b) in isl.stages[1 - stage].sites.iter().zip(&other) {
                assert_eq!(a.x, b.x, "{} der anderen Ebene", a.kind);
            }
        }
    }
}

/// B-1391/AC-02: Wer gerade am Lager baut, bekommt es nicht weggezogen; danach zieht es um.
#[test]
fn erst_nach_dem_bau_zieht_es_um() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    let (ws, si) = (walls(w, 1.0), storage_on(w, 1.0).expect("Lager"));
    let (x, before, id) = (w.sites[si].x, at(w, 1.0), w.sites[si].id);
    let job = |x: &str| Job {
        r#type: x.into(),
        site_id: id,
        ..Job::default()
    };
    let outer = *ws.last().expect("Mauern");
    for kind in ["build", "repair"] {
        let ti = worker(w, x, job(kind));
        build(w, outer);
        settle(w);
        assert_eq!(at(w, 1.0), before, "{kind}: bleibt");
        w.troops[ti].x = x - 5.0; // noch unterwegs: Er geht zum neuen Ort
        settle(w);
        assert!(at(w, 1.0) > before, "{kind}: zieht um");
        w.troops.clear();
        w.sites[outer].state = "unpaid".into();
        settle(w);
        assert_eq!(at(w, 1.0), before);
    }
}

/// B-1391/AC-03: Handwerker legen im Lager ihrer Seite ab, nicht an der Burg, zwei Könige in zwei Ebenen; jedes Lager
/// zählt einzeln für das Fassungsvermögen.
#[test]
fn handwerker_liefern_im_lager_ihrer_seite() {
    let mut isl = island();
    let data = test_data();
    let empty = on_stage(&mut isl, &data, 0, |w, r| capacity(w, &vals(w), Some(r))).expect("Insel");
    for stage in [0, 1] {
        let w = &mut isl.stages[stage];
        for side in SIDES {
            let (ws, si) = (walls(w, side), storage_on(w, side).expect("Lager"));
            build(w, ws[0]);
            build(w, si);
            let x = w.sites[si].x;
            let outside = w.sites[ws[0]].x + side * 4.0;
            assert_eq!(deposit_point(w, outside), x, "Seite {side}");
            worker(w, outside, load(5));
        }
    }
    let full = on_stage(&mut isl, &data, 0, |w, r| capacity(w, &vals(w), Some(r))).expect("Insel");
    assert_eq!(
        full - empty,
        4 * vals(&isl.stages[0]).economy.storage.per_storage,
        "vier Lager einzeln"
    );
    let wood = isl.stock.wood;
    for _ in 0..400 {
        step_island(&mut isl, &[], &data.difficulty, DT);
        for w in &isl.stages[..2] {
            for t in w
                .troops
                .iter()
                .filter(|t| t.job.as_ref().is_some_and(|j| j.r#type == "carry"))
            {
                assert!(
                    (t.x - w.hub_x).abs() > 31.0,
                    "Träger läuft bis {} zur Burg",
                    t.x - w.hub_x
                );
            }
        }
    }
    assert_eq!(isl.stock.wood - wood, 20, "vier Träger mit je 5 Holz haben abgeliefert");
}

/// B-1391/AC-03: Zieht das Lager um, während jemand trägt, geht er zum neuen Ort.
#[test]
fn traeger_geht_zum_neuen_ort() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    let (ws, si) = (walls(w, 1.0), storage_on(w, 1.0).expect("Lager"));
    build(w, si);
    let outer = *ws.last().expect("Mauern");
    let from = w.sites[outer].x - 6.0;
    let ti = worker(w, from, load(5));
    build(w, ws[0]);
    settle(w);
    let old = w.sites[si].x;
    steps(&mut isl, 0.5);
    build(&mut isl.stages[0], outer);
    steps(&mut isl, 1.1);
    let w = &isl.stages[0];
    let new = w.sites[storage_on(w, 1.0).expect("Lager")].x;
    assert!(new > old + 20.0);
    assert_eq!(deposit_point(w, w.troops[ti].x), new);
    let wood = isl.stock.wood;
    steps(&mut isl, 12.0);
    assert_eq!(isl.stock.wood - wood, 5, "am neuen Ort abgeliefert");
}

/// B-1391: Das Reittier-Gatter steht so, dass sich seine Reichweite mit keinem Zahlziel berührt, auch nicht mit dem Lager
/// hinter irgendeiner Mauer; sonst kaufte die Zahltaste dort das Reittier.
#[test]
fn das_gatter_der_reittiere_liegt_neben_keinem_zahlziel() {
    let src = Source::Dir(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../../data"));
    let data = k3c_data::load_game(&src).expect("Daten");
    let rules = Rules::from_data(&data, &src.read("hub.json").expect("hub.json")).expect("Regeln");
    let lookup = |parent: &str| load_world(&src, parent, &data, &rules);
    for id in ["sengoku", "nil"] {
        let world = resolve_world(&lookup(id).expect(id), &src, &data, &rules, &lookup).expect(id);
        let first = &world.islands[0];
        for seed in 0..40 {
            let opts = first.create_options(&data.biomes);
            let isl = create_island_in(&data, &world, &format!("gatter-{seed}"), &first.depths, 1.0, opts);
            let w = &mut isl.expect(id).stages[0];
            let gate = w.mount_gate.clone().expect("Gatter").x;
            let clear = |w: &World| {
                for s in &w.sites {
                    let near = (s.x - gate).abs();
                    assert!(
                        near >= 4.5 - EPS,
                        "{id} {seed}: {} {near} Units neben dem Gatter",
                        s.kind
                    );
                }
            };
            clear(w);
            for side in SIDES {
                for wi in walls(w, side) {
                    build(w, wi);
                    settle(w);
                    clear(w);
                }
            }
        }
    }
}

/// B-1391: Auch in einer engen Lücke hält das Lager Abstand zum Gatter, solange es einen anderen Platz gibt.
#[test]
fn das_lager_weicht_dem_gatter_der_reittiere_aus() {
    let mut isl = island();
    let w = &mut isl.stages[0];
    for side in SIDES {
        let outer = *walls(w, side).last().expect("Mauern");
        build(w, outer);
        settle(w);
        let gate = w.hub_x + side * at(w, side);
        w.mount_gate = Some(MountGate {
            x: gate,
            range: 2.5,
            ..MountGate::default()
        });
        settle(w);
        let near = (w.hub_x + side * at(w, side) - gate).abs();
        assert!(near >= 4.5 - EPS, "Seite {side}: Lager {near} Units neben dem Gatter");
        w.mount_gate = None;
    }
}
