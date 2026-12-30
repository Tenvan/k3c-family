//! B-1418: Das Schwert im Stein zeigt jedem König, ob er noch ziehen darf, und ein vergeblicher Zug ist zu sehen.

use k3c_sim::state::Player;
use k3c_sim::state::island_ref::IslandEvents;
use serde_json::json;

use super::*;

/// Blutmond-Nacht mit zwei Königen, die noch ziehen dürfen.
fn blood_moon() -> World {
    let mut w = World::default();
    (w.cycle.phase, w.cycle.day) = ("night".into(), 13);
    w.island_events = Some(IslandEvents::default());
    w.players = vec![Player::default(), Player::default()];
    w
}

fn anims(w: &World, viewer: usize, age: Option<f64>) -> Vec<&'static str> {
    let pull = age.map(|age| Pull { player: 0, age });
    parts(w, Some(viewer), pull).iter().map(|(l, _)| l.anim).collect()
}

#[test]
fn jeder_koenig_sieht_seinen_eigenen_versuch() {
    let mut w = blood_moon();
    assert_eq!([anims(&w, 0, None), anims(&w, 1, None)], [["ruf"], ["ruf"]]);
    w.players[0].sword_night = 13;
    assert_eq!([anims(&w, 0, None), anims(&w, 1, None)], [["stand"], ["ruf"]]);
}

#[test]
fn schwert_fehlt_solange_ein_koenig_es_fuehrt() {
    let mut w = blood_moon();
    (w.players[1].king_sword, w.players[1].sword_night) = (true, 13);
    assert!(anims(&w, 1, None).is_empty());
    assert_eq!(parts(&w, Some(0), None)[0].1, GHOST, "der andere darf noch ziehen");
    w.cycle.phase = "dawn".into();
    assert_eq!(anims(&w, 1, None), ["stand"], "am Morgen steckt es wieder");
}

#[test]
fn vergeblicher_zug_ruckt_und_erlischt_nur_fuer_diesen_koenig() {
    let mut w = blood_moon();
    w.players[0].sword_night = 13;
    for viewer in [0, 1] {
        assert_eq!(anims(&w, viewer, Some(0.2)), ["hoch"], "beide sehen den Ruck");
    }
    let glow = |age: f64| {
        parts(&w, Some(0), Some(Pull { player: 0, age }))
            .get(1)
            .map_or(0.0, |p| p.1)
    };
    assert!(glow(0.6) > glow(1.0) && glow(1.0) > 0.0, "das Leuchten vergeht");
    assert_eq!(anims(&w, 0, Some(DARK)), ["stand"]);
    assert_eq!(anims(&w, 1, Some(1.0)), ["ruf"], "der andere darf noch");
}

#[test]
fn nur_ein_vergeblicher_zug_ruckt_und_vergeht() {
    let pull = |won: bool| Event {
        data: json!({"type": "swordPull", "player": 1, "x": 5, "won": won})
            .as_object()
            .unwrap()
            .clone(),
        ..Event::default()
    };
    let mut pulls = Pulls::default();
    pulls.update(1.0, [pull(true)].iter());
    assert_eq!(pulls.last(1.0), None);
    pulls.update(2.0, [pull(false)].iter());
    assert_eq!(pulls.last(2.5), Some(Pull { player: 1, age: 0.5 }));
    pulls.update(2.1 + DARK, [].iter());
    assert_eq!(pulls.last(2.1 + DARK), None);
}

#[test]
fn schwert_fehlt_auch_wenn_es_unter_tage_gefuehrt_wird() {
    let mut w = blood_moon();
    w.players.truncate(1);
    w.players[0].sword_night = 13;
    w.special.swords_elsewhere = 1;
    assert!(anims(&w, 0, None).is_empty(), "Spieler 1 führt es unten");
    w.players[0].sword_night = 0;
    assert_eq!(parts(&w, Some(0), None)[0].1, GHOST, "Spieler 2 darf noch ziehen");
}
