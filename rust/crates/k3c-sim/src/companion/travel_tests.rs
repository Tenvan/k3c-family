//! B-1333: Beitreten, Wechsel per Taste und an der Grenze, Mitkommen, Bildausschnitt, Spielstand.
use super::testutil::*;
use super::{CompanionCommand, find, join, leave, rest, set_command, view_span};
use crate::island::travel::{insert_player, remove_player};
use crate::island::{Island, SaveTables, from_island_save_in, next_island_with};
use crate::state::shared::{CROWN_GROUND, Crown};

fn swap() -> CompanionCommand {
    CompanionCommand {
        swap: true,
        ..CompanionCommand::default()
    }
}

/// Steht der Begleiter in der Ebene von Monarch `lord` direkt neben ihm?
fn beside(isl: &Island, lord: i64) -> bool {
    let (si, l, x) = place(isl);
    let near = (x - lord_x(isl, lord)).abs() <= cfg(isl).beside_units * 2.0;
    l == lord && isl.stage_of(lord) == Some(si) && near
}

/// AC-01: Ein Druck bringt ihn zum anderen Monarchen, danach gelten 3 s Wartezeit; Halten zählt nur einmal.
#[test]
fn taste_wechselt_mit_wartezeit() {
    let (data, _, mut isl) = with_companion(2);
    let events = once(&mut isl, &data, &swap());
    assert!(beside(&isl, 1), "{:?}", place(&isl));
    let came = named(&events, "companionArrived");
    assert_eq!(
        (came[0]["monarch"].as_i64(), came[0]["by"].as_str()),
        (Some(1), Some("key"))
    );
    run(&mut isl, &data, &swap(), 4.0);
    assert_eq!(place(&isl).1, 1, "gehalten: kein zweiter Wechsel");
    once(&mut isl, &data, &go(0.0));
    once(&mut isl, &data, &swap());
    assert_eq!(place(&isl).1, 0, "nach der Wartezeit zurück");
    run(&mut isl, &data, &go(0.0), 2.5);
    let denied = once(&mut isl, &data, &swap());
    assert_eq!(place(&isl).1, 0);
    assert_eq!(named(&denied, "companionSwapDenied")[0]["reason"], "wait");
    run(&mut isl, &data, &go(0.0), 0.6);
    once(&mut isl, &data, &swap());
    assert_eq!(place(&isl).1, 1, "nach 3 s geht es wieder");
}

/// AC-01 über Ebenen: Der andere Monarch ist unter Tage, der Begleiter steht danach dort.
#[test]
fn taste_wechselt_in_die_andere_ebene() {
    let (data, _, mut isl) = with_companion(2);
    let mut p = remove_player(&mut isl.stages[0].players, 1).expect("Monarch 1");
    p.x = isl.stages[1].hub_x;
    insert_player(&mut isl.stages[1].players, p);
    once(&mut isl, &data, &swap());
    assert_eq!(place(&isl).0, 1);
    assert!(beside(&isl, 1));
    assert!(isl.stages[0].companions.is_empty());
}

/// AC-03 und AC-04: Der Ausschnitt wächst bis zur Grenze, dahinter steht er beim anderen Monarchen.
#[test]
fn an_der_grenze_springt_er_und_das_bild_bleibt_im_rahmen() {
    let (data, _, mut isl) = with_companion(2);
    let c = cfg(&isl);
    let width = |isl: &Island| view_span(&isl.stages[0], 0).map_or(0.0, |s| s.to - s.from);
    once(&mut isl, &data, &go(0.0));
    let start = width(&isl);
    let mut widest = start;
    let mut jumped = false;
    for _ in 0..600 {
        let ev = once(&mut isl, &data, &go(-1.0));
        widest = widest.max(width(&isl));
        if place(&isl).1 == 1 {
            assert_eq!(named(&ev, "companionArrived")[0]["by"], "edge");
            jumped = true;
            break;
        }
    }
    assert!(jumped && beside(&isl, 1), "{:?}", place(&isl));
    assert!(widest > start + 25.0, "{start} -> {widest}");
    assert!(widest <= c.limit_units + c.view_margin_units + 1e-9, "{widest}");
    assert_eq!(
        view_span(&isl.stages[0], 0),
        None,
        "ohne Begleiter gilt der normale Ausschnitt"
    );
}

/// AC-03: Kommt er zurück, schrumpft der Ausschnitt wieder; ohne Eingabe läuft er selbst zurück.
#[test]
fn ohne_eingabe_kommt_er_zurueck() {
    let (data, _, mut isl) = with_companion(2);
    let c = cfg(&isl);
    run(&mut isl, &data, &go(-1.0), 3.0);
    let far = view_span(&isl.stages[0], 0).expect("Ausschnitt");
    assert!(lord_x(&isl, 0) - far.from > 15.0);
    run(&mut isl, &data, &go(0.0), c.follow_after_seconds + 4.0);
    let near = view_span(&isl.stages[0], 0).expect("Ausschnitt");
    assert!(
        lord_x(&isl, 0) - near.from <= c.follow_units + c.view_margin_units + 0.5,
        "{near:?}"
    );
    assert_eq!(place(&isl).1, 0);
}

