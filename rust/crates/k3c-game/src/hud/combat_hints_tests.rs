//! Hinweise an Horn und Banner (NW10.6, B-1398): nur am eigenen Zahlziel, je Monarch getrennt.

use crate::hud::banner::event_text;
use crate::hud::hints::{HintKind, action_hint, hint_text};
use crate::props::pending::LiveSimView;
use crate::view::frame::Event;
use k3c_sim::combat::{SpotKind, combat_spots};
use k3c_sim::island::create::create_island;
use k3c_sim::state::{Player, Site, Troop, World};

/// Die erste Ebene einer neuen Insel am rechten Tor: ein Führer mit einem Soldaten und ein freier Krieger; Monarch 0 steht
/// am Horn, Monarch 1 am Banner.
pub(super) fn stage() -> World {
    let data = k3c_data::load_all(&k3c_data::Source::Embedded).expect("Daten");
    let hub = k3c_data::Source::Embedded.read("hub.json").expect("hub.json");
    let rules = k3c_level::rules::Rules::from_data(&data, &hub).expect("Regeln");
    let world = k3c_sim::island::worlds::standard_world(&data, &rules).expect("Standard-Welt");
    let isl = create_island(&data, &world, "hinweise", &[0], 1.0, Default::default()).expect("Insel");
    let mut w = isl.stages[0].clone();
    let wall = Site {
        id: 900,
        kind: "wall".into(),
        state: "built".into(),
        x: w.hub_x + 10.0,
        hp: 100.0,
        max_hp: 100.0,
        ..Site::default()
    };
    w.sites = vec![wall];
    w.nodes.clear();
    w.troops = [(901, 901, true), (902, 901, false), (903, 0, false)]
        .map(|(id, group, leader)| Troop {
            id,
            group,
            leader,
            kind: "warrior".into(),
            x: w.hub_x + 5.0,
            anchor_x: w.hub_x + 1.0,
            hp: 50.0,
            max_hp: 50.0,
            ..Troop::default()
        })
        .to_vec();
    let v = w.vals.clone().expect("Wertesatz");
    let spots = combat_spots(&w, &v);
    let at = |kind| {
        spots
            .iter()
            .find(|s| s.kind == kind && s.side == 1)
            .expect("Zahlstelle")
            .x
    };
    w.players = [at(SpotKind::Trigger), at(SpotKind::Banner)]
        .into_iter()
        .enumerate()
        .map(|(i, x)| Player {
            id: 800 + i as i64,
            index: i as i64,
            x,
            gold: 9,
            ..Player::default()
        })
        .collect();
    w
}

pub(super) fn hint(lang: &str, w: &World, i: usize) -> (HintKind, String) {
    let k = action_hint(lang, w, &w.players[i], &LiveSimView);
    (k.kind, hint_text(&k))
}

#[test]
fn zwei_monarchen_sehen_verschiedene_hinweise() {
    let mut w = stage();
    assert_eq!(
        hint("de", &w, 0),
        (HintKind::Attack, "Zum Angriff blasen: 2 Gold".into())
    );
    assert_eq!(hint("de", &w, 1), (HintKind::Follow, "Mir nach!".into()));
    assert_eq!(hint("en", &w, 0).1, "Sound the attack: 2 gold");
    assert_eq!(hint("en", &w, 1).1, "Follow me!");
    w.troops[0].sortie = 1.0;
    assert_eq!(
        hint("de", &w, 0),
        (HintKind::Recall, "Zum Rückzug blasen: 2 Gold".into())
    );
    assert_eq!(hint("en", &w, 0).1, "Sound the retreat: 2 gold");
    assert_eq!(hint("de", &w, 1).0, HintKind::Follow, "das Banner bleibt, wie es ist");
}

#[test]
fn ohne_eigenes_zahlziel_kein_hinweis() {
    let mut w = stage();
    w.players[0].x -= 3.0 * w.vals.as_ref().expect("Wertesatz").economy.pay_range_units;
    w.players[1].banner = 1;
    assert_eq!(hint("de", &w, 0).0, HintKind::None, "zu weit vom Horn");
    assert_eq!(hint("de", &w, 1).0, HintKind::None, "trägt das Banner schon");
}

#[test]
fn rueckzug_hat_einen_meldungstext() {
    let data = serde_json::json!({"type": "groupsRecalled", "side": 1});
    let ev = Event {
        data: data.as_object().expect("Objekt").clone(),
        ..Event::default()
    };
    let e = |lang| event_text(lang, &ev, "");
    assert_eq!((e("de").as_str(), e("en").as_str()), ("Rückzug!", "Retreat!"));
}
