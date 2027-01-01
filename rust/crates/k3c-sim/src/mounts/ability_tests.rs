//! B-1423 AC-05: Jede Fähigkeit wirkt nur beim Reiter dieses Tiers und nur mit nativen Regeln; Spieler 2 reitet das Pferd.

use super::ability::{in_forest, night_run, step};
use super::testutil::{mounts_data, mounts_island};
use super::{mount_factors, stamina_of, step_stamina};
use crate::enemies::spawn_enemy;
use crate::island::testutil::{DT, go_rules};
use crate::state::{PlayerCommand, World};
use crate::world::vals;

const FAR: f64 = 60.0;

/// Eine Stufe ohne Gegner; Spieler 1 reitet `mount`, Spieler 2 das Pferd, `FAR` Units weiter rechts.
fn riders(mount: &str) -> World {
    let data = mounts_data();
    let (_, isl, _) = mounts_island(&data, 2);
    let mut w = isl.stages.into_iter().next().expect("Stufe");
    w.enemies.clear();
    w.players[0].mount = mount.into();
    for (pi, x) in [(0, 100.0), (1, 100.0 + FAR)] {
        (w.players[pi].x, w.players[pi].facing, w.players[pi].galloping) = (x, 1, true);
    }
    w
}

/// Ein Gegner bei jedem der beiden, `ahead` Units voraus.
fn foes(w: &mut World, kind: &str, ahead: f64) {
    for pi in [0, 1] {
        let x = w.players[pi].x + ahead;
        spawn_enemy(w, kind, x, None);
    }
}

fn run(w: &mut World, seconds: f64) {
    for _ in 0..(seconds / DT).round() as usize {
        w.time += DT;
        let v = vals(w);
        step(w, &v, DT);
    }
}

fn lost(w: &World) -> [f64; 2] {
    [0, 1].map(|i| w.enemies[i].max_hp - w.enemies[i].hp)
}

#[test]
fn elefant_rennt_gegner_im_galopp_um() {
    let mut w = riders("elephant");
    foes(&mut w, "goblin", 1.0);
    w.players[0].galloping = false;
    run(&mut w, 0.2);
    assert_eq!(lost(&w), [0.0, 0.0], "nur im Galopp");
    w.players[0].galloping = true;
    run(&mut w, 0.2);
    assert_eq!(lost(&w), [25.0, 0.0], "ein Treffer, nur beim Elefanten");
    assert!(w.enemies[0].stun > 0.0 && w.enemies[1].stun == 0.0);
}

#[test]
fn elefant_wirft_keinen_boss_um() {
    let mut w = riders("elephant");
    foes(&mut w, "goblin", 1.0);
    w.enemies[0].boss = true;
    run(&mut w, 0.2);
    assert_eq!((lost(&w)[0], w.enemies[0].stun), (0.0, 0.0));
}

#[test]
fn einhorn_heilt_leute_in_der_naehe() {
    let mut w = riders("unicorn");
    assert!(w.troops.len() >= 2, "Leute am Start");
    for (ti, pi) in [(0, 0), (1, 1)] {
        let x = w.players[pi].x;
        let t = &mut w.troops[ti];
        (t.kind, t.x, t.max_hp, t.hp) = ("peasant".into(), x + 2.0, 40.0, 10.0);
    }
    run(&mut w, 2.0);
    assert!((w.troops[0].hp - 12.0).abs() < 0.1, "{}", w.troops[0].hp);
    assert_eq!(w.troops[1].hp, 10.0, "beim Pferd heilt niemand");
    run(&mut w, 60.0);
    assert_eq!(w.troops[0].hp, 40.0, "nie über voll");
}

#[test]
fn hoellenhund_zieht_eine_glutspur_nur_gegen_gegner() {
    let mut w = riders("hellhound");
    foes(&mut w, "goblin", 0.0);
    let folk = w.troops[0].hp;
    w.troops[0].x = w.players[0].x;
    run(&mut w, 1.0);
    assert_eq!(lost(&w), [10.0, 0.0], "10 je Sekunde, nur in der Glut");
    assert_eq!(w.troops[0].hp, folk);
    assert_eq!(w.embers.len(), 1, "im Stand kein zweites Stück");
    for _ in 0..10 {
        w.players[0].x += 0.4;
        run(&mut w, DT);
    }
    assert!((5..=6).contains(&w.embers.len()), "{:?}", w.embers);
    w.players[0].galloping = false;
    run(&mut w, 4.1);
    assert!(w.embers.is_empty(), "erloschen");
}

