//! B-1385: In die Tiefe geht es nur über Treppen, und eine fertige Treppe geht in beide Richtungen (2 Spieler).

use super::super::errand::built_stairs;
use super::super::testutil::*;
use super::super::{Island, add_island_player, step_island};
use crate::state::links::site_hub_level;
use crate::state::{PlayerCommand, Troop, World};

/// Forest und Höhle ohne Gegner-Druck, zwei Spieler oben.
fn island(seed: &str) -> (k3c_data::Data, Island) {
    let data = test_data();
    let mut isl = new_island(&data, seed, &[0, 1]);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    (data, isl)
}

fn site_x(isl: &Island, stage: usize, kind: &str) -> f64 {
    let s = isl.stages[stage].sites.iter().find(|s| s.kind == kind).expect("Platz");
    s.x
}

/// Hält Spieler `index` bei `x` und zahlt bei `pay`, `seconds` lang.
fn hold(isl: &mut Island, data: &k3c_data::Data, index: i64, x: f64, pay: bool, seconds: f64) {
    let mut cmds = vec![PlayerCommand::default(); 2];
    cmds[index as usize].pay = pay;
    let mut t = 0.0;
    while t < seconds {
        let si = isl.stage_of(index).expect("Spieler");
        let p = isl.stages[si].players.iter_mut().find(|p| p.index == index);
        let p = p.expect("Spieler");
        (p.x, p.vx) = (x, 0.0);
        step_island(isl, &cmds, &data.difficulty, DT);
        if isl.stage_of(index) != Some(si) {
            return; // gewechselt
        }
        t += DT;
    }
}

/// Zahlt und baut die Treppe nach unten im Wald mit Startvorrat und einem Handwerker.
fn build_stairs_down(isl: &mut Island, data: &k3c_data::Data) -> f64 {
    let x = site_x(isl, 0, "stairsDown");
    let w = &mut isl.stages[0];
    let id = w.new_id();
    w.troops.push(Troop {
        id,
        kind: "citizen".into(),
        x,
        hp: 10.0,
        max_hp: 10.0,
        anchor_x: x,
        target_x: x,
        hammer: true,
        ..Troop::default()
    });
    w.players[0].gold = 10;
    hold(isl, data, 0, x, true, 8.0);
    let x_away = x - 30.0;
    let mut t = 0.0;
    while built_stairs(&isl.stages[0], "stairsDown").is_none() && t < 90.0 {
        hold(isl, data, 0, x_away, false, 1.0);
        t += 1.0;
    }
    x
}

#[test]
fn am_alten_tiefen_eingang_wechselt_niemand() {
    let (data, mut isl) = island("kein-eingang");
    let exit = isl.stages[0].level.entities.iter().find(|e| e.kind == "exit");
    let x = exit.expect("die Entität bleibt im Level").x;
    for p in &mut isl.stages[0].players {
        p.x = x;
    }
    run_island(&mut isl, &data, &[], data.hub.travel.seconds + 1.0);
    for index in [0, 1] {
        hold(&mut isl, &data, index, x, false, 0.2);
        hold(&mut isl, &data, index, x, true, 0.5); // auch ein neuer Druck der Aktionstaste führt nicht hinunter
    }
    assert_eq!((isl.stage_of(0), isl.stage_of(1)), (Some(0), Some(0)));
}

/// Drückt ein Monarch im selben Takt, in dem ihn ein Treffer die Krone kostet, bleibt er samt Krone in seiner Stufe.
#[test]
fn wer_beim_druck_die_krone_verliert_bleibt() {
    let (data, mut isl) = island("krone-treppe");
    let w = &mut isl.stages[0];
    let x = finish(w, "stairsDown");
    w.players[0].x = x;
    w.players[0].gold = 0;
    w.players[1].x = w.hub_x - 60.0;
    let ei = crate::enemies::testutil::spawn(w, "goblin", x + 0.5);
    w.enemies[ei].cooldown = 0.0;
    let press = PlayerCommand {
        pay: true,
        ..PlayerCommand::default()
    };
    step_island(&mut isl, &[press], &data.difficulty, DT);
    let types: Vec<_> = isl.stages[0].events.iter().map(|e| e["type"].clone()).collect();
    for want in ["stairsUse", "crownFallen"] {
        assert!(types.iter().any(|t| t == want), "{want} fehlt im Takt: {types:?}");
    }
    assert_eq!((isl.stage_of(0), isl.stage_of(1)), (Some(0), Some(0)));
    let crown = isl.stages[0].players[0].crown.as_ref().expect("Krone am Boden");
    assert!((crown.x - x).abs() < 2.0, "Krone bei {} statt neben {x}", crown.x);
}

