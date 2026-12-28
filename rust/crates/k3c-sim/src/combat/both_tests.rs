//! Tests zu Horn und Banner nebeneinander (NW10.1, B-1398, docs/rules/kampf.md § 3): Zahlstellen, Gefolge, Rückruf; mit
//! zwei Monarchen.

use super::squad::{group_count, recall_groups, send_groups, step_groups};
use super::testutil::{both_stage, combat_pay, spawn_soldiers, spot_for, squad_size, take_banner_at, troop, vals};
use super::{SpotKind, combat_payable, squad_active, step_combat};
use crate::economy::{PayTarget, find_pay_target};
use crate::state::{Crown, Player, Site, World};

/// Ein Führer mit `n` Soldaten am rechten Tor (Index des Führers).
fn horn_group(w: &mut World, n: usize) -> usize {
    let l = troop(w, "warrior", 9.0, 1.0);
    let id = w.troops[l].id;
    w.troops[l].leader = true;
    w.troops[l].group = id;
    for m in spawn_soldiers(w, n) {
        w.troops[m].group = id;
    }
    l
}

fn events<'a>(w: &'a World, kind: &'a str) -> impl Iterator<Item = &'a crate::state::Event> {
    w.events
        .iter()
        .filter(move |e| e.get("type").and_then(|t| t.as_str()) == Some(kind))
}

#[test]
fn horn_und_banner_stehen_je_seite_nebeneinander() {
    let (w, _, _) = both_stage();
    let v = vals(&w);
    for side in [-1, 1] {
        let horn = spot_for(&w, SpotKind::Trigger, side).expect("Horn").x;
        let banner = spot_for(&w, SpotKind::Banner, side).expect("Banner").x;
        assert_eq!((banner - horn) * side as f64, v.folk.banner_offset_units);
        assert!(
            (banner - horn).abs() > 2.0 * v.economy.pay_range_units,
            "Zahlbereiche getrennt"
        );
    }
}

#[test]
fn ohne_native_regeln_gibt_es_kein_banner() {
    let (mut w, _, _) = both_stage();
    crate::enemies::testutil::legacy_rules(&mut w);
    assert!(spot_for(&w, SpotKind::Trigger, 1).is_some());
    assert!(spot_for(&w, SpotKind::Banner, 1).is_none());
}

#[test]
fn banner_nur_mit_freiem_kaempfer_und_ohne_eigenes_banner() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    let s = spot_for(&w, SpotKind::Banner, 1).expect("Banner");
    assert!(!combat_payable(&w, &v, &w.players[0], &s), "niemand da");
    let a = troop(&mut w, "archer", 0.0, 1.0);
    assert!(combat_payable(&w, &v, &w.players[0], &s));
    w.troops[a].group = 99;
    assert!(!combat_payable(&w, &v, &w.players[0], &s), "der Schütze ist vergeben");
    w.troops[a].group = 0;
    w.players[0].banner = -1;
    assert!(!combat_payable(&w, &v, &w.players[0], &s), "er trägt schon eins");
    assert!(combat_payable(&w, &v, &w.players[1], &s), "der andere darf");
}

#[test]
fn zwei_monarchen_fuehren_gefolge_neben_einer_horn_gruppe() {
    let (mut w, _, _) = both_stage();
    let l = horn_group(&mut w, 3);
    spawn_soldiers(&mut w, 10);
    for _ in 0..10 {
        troop(&mut w, "archer", 0.0, 1.0);
    }
    take_banner_at(&mut w, 0);
    take_banner_at(&mut w, 1);
    let v = vals(&w);
    for _ in 0..12 {
        step_combat(&mut w, &v);
    }
    assert_eq!((w.players[0].banner, w.players[1].banner), (1, 1));
    assert_eq!((squad_size(&w, 0), squad_size(&w, 1)), ((5, 5), (5, 5)));
    assert_eq!(group_count(&w, l), 3, "die Horn-Gruppe bleibt");
    {
        let v = vals(&w);
        send_groups(&mut w, &v, 1.0)
    };
    step_combat(&mut w, &v);
    let (id0, id1) = (w.players[0].id, w.players[1].id);
    w.players[0].crown = Some(Crown::default());
    step_combat(&mut w, &v);
    assert_eq!(w.players[0].banner, 0, "ohne Krone geht das Banner zurück");
    assert!(w.troops.iter().all(|t| t.group != id0));
    assert_eq!(w.troops.iter().filter(|t| t.group == id1).count(), 10);
    assert!(squad_active(&w, &v, &w.troops[l]) && group_count(&w, l) == 3);
}

