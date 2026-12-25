//! Review-Fixes KS4 (Port von `engine/sim/combat_review_test.go`): Zahlziel-Vorrang, Ziel-Prüfung, Banner je Monarch,
//! Stufenwechsel, Spielstand.

use super::SpotKind;
use super::data::COMBAT_GENERAL;
use super::testutil::{combat_pay, combat_stage, group_ready, run, spawn_soldiers, spot_for};
use crate::enemies::testutil::{DT, build_site, legacy_rules};
use crate::island::testutil::{load_island, must_island, save_json, test_data};
use crate::island::{add_island_player, step_island};

#[test]
fn ausloeser_baner_nicht_von_bauplatz_ueberdeckt() {
    for mode in [super::data::COMBAT_GROUPS, super::data::COMBAT_GENERAL] {
        let (mut w, _, _) = combat_stage(mode);
        w.hub_level = 9;
        let kind = if mode == super::data::COMBAT_GENERAL {
            SpotKind::Banner
        } else {
            spawn_soldiers(&mut w, 2);
            let shield = spot_for(&w, SpotKind::Shield, 0).expect("Schild").x;
            combat_pay(&mut w, 0, shield, 76);
            run(&mut w, 10.0);
            SpotKind::Trigger
        };
        let spot = spot_for(&w, kind, 1).expect("Zahlziel");
        // Turm-Bauplatz in Zahl-Reichweite, außerhalb von spotClearUnits (sonst wiche das Ziel aus, B-941)
        let s = crate::world::empty_site(&mut w, "tower", spot.x - 1.6);
        w.sites.push(s);
        w.players[1].x = spot.x;
        let tg = crate::economy::find_pay_target(&w, &super::testutil::vals(&w), None, &w.players[1]);
        let covered = !matches!(&tg, Some(crate::economy::PayTarget::Combat { spot: s, .. }) if s.kind == kind);
        assert!(!covered, "{mode}: Zahlziel {tg:?} überdeckt vom Bauplatz");
    }
}

#[test]
fn ausloeser_nur_mit_ziel() {
    let (mut w, l) = group_ready();
    w.portals = vec![w.hub_x - 40.0]; // kein Portal und kein Gegner auf der rechten Seite
    w.portal_hp.truncate(1);
    let before = w.players[1].gold;
    let x = spot_for(&w, SpotKind::Trigger, 1).map_or(0.0, |s| s.x); // Go: `spotFor(w, "trigger", 1).X`
    super::testutil::combat_pay(&mut w, 1, x, 30);
    assert!(
        w.players[1].gold == before && w.troops[l].sortie == 0.0,
        "Auslöser ohne Ziel nahm Gold"
    );
}

#[test]
fn banner_schluessel_je_monarch() {
    let (w, _, _) = combat_stage(COMBAT_GENERAL);
    let s = spot_for(&w, SpotKind::Banner, 1).expect("Banner");
    assert_ne!(
        s.key(&w.players[0]),
        s.key(&w.players[1]),
        "Banner-Schlüssel muss je Monarch verschieden sein"
    );
    assert_eq!(s.key(&w.players[1]), "banner:1:1");
}

#[test]
fn schluessel_von_schild_und_ausloeser_ohne_monarch() {
    let (w, _, _) = combat_stage(super::data::COMBAT_GROUPS);
    let trigger = spot_for(&w, SpotKind::Trigger, -1).expect("Auslöser links");
    assert_eq!(trigger.key(&w.players[0]), "trigger:-1");
    assert_eq!(trigger.key(&w.players[1]), "trigger:-1");
    let shield = spot_for(&w, SpotKind::Shield, 0).expect("Schild");
    assert_eq!(shield.key(&w.players[0]), "shield:0");
}

#[test]
fn banner_bleibt_beim_stufenwechsel_am_tor() {
    let data = test_data();
    let mut isl = must_island(&data, "banner-wechsel", &[0, 1]);
    for _ in 0..2 {
        add_island_player(&mut isl, 0);
    }
    for (w, kind) in isl.stages.iter_mut().zip(["stairsDown", "stairsUp"]) {
        legacy_rules(w); // Go-Regel; nativ zieht das Banner ab NW10.2 mit
        w.cycle_speed = 0.0;
        build_site(w, kind);
    }
    let w = &mut isl.stages[0];
    let stairs = w.sites.iter().find(|s| s.kind == "stairsDown").expect("Treppe").x;
    for p in &mut w.players {
        (p.x, p.vx, p.banner, p.banner_out) = (stairs, 0.0, 1, true);
    }
    // Ohne native Regeln geht hinunter, wer lange genug an der Treppe steht.
    let seconds = isl.stages[0].vals.as_ref().map_or(0.0, |v| v.hub.travel.seconds);
    for _ in 0..(2.0 * seconds / DT) as usize {
        if isl.stages[1].players.len() < 2 {
            step_island(&mut isl, &[], &data.difficulty, DT);
        }
    }
    assert_eq!(isl.stages[1].players.len(), 2, "beide sind unten");
    for p in &isl.stages[1].players {
        assert_eq!((p.banner, p.banner_out), (0, false), "Monarch {}", p.index);
    }
}

#[test]
fn gruppenfuehrer_und_schild_im_spielstand() {
    let data = test_data();
    let mut isl = must_island(&data, "stand-gruppe", &[0]);
    for _ in 0..2 {
        add_island_player(&mut isl, 0);
    }
    let w = &mut isl.stages[0];
    spawn_soldiers(w, 4);
    let lead = w.troops.last_mut().expect("Soldat");
    (lead.leader, lead.group) = (true, lead.id);
    w.combat.shields = 2;
    let loaded = load_island(&data, &save_json(&isl, "2026-11-15T10:00:00Z"));
    let w = &loaded.stages[0];
    let leaders: Vec<_> = w.troops.iter().filter(|t| t.leader).collect();
    assert_eq!((leaders.len(), w.combat.shields), (1, 2));
    assert_eq!(leaders[0].group, leaders[0].id, "Gruppe aus dem Führer gebildet");
}