#[test]
fn weisser_wolf_bremst_gegner_vor_sich() {
    let mut w = riders("whiteWolf");
    foes(&mut w, "goblin", 3.0);
    let x = w.players[0].x;
    spawn_enemy(&mut w, "goblin", x - 3.0, None);
    run(&mut w, DT);
    let pace = |i: usize| w.enemies[i].speed() / w.enemies[i].speed;
    assert!((pace(0) - 0.6).abs() < 1e-9);
    assert_eq!((pace(1), pace(2)), (1.0, 1.0), "nicht beim Pferd, nicht hinter ihm");
    (w.enemies[0].slow, w.enemies[0].slow_for) = (0.3, 2.0);
    run(&mut w, DT);
    assert_eq!(w.enemies[0].slow, 0.3, "die stärkere Eiswand bleibt");
}

#[test]
fn albtraum_ermuedet_nachts_nicht() {
    let mut w = riders("nightmare");
    w.cycle.phase = "night".into();
    w.players[0].exhausted = true;
    for _ in 0..(40.0 / DT) as usize {
        assert!(step_stamina(&mut w, 0, true, DT));
        step_stamina(&mut w, 1, true, DT);
    }
    assert_eq!(w.players[0].stamina_used, 0.0);
    assert!(w.players[1].stamina_used > 0.0, "das Pferd ermüdet");
    w.cycle.phase = "day".into();
    step_stamina(&mut w, 0, true, DT);
    assert!(w.players[0].stamina_used > 0.0, "am Tag auch der Albtraum");
}

#[test]
fn hirsch_erholt_sich_im_wald_doppelt_so_schnell() {
    let mut w = riders("stag");
    let spot = |w: &World, kind: &str| {
        let c = w
            .level
            .chunks
            .iter()
            .find(|c| (c.kind == "forest") == (kind == "forest"));
        c.expect(kind).start_units + 1.0
    };
    let (wood, open) = (spot(&w, "forest"), spot(&w, "offen"));
    assert!(in_forest(&w, wood) && !in_forest(&w, open));
    let mut rest = |pi: usize, x: f64| {
        let p = &mut w.players[pi];
        (p.x, p.vx, p.stamina_used) = (x, 3.0, 100.0);
        step_stamina(&mut w, pi, false, 1.0);
        100.0 - w.players[pi].stamina_used
    };
    let horse = rest(1, wood);
    assert_eq!((rest(0, wood), rest(0, open)), (2.0 * horse, horse));
}

#[test]
fn schimmel_haelt_doppelt_so_lange_und_pegasus_ist_am_schnellsten() {
    let w = riders("whiteHorse");
    assert_eq!(stamina_of(&w, 0).0, 2.0 * stamina_of(&w, 1).0);
    let sprint = |mount: &str| {
        let w = riders(mount);
        mount_factors(&w, &vals(&w), 0).1
    };
    let ids: Vec<String> = mounts_data().mounts.mounts.iter().map(|m| m.id.clone()).collect();
    for id in ids.iter().filter(|id| *id != "pegasus") {
        assert!(sprint("pegasus") > sprint(id), "{id}");
    }
}

#[test]
fn reitwolf_laeuft_nachts_schneller() {
    let mut w = riders("wolf");
    let speed = |w: &World| [0, 1].map(|pi| mount_factors(w, &vals(w), pi).0);
    w.cycle.phase = "day".into();
    assert_eq!(speed(&w), [1.0, 1.0], "am Tag wie das Pferd");
    w.cycle.phase = "night".into();
    assert_eq!(speed(&w), [1.25, 1.0], "nur der Reiter des Wolfs");
    go_rules(&mut w);
    assert_eq!(speed(&w)[0], 1.0, "nur native Regeln");
}

#[test]
fn ohne_native_regeln_oder_krone_wirkt_nichts() {
    for mount in ["elephant", "whiteWolf", "hellhound"] {
        for crownless in [false, true] {
            let mut w = riders(mount);
            foes(&mut w, "goblin", 0.5);
            if crownless {
                crate::island::switch_testutil::fell(&mut w, 0);
            } else {
                go_rules(&mut w);
            }
            let before = w.enemies.clone();
            run(&mut w, 1.0);
            assert!(
                w.enemies == before && w.embers.is_empty(),
                "{mount}, ohne Krone: {crownless}"
            );
        }
    }
}