#[test]
fn gefolge_nimmt_keinen_schildholer_und_schuetzen_am_boden_zuerst() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    let fetch = troop(&mut w, "warrior", 9.0, 1.0);
    w.troops[fetch].shield_fetch = true;
    let up = troop(&mut w, "archer", 9.0, 1.0);
    w.troops[up].tower_id = Some(4242);
    let down = troop(&mut w, "archer", 0.0, 1.0);
    w.players[0].banner = 1;
    w.players[0].x = spot_for(&w, SpotKind::Banner, 1).expect("Banner").x;
    let pid = w.players[0].id;
    step_combat(&mut w, &v);
    assert_eq!((w.troops[up].group, w.troops[down].group), (0, pid), "Boden vor Turm");
    step_combat(&mut w, &v);
    assert_eq!((w.troops[up].group, w.troops[up].tower_id), (pid, None));
    assert_ne!(w.troops[fetch].group, pid, "Schildholer nie");
}

/// B-1453: Ohne Treppe ist das Gefolge hinter dem Tor weg, auch wenn der Monarch nie weit ausgerückt war; je Spieler für sich.
#[test]
fn hinter_der_mauer_ist_das_gefolge_weg() {
    let (mut w, _, right) = both_stage();
    let v = vals(&w);
    spawn_soldiers(&mut w, 2);
    let spot = spot_for(&w, SpotKind::Banner, 1).expect("Banner").x;
    for p in &mut w.players {
        (p.banner, p.x) = (1, spot);
    }
    step_combat(&mut w, &v);
    w.players[0].x = right - 1.0;
    step_combat(&mut w, &v);
    assert_eq!((w.players[0].banner, squad_size(&w, 0)), (0, (0, 0)));
    assert_eq!(w.players[1].banner, 1, "der andere behält sein Banner");
}

/// Eine gebaute Treppe nach unten: Dann darf das Gefolge vor dem Ausrücken in den Hof (B-1453).
fn built_stairway(w: &mut World) {
    let mut s = w.sites[0].clone();
    (s.id, s.kind, s.state) = (w.new_id(), "stairsDown".into(), "built".into());
    w.sites.push(s);
}

#[test]
fn gefolge_darf_in_den_hof_und_wird_erst_nach_dem_ausritt_entlassen() {
    let (mut w, _, right) = both_stage();
    let v = vals(&w);
    built_stairway(&mut w);
    spawn_soldiers(&mut w, 1);
    let spot = spot_for(&w, SpotKind::Banner, 1).expect("Banner").x;
    w.players[0].banner = 1;
    w.players[0].x = spot + v.folk.banner_out_units - 0.1;
    step_combat(&mut w, &v);
    w.players[0].x = w.hub_x;
    step_combat(&mut w, &v);
    assert_eq!(
        (w.players[0].banner, squad_size(&w, 0)),
        (1, (1, 0)),
        "im Hof mit Gefolge"
    );
    w.players[0].x = spot + v.folk.banner_out_units + 0.1;
    step_combat(&mut w, &v);
    assert!(w.players[0].banner_out);
    spawn_soldiers(&mut w, 2);
    step_combat(&mut w, &v);
    assert_eq!(squad_size(&w, 0), (1, 0), "unterwegs rückt niemand nach");
    w.players[0].x = right - 1.0;
    step_combat(&mut w, &v);
    assert_eq!(
        (w.players[0].banner, squad_size(&w, 0)),
        (0, (0, 0)),
        "hinter dem Tor entlassen"
    );
}

