//! Am Horn steht der erste fehlende Schritt (NW16.1, B-1243), je Monarch getrennt.

use super::combat_hints_tests::{hint, stage};
use crate::hud::hints::HintKind;
use k3c_sim::combat::TriggerNeed;
use k3c_sim::state::{Site, World};
use std::sync::Arc;

fn kind(w: &World, i: usize) -> HintKind {
    hint("de", w, i).0
}

/// Die Stufe ohne Truppen: Am Horn fehlt der Krieger.
fn empty_stage() -> World {
    let mut w = stage();
    w.troops.clear();
    w
}

#[test]
fn jeder_grund_hat_seinen_text() {
    let mut w = stage();
    let both = |w: &World| (hint("de", w, 0).1, hint("en", w, 0).1);
    let is = |w: &World, de: &str, en: &str| assert_eq!(both(w), (de.to_string(), en.to_string()));
    w.players[0].gold = 1;
    is(
        &w,
        "Zu wenig Gold für das Horn: 2 nötig",
        "Not enough gold for the horn: 2 needed",
    );
    w.portals.clear();
    is(&w, "Kein Ziel auf dieser Seite", "No target on this side");
    w.troops[0].sortie = 1.0;
    w.combat.horn_at[1] = Some(w.time);
    is(&w, "Die Gruppen sind schon draußen", "The groups are already out");
    w.troops.remove(0);
    w.hub_level = 2;
    is(
        &w,
        "Kein Gruppenführer auf dieser Seite: Schild an der Burg kaufen",
        "No group leader on this side: buy a shield at the castle",
    );
    w.combat.shields = 1;
    is(
        &w,
        "Ein Krieger holt noch sein Schild",
        "A warrior is still fetching the shield",
    );
    w.troops.clear();
    is(
        &w,
        "Braucht einen freien Krieger für das Schild",
        "Needs a free warrior to carry the shield",
    );
    w.hub_level = 1;
    is(
        &w,
        "Braucht einen Gruppenführer mit Schild (Burg ab Hub-Stufe 2)",
        "Needs a group leader with a shield (castle, hub level 2)",
    );
}

#[test]
fn nur_im_stand_und_nur_in_reichweite() {
    let mut w = empty_stage();
    assert!(matches!(kind(&w, 0), HintKind::HornNeeds(_)));
    w.players[0].vx = -4.0;
    assert_eq!(kind(&w, 0), HintKind::None, "reitet vorbei");
    w.players[0].vx = 0.0;
    w.players[0].x += 2.5;
    assert_eq!(kind(&w, 0), HintKind::None, "zu weit weg");
}

#[test]
fn zwei_monarchen_getrennt_und_angezahltes_gold_zaehlt() {
    let mut w = stage();
    w.players[1].x = w.players[0].x;
    w.players[1].gold = 1;
    assert_eq!((kind(&w, 0), kind(&w, 1)), (HintKind::Attack, HintKind::HornGold));
    w.combat.paid.insert("trigger:1".into(), 1);
    assert_eq!(kind(&w, 1), HintKind::Attack, "eine Münze liegt schon da");
    w.troops.remove(0);
    let same = [kind(&w, 0), kind(&w, 1)];
    assert!(same.iter().all(|k| matches!(k, HintKind::HornNeeds(_))), "{same:?}");
}

#[test]
fn grund_am_horn_steht_auch_neben_naeherem_bauplatz() {
    let mut w = empty_stage();
    let horn = w.players[0].x;
    w.players[0].x += 1.0;
    // Eine Ruine schiebt das Horn nicht weiter nach außen
    w.sites.push(Site {
        id: 950,
        kind: "tower".into(),
        state: "unpaid".into(),
        ruin: true,
        x: horn + 1.5,
        ..Site::default()
    });
    assert!(matches!(kind(&w, 0), HintKind::HornNeeds(_)), "der Bauplatz ist näher");
    w.players[0].x = horn;
    assert!(matches!(kind(&w, 0), HintKind::HornNeeds(_)), "das Horn ist näher");
}

#[test]
fn taste_nur_wo_sie_wirkt() {
    for k in [HintKind::Attack, HintKind::Recall, HintKind::Follow, HintKind::Train] {
        assert!(k.acts(), "{k:?}");
    }
    let none = [HintKind::None, HintKind::Lair, HintKind::HornGold, HintKind::NeedsHub];
    for k in none.into_iter().chain([HintKind::HornNeeds(TriggerNeed::Target)]) {
        assert!(!k.acts(), "{k:?}");
    }
}

/// Zwei Monarchen an einem Turm (Stufe 2) und einer Mauer (Stufe 1), weit weg vom Horn; Hub-Stufe 2.
fn towers() -> World {
    let mut w = empty_stage();
    w.hub_level = 2;
    let (hub, wall) = (w.hub_x, w.sites[0].clone());
    w.sites.push(Site {
        id: 960,
        kind: "tower".into(),
        level: 2,
        x: hub - 8.0,
        ..wall.clone()
    });
    w.sites.push(Site {
        id: 961,
        level: 3,
        x: hub - 14.0,
        ..wall
    });
    (w.players[0].x, w.players[1].x) = (hub - 8.0, hub - 14.0);
    w
}

#[test]
fn turm_und_mauer_nennen_die_hub_stufe() {
    let mut w = towers();
    let is = |s: &str| (HintKind::NeedsHub, s.to_string());
    assert_eq!(hint("de", &w, 0), is("Nächster Ausbau ab Hub-Stufe 3"));
    assert_eq!(hint("en", &w, 1), is("Next upgrade at hub level 4"));
    w.hub_level = 3;
    assert_eq!(kind(&w, 0), HintKind::None, "der Turm ist frei");
    assert_eq!(kind(&w, 1), HintKind::NeedsHub, "die Mauer noch nicht");
    w.players[1].vx = 4.0;
    assert_eq!(kind(&w, 1), HintKind::None, "reitet vorbei");
}

#[test]
fn am_ende_der_stufen_kein_hinweis() {
    let mut w = towers();
    let mut v = (**w.vals.as_ref().expect("Wertesatz")).clone();
    v.buildings.get_mut("tower").expect("Turm").levels.truncate(2);
    w.vals = Some(Arc::new(v));
    assert_eq!(kind(&w, 0), HintKind::None, "diese Welt endet bei Stufe 2");
    assert_eq!(kind(&w, 1), HintKind::NeedsHub);
}

/// Das Horn steht 2,5 Units vor der Mauer, dazwischen sind beide in Reichweite: Der Grund am Horn geht vor.
#[test]
fn zwischen_mauer_und_horn_gilt_der_grund_am_horn() {
    let mut w = empty_stage();
    let (wall, horn) = (w.sites[0].x, w.players[0].x);
    w.hub_level = 1;
    w.players[0].x = wall + 0.4 * (horn - wall);
    w.players[1].x = wall + 0.6 * (horn - wall);
    assert!(matches!(kind(&w, 0), HintKind::HornNeeds(_)), "näher an der Mauer");
    assert!(matches!(kind(&w, 1), HintKind::HornNeeds(_)), "näher am Horn");
    w.players[0].x = (wall + horn) / 2.0;
    assert!(matches!(kind(&w, 0), HintKind::HornNeeds(_)), "gleich weit: das Horn");
}