/// Nur ein Monarch: Er bleibt an der Grenze stehen, die Taste meldet es.
#[test]
fn allein_bleibt_er_an_der_grenze() {
    let (data, _, mut isl) = with_companion(1);
    run(&mut isl, &data, &go(1.0), 12.0);
    let gap = place(&isl).2 - lord_x(&isl, 0);
    assert!((gap - cfg(&isl).limit_units).abs() < 1e-6, "{gap}");
    let events = once(&mut isl, &data, &swap());
    assert_eq!(named(&events, "companionSwapDenied")[0]["reason"], "alone");
    assert_eq!(place(&isl).1, 0);
    assert_eq!(
        find(&isl, 2).expect("Begleiter").1.swap_wait,
        0.0,
        "kein Wechsel, keine Wartezeit"
    );
}

/// Der Monarch zieht ihn an der Grenze mit, ohne Sprung; wird er versetzt, steht der Begleiter gleich neben ihm.
#[test]
fn der_monarch_nimmt_ihn_mit() {
    let (data, _, mut isl) = with_companion(2);
    let limit = cfg(&isl).limit_units;
    isl.stages[0].companions.list[0].x = lord_x(&isl, 0) - limit + 1.0;
    let ride = vec![crate::state::PlayerCommand {
        move_x: 1.0,
        ..Default::default()
    }];
    let events = run_with(&mut isl, &data, &ride, &go(0.0), 1.5);
    assert!(named(&events, "companionArrived").is_empty());
    let gap = lord_x(&isl, 0) - place(&isl).2;
    assert!(gap <= limit + 1e-9 && gap > limit - 2.0, "{gap}");
    isl.stages[0].players[0].x += 60.0;
    once(&mut isl, &data, &go(0.0));
    assert!(beside(&isl, 0));
}

/// Ebene und Insel: Er kommt mit seinem Monarchen, samt Beutel.
#[test]
fn er_kommt_in_ebene_und_insel_mit() {
    let (data, _, mut isl) = with_companion(2);
    isl.stages[0].companions.list[0].gold = 7;
    let mut p = remove_player(&mut isl.stages[0].players, 0).expect("Monarch 0");
    p.x = isl.stages[1].hub_x;
    insert_player(&mut isl.stages[1].players, p);
    let events = once(&mut isl, &data, &go(0.0));
    assert_eq!(place(&isl).0, 1);
    assert!(beside(&isl, 0));
    assert_eq!(named(&events, "companionArrived")[0]["by"], "follow");
    isl.endboss_defeated = true;
    let def = isl.next_def().expect("nächste Insel");
    let mut next = next_island_with(&data, &isl, &def, |_| {}).expect("Insel");
    assert_eq!(place(&next).0, 0);
    assert!(beside(&next, 0));
    assert_eq!(find(&next, 2).expect("Begleiter").1.gold, 7);
    next.endboss_defeated = false;
    once(&mut next, &data, &swap());
    assert_eq!(place(&next).1, 1);
}

/// Ohne Krone bleibt er bei seinem Monarchen; geht dessen Spieler, wechselt er zum anderen.
#[test]
fn krone_weg_bleibt_spieler_weg_wechselt() {
    let (data, _, mut isl) = with_companion(2);
    let x = lord_x(&isl, 0);
    isl.stages[0].players[0].crown = Some(Crown {
        state: CROWN_GROUND.into(),
        x: x - 20.0,
        ..Crown::default()
    });
    run(&mut isl, &data, &go(0.0), 1.0);
    assert!(isl.stages[0].players[0].crown.is_some());
    assert_eq!(place(&isl).1, 0);
    isl.stages[0].players[0].free = true;
    once(&mut isl, &data, &go(0.0));
    assert!(beside(&isl, 1));
}

/// Beitreten und Gehen: gleichmäßig verteilt, zwei höchstens; Gehen lässt die Münzen liegen, Warten behält sie.
#[test]
fn beitreten_gehen_und_warten() {
    let (data, _, mut isl) = with_companion(2);
    assert_eq!(join(&mut isl, 3), Ok(1), "der andere Monarch hat noch keinen");
    assert!(join(&mut isl, 2).is_err() && join(&mut isl, 4).is_err() && join(&mut isl, 1).is_err());
    assert_eq!(isl.player_count(), 2, "Begleiter sind keine Spieler");
    isl.stages[0].companions.list[0].gold = 5;
    rest(&mut isl, 2);
    run(&mut isl, &data, &go(-1.0), 1.0);
    let c = find(&isl, 2).expect("wartet").1.clone();
    assert!(c.free && c.gold == 5 && c.vx == 0.0);
    assert_eq!(join(&mut isl, 2), Ok(0));
    assert_eq!(find(&isl, 2).expect("wieder da").1.gold, 5);
    isl.stages[0].coins.clear();
    assert!(leave(&mut isl, 2) && !leave(&mut isl, 2));
    assert_eq!(isl.stages[0].coins.len(), 5);
    for p in &mut isl.stages[0].players {
        p.free = true;
    }
    assert!(join(&mut isl, 2).is_err(), "ohne gesteuerten Monarchen kein Begleiter");
}