#[test]
fn banner_wechselt_die_seite_und_bleibt_ohne_mauer() {
    let (mut w, left, _) = both_stage();
    let v = vals(&w);
    built_stairway(&mut w);
    spawn_soldiers(&mut w, 1);
    w.players[0].banner = 1;
    step_combat(&mut w, &v);
    w.players[0].x = left - 1.0;
    step_combat(&mut w, &v);
    assert_eq!(
        (w.players[0].banner, squad_size(&w, 0)),
        (-1, (1, 0)),
        "durch das andere Tor"
    );
    w.players[0].banner_out = true;
    w.players[0].x = w.hub_x;
    w.sites.clear();
    step_combat(&mut w, &v);
    assert_eq!(
        (w.players[0].banner, squad_size(&w, 0)),
        (-1, (1, 0)),
        "ohne Mauer kein Entlassen"
    );
}

#[test]
fn horn_ruft_alle_gruppen_der_seite_zurueck() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    let (a, b) = (horn_group(&mut w, 1), horn_group(&mut w, 1));
    let s = spot_for(&w, SpotKind::Trigger, 1).expect("Horn");
    assert!(!s.state_for(&w, &v, &w.players[0]).recall);
    combat_pay(&mut w, 0, s.x, 20);
    assert_eq!((w.troops[a].sortie, w.troops[b].sortie), (1.0, 1.0));
    let gold = w.players[1].gold;
    let st = s.state_for(&w, &v, &w.players[1]);
    assert!(st.recall && !st.payable, "vor Ablauf der Sperre");
    w.time += v.folk.recall_seconds;
    assert!(s.state_for(&w, &v, &w.players[1]).payable);
    w.events.clear();
    let mut seen = false;
    for _ in 0..20 {
        combat_pay(&mut w, 1, s.x, 1);
        if let Some(e) = events(&w, "groupsRecalled").next() {
            assert_eq!((e["side"].as_i64(), e["groups"].as_i64()), (Some(1), Some(2)));
            seen = true;
            break;
        }
    }
    assert!(seen, "Ereignis groupsRecalled");
    assert_eq!(w.players[1].gold, gold - v.economy.combat.trigger_cost);
    assert_eq!((w.troops[a].sortie, w.troops[b].sortie), (0.0, 0.0));
}

#[test]
fn gehaltene_taste_ruft_erst_nach_der_sperre_und_neuer_zahlung_zurueck() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    let l = horn_group(&mut w, 1);
    let s = spot_for(&w, SpotKind::Trigger, 1).expect("Horn");
    troop(&mut w, "archer", 0.0, 1.0); // das Banner wäre zahlbar
    let gold = w.players[0].gold;
    while w.troops[l].sortie == 0.0 {
        combat_pay(&mut w, 0, s.x, 1);
    }
    let sent = w.time;
    let cost = v.economy.combat.trigger_cost;
    while w.time - sent < v.folk.recall_seconds - 0.1 {
        combat_pay(&mut w, 0, s.x, 1);
        assert_eq!(
            (w.troops[l].sortie, w.players[0].gold),
            (1.0, gold - cost),
            "Sperre läuft"
        );
        assert!(
            w.players[0].banner == 0 && w.coins.is_empty(),
            "weder Banner noch Münzen am Boden"
        );
    }
    while w.troops[l].sortie != 0.0 {
        assert!(w.time - sent < v.folk.recall_seconds + 3.0, "kein Rückruf");
        combat_pay(&mut w, 0, s.x, 1);
    }
    assert_eq!(
        w.players[0].gold,
        gold - 2 * cost,
        "der Rückruf kostet den vollen Preis"
    );
    let back = w.time;
    while w.time - back < v.folk.recall_seconds - 0.1 {
        combat_pay(&mut w, 0, s.x, 1);
        assert_eq!(
            (w.troops[l].sortie, w.players[0].gold),
            (0.0, gold - 2 * cost),
            "nicht sofort wieder los"
        );
    }
    assert_eq!(w.players[0].banner, 0);
}

#[test]
fn unterwegs_fuellt_sich_eine_gruppe_nicht_auf() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    let l = horn_group(&mut w, 1);
    spawn_soldiers(&mut w, 1);
    w.troops[l].sortie = 1.0;
    step_groups(&mut w, &v);
    assert_eq!(group_count(&w, l), 1);
    recall_groups(&mut w, 1.0);
    step_groups(&mut w, &v);
    assert_eq!(group_count(&w, l), 2, "am Tor rückt er nach");
}

