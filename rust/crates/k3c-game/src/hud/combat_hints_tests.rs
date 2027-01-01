//! Hinweise an Horn und Banner (NW10.6, B-1398): nur am eigenen Zahlziel, je Monarch getrennt.

use crate::hud::hints::{HintKind, action_hint, hint_text};
use crate::view::simview::LiveSimView;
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

/// B-1475: Vor einem Lager nennt der Hinweis die Zahlen von heute, auch wenn es leer ist; für jeden Monarchen am Lager.
#[test]
fn lager_hinweis_nennt_die_zahlen_von_heute() {
    let camp = |taken: i64| k3c_sim::state::Camp {
        x: 40.0,
        taken,
        ..Default::default()
    };
    let at = |index: i64, x: f64| k3c_sim::state::Player {
        index,
        x,
        ..Default::default()
    };
    let hint = |w: &World, p| {
        let k = crate::hud::hints::action_hint("de", w, &p, &crate::view::simview::LiveSimView);
        (k.kind, k.n, k.name.clone(), crate::hud::hints::hint_text(&k))
    };
    let mut w = World {
        camps: vec![camp(1)],
        troops: vec![k3c_sim::state::Troop {
            id: 1,
            x: 40.0,
            anchor_x: 40.0,
            kind: "citizen".to_string(),
            wild: true,
            ..Default::default()
        }],
        ..Default::default()
    };
    for index in [0, 1] {
        let (kind, taken, total, text) = hint(&w, at(index, 41.0));
        assert_eq!(
            (kind, taken, total.as_str()),
            (HintKind::Camp, 1, "2"),
            "Spieler {index}"
        );
        assert!(text.contains('1') && text.contains('2'), "{text}");
    }
    assert_eq!(hint(&w, at(0, 60.0)).0, HintKind::None, "abseits kein Hinweis");
    w.troops.clear();
    w.camps = vec![camp(0)];
    let (kind, _, total, text) = hint(&w, at(0, 40.0));
    assert_eq!((kind, total.as_str()), (HintKind::Camp, "0"), "leeres Lager");
    assert!(!text.is_empty());
}