/// Ohne native Regeln gibt es keine Begleiter, und ohne Begleiter fehlt das Feld im Zustand.
#[test]
fn nur_native_regeln() {
    let (_, _, mut isl) = game(2);
    let raw = serde_json::to_value(&isl.stages[0]).expect("JSON");
    assert!(raw.get("companions").is_none());
    crate::island::switch_testutil::set_native(&mut isl, false);
    assert!(join(&mut isl, 2).is_err());
}

/// Spielstand: Beutel und Monarch bleiben, nach dem Laden wartet er auf seinen Spieler.
#[test]
fn spielstand_hin_und_zurueck() {
    let (data, world, mut isl) = with_companion(2);
    isl.stages[0].companions.list[0].gold = 9;
    let save = isl.to_save("2026-12-30T00:00:00.000Z").expect("Stand");
    let raw = serde_json::to_string(&save).expect("JSON");
    let read: crate::island::IslandSave = serde_json::from_str(&raw).expect("lesen");
    let defaults = crate::island::switch_testutil::default_values(&data);
    let tables = SaveTables {
        data: &data,
        defaults: &defaults,
        standard_world: &world,
    };
    let mut back = from_island_save_in(&tables, &read, 1.0, &world).expect("laden");
    let c = find(&back, 2).expect("Begleiter").1.clone();
    assert_eq!((c.lord, c.gold, c.free), (0, 9, true));
    assert_eq!(join(&mut back, 2), Ok(0));
    assert_eq!(find(&back, 2).expect("Begleiter").1.gold, 9);
    let mut bad = read.clone();
    bad.companions[0].lord = 7;
    assert!(from_island_save_in(&tables, &bad, 1.0, &world).is_err());
}

/// Gleiche Eingaben, gleiches Ergebnis.
#[test]
fn gleiche_eingaben_gleiches_ergebnis() {
    let play = || {
        let (data, _, mut isl) = with_companion(2);
        assert_eq!(join(&mut isl, 3), Ok(1));
        for i in 0..400 {
            let cmd = CompanionCommand {
                move_x: if i % 90 < 45 { 1.0 } else { -1.0 },
                attack: i % 3 == 0,
                pay: i % 50 < 5,
                swap: i % 130 == 0,
                heal: i % 7 == 0,
                sprint: i % 2 == 0,
            };
            set_command(&mut isl, 3, &cmd);
            once(&mut isl, &data, &cmd);
        }
        isl
    };
    assert!(play() == play());
}

/// Allein an der Grenze, der Stock drückt nach außen: Kämpfen, Heilen und Zahlen gehen weiter, die Anzahlung bleibt stehen.
#[test]
fn allein_an_der_grenze_kann_er_alles_weiter() {
    let (data, _, mut isl) = with_companion(1);
    run(&mut isl, &data, &go(1.0), 12.0);
    let w = &mut isl.stages[0];
    let x = w.companions.list[0].x;
    let (site, troop) = (w.new_id(), w.new_id());
    w.sites = vec![crate::state::Site {
        id: site,
        kind: "tower".into(),
        x,
        state: "unpaid".into(),
        ..Default::default()
    }];
    w.troops = vec![crate::state::Troop {
        id: troop,
        kind: "archer".into(),
        x,
        hp: 1.0,
        max_hp: 50.0,
        ..Default::default()
    }];
    (w.hub_level, w.companions.list[0].gold) = (9, 5);
    let all = CompanionCommand {
        move_x: 1.0,
        pay: true,
        attack: true,
        heal: true,
        ..CompanionCommand::default()
    };
    let events = run(&mut isl, &data, &all, 0.5);
    let w = &isl.stages[0];
    assert!(
        w.site(site).expect("Platz").paid_gold >= 2,
        "{:?}",
        w.sites[0].paid_gold
    );
    assert!(!named(&events, "strike").is_empty() && !named(&events, "companionHeal").is_empty());
    let paid = w.sites[0].paid_gold;
    let press = CompanionCommand {
        swap: true,
        ..all.clone()
    };
    let events = once(&mut isl, &data, &press);
    assert_eq!(named(&events, "companionSwapDenied")[0]["reason"], "alone");
    assert!(
        isl.stages[0].sites[0].paid_gold >= paid,
        "auch die Taste kostet keine Anzahlung"
    );
}