#[test]
fn naeherer_bauplatz_geht_dem_banner_vor_aber_nicht_dem_horn() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    troop(&mut w, "archer", 0.0, 1.0);
    horn_group(&mut w, 0);
    let banner = spot_for(&w, SpotKind::Banner, 1).expect("Banner").x;
    let horn = spot_for(&w, SpotKind::Trigger, 1).expect("Horn").x;
    let id = w.new_id();
    let place = |x: f64| Site {
        id,
        kind: "tower".into(),
        x,
        state: "unpaid".into(),
        ..Site::default()
    };
    let at = |x: f64| Player {
        x,
        ..w.players[0].clone()
    };
    let (near_banner, near_site) = (at(banner - 0.4), at(banner - 1.4));
    let by_horn = at(horn - 0.8);
    let clear = v.economy.combat.spot_clear_units;
    w.sites.push(place(banner - clear));
    assert_eq!(
        spot_for(&w, SpotKind::Banner, 1).expect("Banner").x,
        banner,
        "Platz liegt frei"
    );
    let kind = |w: &World, p: &Player| match find_pay_target(w, &v, None, p) {
        Some(PayTarget::Combat { spot, .. }) => Some(spot.kind),
        Some(PayTarget::Site(s)) if s == id => None,
        other => panic!("{other:?}"),
    };
    assert_eq!(kind(&w, &near_banner), Some(SpotKind::Banner));
    assert_eq!(kind(&w, &near_site), None, "der Bauplatz ist näher");
    w.sites.pop();
    w.sites.push(place(horn - clear));
    assert_eq!(kind(&w, &by_horn), Some(SpotKind::Trigger), "das Horn geht weiter vor");
}

/// B-1455: Steht das Banner vor einem Baum, bekommt der Baum die Münze; ohne Baum wieder das Banner.
#[test]
fn baum_hinter_dem_banner_laesst_sich_markieren() {
    let (mut w, _, _) = both_stage();
    let v = vals(&w);
    troop(&mut w, "archer", 0.0, 1.0);
    let banner = spot_for(&w, SpotKind::Banner, 1).expect("Banner").x;
    let id = w.new_id();
    w.nodes.push(crate::state::ResourceNode {
        id,
        kind: "tree".into(),
        x: banner,
        ..Default::default()
    });
    let p = Player {
        x: banner - 0.4,
        ..w.players[0].clone()
    };
    let target = find_pay_target(&w, &v, None, &p);
    assert!(matches!(target, Some(PayTarget::Node(n)) if n == id), "{target:?}");
    w.nodes.pop();
    let target = find_pay_target(&w, &v, None, &p);
    assert!(
        matches!(target, Some(PayTarget::Combat { spot, .. }) if spot.kind == SpotKind::Banner),
        "{target:?}"
    );
}

/// B-1553: Auch wer das Banner jenseits der Zahlstelle kauft, bekommt Gefolge; hinter der Zahlstelle ist es frei.
#[test]
fn banner_von_aussen_gekauft_bekommt_gefolge_und_endet_am_bannerplatz() {
    let (mut w, _, _) = both_stage();
    let pi = crate::world::add_player(&mut w);
    spawn_soldiers(&mut w, 2);
    let spot = spot_for(&w, SpotKind::Banner, 1).expect("Banner");
    w.players[pi].x = spot.x + 1.5;
    super::squad::take_banner(&mut w, pi, 1);
    for _ in 0..20 {
        let v = vals(&w);
        super::retinue::step_retinues(&mut w, &v);
    }
    let pid = w.players[pi].id;
    assert!(w.troops.iter().any(|t| t.group == pid), "Gefolge trotz Kauf von außen");
    assert!(w.players[pi].banner_out);
    w.players[pi].x = spot.x - 0.2;
    let v = vals(&w);
    super::retinue::step_retinues(&mut w, &v);
    assert_eq!(w.players[pi].banner, 0, "hinter dem Bannerplatz frei");
}