#[test]
fn hub_stufe_1_reicht_oben_fuer_die_treppe_nach_unten() {
    let (data, mut isl) = island("erste-treppe");
    let w = &isl.stages[0];
    assert_eq!(w.hub_level, 1);
    let down = w.sites.iter().find(|s| s.kind == "stairsDown").expect("Platz");
    assert_eq!(site_hub_level(w, down), 1);
    let deep = isl.stages[1].sites.iter().find(|s| s.kind == "stairsDown");
    if let Some(deep) = deep {
        assert_eq!(site_hub_level(&isl.stages[1], deep), 2, "unten bleibt es bei 2");
    }
    assert_eq!(isl.stock.wood, 100, "Startvorrat");
    let x = build_stairs_down(&mut isl, &data);
    assert_eq!(built_stairs(&isl.stages[0], "stairsDown"), Some(x), "gebaut");
    hold(&mut isl, &data, 0, x, true, 0.5);
    assert_eq!(isl.stage_of(0), Some(1), "in der Höhle");
    assert_eq!(isl.stage_of(1), Some(0), "der andere bleibt");
}

#[test]
fn gegentreppe_fuehrt_zurueck_auch_nach_speichern_und_laden() {
    let (data, mut isl) = island("gegentreppe");
    assert_eq!(built_stairs(&isl.stages[1], "stairsUp"), None);
    build_stairs_down(&mut isl, &data);
    let up = built_stairs(&isl.stages[1], "stairsUp").expect("Treppe nach oben");

    let mut loaded = load_island(&data, &save_json(&isl, "2026-12-24T09:00:00Z"));
    assert_eq!(built_stairs(&loaded.stages[1], "stairsUp"), Some(up), "nach dem Laden");
    for index in [0, 1] {
        let down = site_x(&loaded, 0, "stairsDown");
        hold(&mut loaded, &data, index, down, true, 0.5);
        assert_eq!(loaded.stage_of(index), Some(1), "Spieler {index} unten");
    }
    for index in [0, 1] {
        hold(&mut loaded, &data, index, up, false, 0.2);
        hold(&mut loaded, &data, index, up, true, 0.5);
        assert_eq!(loaded.stage_of(index), Some(0), "Spieler {index} wieder oben");
    }
}

/// Ausnahmefall: Eine verlorene Treppe bleibt weg, die andere Richtung bleibt.
#[test]
fn verlorene_treppe_nimmt_nur_ihre_richtung() {
    let (data, mut isl) = island("verlust");
    build_stairs_down(&mut isl, &data);
    let id = site_id(&isl.stages[0], "stairsDown");
    crate::state::common::destroy_site(&mut isl.stages[0], id);
    run_island(&mut isl, &data, &[], 2.0);
    assert_eq!(built_stairs(&isl.stages[0], "stairsDown"), None);
    assert!(built_stairs(&isl.stages[1], "stairsUp").is_some());
}

fn site_id(w: &World, kind: &str) -> i64 {
    w.sites.iter().find(|s| s.kind == kind).expect("Platz").id
}

/// Stellt den Platz der Art `kind` fertig hin; liefert seinen Ort.
fn finish(w: &mut World, kind: &str) -> f64 {
    let hp = crate::world::vals(w).buildings[kind].hp;
    let s = w.sites.iter_mut().find(|s| s.kind == kind).expect("Platz");
    (s.state, s.hp, s.max_hp) = ("built".into(), hp, hp);
    s.x
}

