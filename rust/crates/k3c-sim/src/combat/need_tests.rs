//! Was am Horn fehlt (NW16.1, B-1243): je Grund ein Fall, `None`, sobald das Horn Münzen nimmt.

use super::testutil::{both_stage, combat_stage, spot_for, troop, vals};
use super::{SpotKind, TriggerNeed, combat_payable, trigger_need};
use crate::state::World;

/// Der Grund am rechten Horn; nimmt es Münzen, muss er fehlen.
fn need(w: &World) -> Option<TriggerNeed> {
    let v = vals(w);
    let s = spot_for(w, SpotKind::Trigger, 1).expect("Horn");
    let need = trigger_need(w, &v, &s);
    assert!(
        need.is_none() || !combat_payable(w, &v, &w.players[0], &s),
        "{need:?} trotz Zahlziel"
    );
    need
}

/// Ein Führer an der Seite `side`.
fn leader(w: &mut World, side: f64) -> usize {
    let l = troop(w, "warrior", side * 9.0, side);
    w.troops[l].leader = true;
    w.troops[l].group = w.troops[l].id;
    l
}

#[test]
fn ohne_fuehrer_nennt_das_horn_den_ersten_schritt() {
    let (mut w, _, _) = both_stage();
    let min = vals(&w).economy.combat.shield_min_hub_level;
    assert_eq!(need(&w), Some(TriggerNeed::Warrior));
    w.combat.shields = 1;
    assert_eq!(need(&w), Some(TriggerNeed::Warrior), "das Schild holt niemand");
    w.combat.shields = 0;
    let t = troop(&mut w, "warrior", 5.0, 1.0);
    assert_eq!(need(&w), Some(TriggerNeed::Shield));
    w.combat.shields = 1;
    assert_eq!(need(&w), Some(TriggerNeed::Fetching), "gekauft, noch nicht geholt");
    w.combat.shields = 0;
    w.troops[t].shield_fetch = true;
    assert_eq!(need(&w), Some(TriggerNeed::Fetching), "unterwegs zum Gestell");
    w.hub_level = min - 1;
    assert_eq!(need(&w), Some(TriggerNeed::HubLevel(min)));
}

#[test]
fn fuehrer_der_anderen_seite_zaehlt_nicht() {
    let (mut w, _, _) = both_stage();
    leader(&mut w, -1.0);
    assert_eq!(need(&w), Some(TriggerNeed::Warrior));
    let other = troop(&mut w, "warrior", -5.0, -1.0);
    w.combat.shields = 1;
    assert_eq!(need(&w), Some(TriggerNeed::Warrior), "frei nur drüben");
    w.troops[other].shield_fetch = true;
    assert_eq!(need(&w), Some(TriggerNeed::Warrior), "der Holer gehört nach drüben");
    leader(&mut w, 1.0);
    assert_eq!(need(&w), None, "bereit");
}

#[test]
fn ohne_ziel_und_waehrend_der_sperre() {
    let (mut w, _, _) = both_stage();
    let l = leader(&mut w, 1.0);
    w.portals.retain(|x| *x < w.hub_x);
    assert_eq!(need(&w), Some(TriggerNeed::Target));
    w.troops[l].sortie = 1.0;
    assert_eq!(need(&w), None, "das Horn ruft zurück");
    w.combat.horn_at[1] = Some(w.time);
    assert_eq!(need(&w), Some(TriggerNeed::Away), "gerade erst losgeschickt");
    w.portals.push(w.hub_x + 40.0);
    w.troops[l].sortie = 0.0;
    assert_eq!(need(&w), None, "nach dem Rückruf nur kurz gesperrt");
}

#[test]
fn ohne_native_regeln_gibt_es_keinen_rueckruf() {
    let (mut w, _, _) = combat_stage("groups");
    let l = leader(&mut w, 1.0);
    assert_eq!(need(&w), None);
    w.troops[l].sortie = 1.0;
    assert_eq!(need(&w), Some(TriggerNeed::Away));
}