/// Das Einhorn heilt nur mit Krone und nativen Regeln.
#[test]
fn einhorn_heilt_nicht_ohne_native_regeln_oder_krone() {
    for crownless in [false, true] {
        let mut w = riders("unicorn");
        let x = w.players[0].x;
        let t = &mut w.troops[0];
        (t.kind, t.x, t.max_hp, t.hp) = ("peasant".into(), x, 40.0, 10.0);
        if crownless {
            crate::island::switch_testutil::fell(&mut w, 0);
        } else {
            go_rules(&mut w);
        }
        run(&mut w, 2.0);
        assert_eq!(w.troops[0].hp, 10.0, "ohne Krone: {crownless}");
    }
}

/// Ein Takt Galopp oder Rast (`sprint`) von Spieler 1 im Wald bei Nacht; liefert Tempo und verbrauchte Ausdauer.
fn ride(mount: &str, native: bool, crown: bool, sprint: bool) -> (f64, f64) {
    let mut w = riders(mount);
    let wood = w
        .level
        .chunks
        .iter()
        .find(|c| c.kind == "forest")
        .expect("Wald")
        .start_units;
    w.cycle.phase = "night".into();
    let p = &mut w.players[0];
    (p.x, p.vx, p.stamina_used) = (wood + 5.0, 3.0, 100.0);
    if !native {
        go_rules(&mut w);
    }
    if !crown {
        crate::island::switch_testutil::fell(&mut w, 0);
    }
    let cmd = PlayerCommand {
        move_x: 1.0,
        sprint,
        ..PlayerCommand::default()
    };
    let v = vals(&w);
    crate::economy::move_player(&mut w, &v, 0, &cmd, DT);
    (w.players[0].vx, w.players[0].stamina_used)
}

/// Walderholung (Hirsch) und Nachtritt (Albtraum) ruhen ohne Krone und ohne native Regeln.
#[test]
fn hirsch_und_albtraum_ermueden_ohne_krone_wie_das_pferd() {
    for (mount, sprint) in [("stag", false), ("nightmare", true)] {
        for (native, crown) in [(false, true), (true, false), (true, true)] {
            let used = |mount| ride(mount, native, crown, sprint).1;
            let same = used(mount) == used("");
            assert_eq!(same, !(native && crown), "{mount}: nativ {native}, Krone {crown}");
        }
    }
    let mut w = riders("wolf");
    w.cycle.phase = "night".into();
    assert_eq!(night_run(&w, 0), 1.25);
    crate::island::switch_testutil::fell(&mut w, 0);
    assert_eq!(night_run(&w, 0), 1.0, "ohne Krone");
}

/// Tempo, Galopp und Ausdauer bleiben nach dem Verlust der Krone gleich; ohne native Regeln reitet jedes Tier wie das Pferd.
#[test]
fn galopp_und_ausdauer_bleiben_ohne_krone() {
    for mount in ["sengokuHorse", "camel", "pegasus"] {
        assert_eq!(
            ride(mount, true, false, true),
            ride(mount, true, true, true),
            "{mount}: ohne Krone"
        );
        assert_ne!(
            ride(mount, true, false, true),
            ride("", true, false, true),
            "{mount}: nicht wie das Pferd"
        );
        assert_eq!(
            ride(mount, false, true, true),
            ride("", false, true, true),
            "{mount}: Go-Regeln"
        );
    }
    let mut w = riders("whiteHorse");
    let before = stamina_of(&w, 0);
    crate::island::switch_testutil::fell(&mut w, 0);
    assert_eq!(stamina_of(&w, 0), before, "Schimmel ohne Krone");
    go_rules(&mut w);
    assert_eq!(stamina_of(&w, 0), stamina_of(&w, 1), "Schimmel: Go-Regeln");
}

/// Über den ganzen Takt: Der Galopp der Taste löst die Fähigkeit aus, zwei gleiche Läufe enden gleich.
#[test]
fn galopp_im_spiel_legt_glut_und_bleibt_deterministisch() {
    let play = || {
        let data = mounts_data();
        let (_, mut isl, _) = mounts_island(&data, 2);
        isl.stages[0].players[0].mount = "hellhound".into();
        isl.stages[0].players[1].mount = "elephant".into();
        let go = PlayerCommand {
            move_x: -1.0,
            sprint: true,
            ..PlayerCommand::default()
        };
        crate::island::testutil::run_island(&mut isl, &data, &[go.clone(), go], 2.0);
        assert!(isl.stages[0].players[1].galloping && !isl.stages[0].embers.is_empty());
        crate::island::testutil::island_state(&isl)
    };
    assert_eq!(play(), play());
}