/// Stellt beide Treppen und eine Baumschule fertig neben die Treppe nach oben; liefert ihren Ort.
fn beside_stairs_up(w: &mut World) -> f64 {
    let x = w.sites.iter().find(|s| s.kind == "stairsUp").expect("Platz").x;
    let nursery = crate::world::empty_site(w, "nursery", x);
    w.sites.push(nursery);
    for kind in ["stairsUp", "stairsDown", "nursery"] {
        finish(w, kind);
        w.sites.iter_mut().find(|s| s.kind == kind).expect("Platz").x = x;
    }
    x
}

fn lost(w: &World, kind: &str) -> f64 {
    let s = w.sites.iter().find(|s| s.kind == kind).expect("Platz");
    assert!(kind != "stairsUp" || s.state == "built", "Treppe nach oben steht");
    s.max_hp - s.hp
}

/// B-1385/AC-08: Kein Schaden erreicht die Treppe nach oben; was daneben steht, leidet weiter.
#[test]
fn treppe_nach_oben_ist_unzerstoerbar() {
    use crate::boss::abilities::{hit_splash, step_ground_shot, step_hazards};
    use crate::state::common::{apply_damage_by, destroy_site};
    use crate::state::{GroundShot, Hazard, Projectile};
    let data = test_data();
    let mut isl = new_island(&data, "unzerstoerbar", &[0, 1, 2]);
    let w = &mut isl.stages[1];
    let x = beside_stairs_up(w);
    let v = crate::world::vals(w);
    let up = site_id(w, "stairsUp");
    let ei = crate::enemies::testutil::spawn(w, "caveTroll", x);
    w.enemies[ei].damage = 5.0;
    let shot = |target_id: i64| Projectile {
        target_id,
        damage: 5.0,
        splash: 3.0,
        ground: Some(GroundShot {
            x,
            ..GroundShot::default()
        }),
        ..Projectile::default()
    };
    crate::enemies::traits::land_blow(w, &v, ei, x, 3.0, None);
    crate::boss::land_blow(w, &v, ei, x, 3.0, None);
    hit_splash(w, None, &shot(up), x);
    step_ground_shot(w, None, &mut shot(up));
    w.hazards.push(Hazard {
        x,
        radius: 3.0,
        damage_per_second: 5.0,
        seconds_left: 1.0,
        ..Hazard::default()
    });
    step_hazards(w, &v, None, 0.1);
    for kind in ["stairsDown", "nursery"] {
        assert_eq!(lost(w, kind), 25.0, "{kind}: fünf Treffer");
    }
    w.events.clear();
    apply_damage_by(w, up, 1e9, "caveTroll", None);
    destroy_site(w, up);
    assert_eq!(lost(w, "stairsUp"), 0.0);
    assert!(w.events.is_empty(), "kein Treffer: {:?}", w.events);
}

/// Steht nur die Treppe nach oben im Umkreis, holt niemand aus, und Gegner gehen an ihr vorbei.
#[test]
fn gegner_uebergehen_die_treppe_nach_oben() {
    let data = test_data();
    let mut isl = new_island(&data, "vorbei", &[0, 1, 2]);
    let w = &mut isl.stages[1];
    let x = beside_stairs_up(w);
    w.sites.retain(|s| s.kind == "stairsUp");
    w.troops.clear();
    let v = crate::world::vals(w);
    assert!(crate::enemies::traits::aoe_targets(w, &v, x, 3.0).is_empty());
    let side = (x - w.hub_x).signum();
    for kind in ["caveTroll", "goblinArcher", "goblin"] {
        w.enemies.clear();
        let ei = crate::enemies::testutil::spawn(w, kind, x + side * 0.5);
        let before = w.enemies[ei].x;
        for _ in 0..10 {
            crate::enemies::step_enemies(w, None, DT);
        }
        assert!((w.enemies[ei].x - before) * side < 0.0, "{kind} bleibt stehen");
        assert!(
            w.projectiles.is_empty() && w.enemies[ei].cooldown == 0.0,
            "{kind} schlägt zu"
        );
    }
}

/// Ohne native Regeln bleibt die Treppe nach oben ein Ziel wie in Go.
#[test]
fn ohne_native_regeln_ist_die_treppe_nach_oben_zerstoerbar() {
    let (_, mut isl) = island("zerstoerbar-legacy");
    let w = &mut isl.stages[1];
    let x = beside_stairs_up_only(w);
    crate::enemies::testutil::legacy_rules(w);
    let v = crate::world::vals(w);
    assert_eq!(crate::enemies::traits::aoe_targets(w, &v, x, 1.0).len(), 1);
    let up = site_id(w, "stairsUp");
    crate::state::common::apply_damage_by(w, up, 1e9, "caveTroll", None);
    assert_eq!(built_stairs(w, "stairsUp"), None);
}

fn beside_stairs_up_only(w: &mut World) -> f64 {
    w.sites.retain(|s| s.kind == "stairsUp");
    let s = &mut w.sites[0];
    (s.state, s.hp, s.max_hp) = ("built".into(), 10.0, 10.0);
    s.x
}

/// Ohne native Regeln (Go-Läufe) bleibt die Hub-Stufe 2 und es entsteht keine Gegentreppe.
#[test]
fn ohne_native_regeln_keine_gegentreppe() {
    let (data, mut isl) = island("legacy");
    let mut v = (*isl.values()).clone();
    v.native_rules = false;
    let v = std::sync::Arc::new(v);
    isl.stages
        .iter_mut()
        .for_each(|w| w.vals = Some(std::sync::Arc::clone(&v)));
    let w = &isl.stages[0];
    let down = w.sites.iter().find(|s| s.kind == "stairsDown").expect("Platz");
    assert_eq!(site_hub_level(w, down), 2);
    isl.stages[0].hub_level = 2;
    build_stairs_down(&mut isl, &data);
    assert!(built_stairs(&isl.stages[0], "stairsDown").is_some());
    assert_eq!(built_stairs(&isl.stages[1], "stairsUp"), None);
}

/// B-1385/AC-07: Fällt die Burg einer Tiefe, bleibt die Treppe nach oben samt HP stehen, die nach unten geht verloren.
/// Ein Monarch ist unten, einer oben; auch nach Speichern und Laden.
#[test]
fn burgfall_laesst_die_treppe_nach_oben_stehen() {
    let data = test_data();
    let mut isl = new_island(&data, "burgfall", &[0, 1, 2]);
    add_island_player(&mut isl, 0);
    add_island_player(&mut isl, 0);
    let down = build_stairs_down(&mut isl, &data);
    hold(&mut isl, &data, 0, down, true, 0.5);
    assert_eq!((isl.stage_of(0), isl.stage_of(1)), (Some(1), Some(0)));

    let cave = &mut isl.stages[1];
    for s in cave.sites.iter_mut().filter(|s| s.kind == "stairsDown") {
        s.state = "built".into();
    }
    let up = cave.sites.iter_mut().find(|s| s.kind == "stairsUp").expect("Platz");
    up.hp -= 7.0;
    let (x, hp) = (up.x, up.hp);
    crate::world::castle_losses(cave);

    let at = |w: &crate::state::World, kind: &str| {
        let s = w.sites.iter().find(|s| s.kind == kind).expect("Platz");
        (s.state.clone(), s.hp)
    };
    assert_eq!(at(&isl.stages[1], "stairsUp"), ("built".to_string(), hp));
    assert_eq!(at(&isl.stages[1], "stairsDown").0, "unpaid");

    let loaded = load_island(&data, &save_json(&isl, "2026-12-24T09:00:00Z"));
    for mut isl in [isl, loaded] {
        hold(&mut isl, &data, 0, x, false, 0.2);
        hold(&mut isl, &data, 0, x, true, 0.5);
        assert_eq!((isl.stage_of(0), isl.stage_of(1)), (Some(0), Some(0)));
    }
}

/// Ohne native Regeln nimmt der Burgfall auch die Treppe nach oben.
#[test]
fn ohne_native_regeln_faellt_die_treppe_nach_oben() {
    let (_, mut isl) = island("burgfall-legacy");
    let mut v = (*isl.values()).clone();
    v.native_rules = false;
    let w = &mut isl.stages[1];
    w.vals = Some(std::sync::Arc::new(v));
    let up = w.sites.iter_mut().find(|s| s.kind == "stairsUp").expect("Platz");
    up.state = "built".into();
    crate::world::castle_losses(w);
    assert_eq!(built_stairs(w, "stairsUp"), None);
}
