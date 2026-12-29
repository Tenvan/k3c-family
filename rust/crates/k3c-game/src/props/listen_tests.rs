//! Abgeleiteter Zustand je Stufe: offene Truhen, Plätze und Ziele mit Preis.

use std::rc::Rc;

use k3c_sim::state::{Pickup, World};

use super::listen::{Infos, Opening, gone, open_alpha};
use super::sites::Candidate;
use super::testutil::FixedSimView;
use crate::view::frame::{Frame, Stage};

/// Die erste Stufe einer neuen Insel der Standard-Welt.
pub fn island() -> World {
    let mut data = k3c_data::load_all(&k3c_data::Source::Embedded).expect("eingebettete Daten");
    // früheres Layout der Insel 1 (der Fünf-Inseln-Standard gibt ihr 16 Chunks): eine Insel, Hafen auf Platz -7
    let one = r#"{"id":"island1","name":"Insel 1","depths":[0,1,2,3,4],"depthScaling":{"hp":1.5,"damage":1.3,"speed":1.1},"plannedChunks":{"0":[{"slot":-7,"kind":"harbor"}]}}"#;
    data.standard_world.islands = Some(vec![serde_json::from_str(one).expect("Insel")]);
    // ohne die festen Lagerplätze (B-1525), die Tests stammen aus der Zeit der gewürfelten
    if let Some(o) = data.standard_world.overrides.as_mut() {
        o.remove("hub");
    }
    // Die Geschichte der Standard-Welt kennt mehr Etappen als diese eine Insel: nur Etappe 1 bleibt (sonst „Etappe 2 hat keine Insel“).
    if let Some(etappen) = data
        .standard_world
        .story
        .get_mut("etappen")
        .and_then(|v| v.as_object_mut())
    {
        etappen.retain(|k, _| k == "1");
    }
    let hub = k3c_data::Source::Embedded.read("hub.json").expect("hub.json");
    let rules = k3c_level::rules::Rules::from_data(&data, &hub).expect("Regeln");
    let world = k3c_sim::island::worlds::standard_world(&data, &rules).expect("Standard-Welt");
    let isl =
        k3c_sim::island::create::create_island(&data, &world, "plan", &[0], 1.0, Default::default()).expect("Insel");
    isl.stages[0].clone()
}

fn cand(id: i64, x: f64) -> Candidate {
    Candidate { id, x }
}

fn chest(id: i64, x: f64) -> Pickup {
    Pickup {
        id,
        kind: "chest".to_string(),
        x,
    }
}

fn frame(clock: f64, w: Option<&World>) -> Frame {
    Frame {
        clock,
        stages: w
            .map(|w| {
                vec![Stage {
                    index: 0,
                    level: "forest".to_string(),
                    world: Some(Rc::new(w.clone())),
                    ..Default::default()
                }]
            })
            .unwrap_or_default(),
        ..Default::default()
    }
}

#[test]
fn truhe_oeffnet_sich_kurz() {
    let prev = [cand(1, 10.0), cand(2, 20.0)];
    let now = [cand(2, 20.0)];
    let open = gone(Vec::new(), &prev, &now, 5.0);
    assert_eq!(open, vec![Opening { x: 10.0, start: 5.0 }], "aufgehobene Truhe");
    assert!(
        open_alpha(&open[0], 5.1) == 1.0 && open_alpha(&open[0], 5.55) == 0.5 && open_alpha(&open[0], 5.9) == 0.0,
        "offen 0,3 s, dann bis 0,8 s ausgeblendet"
    );
    let open = gone(open, &now, &now, 5.5);
    assert_eq!(open.len(), 1, "läuft noch");
    let open = gone(open, &now, &now, 6.0);
    assert!(open.is_empty(), "nach 0,8 s weg: {open:?}");
}

#[test]
fn listen_je_stufe_und_preisschild() {
    // Listen legt je Stufe `flags` an, `info(1)` kennt keine Stufe, ein Frame ohne Spieler löscht die Stufe.
    let w = island();
    let v = FixedSimView::default();
    let mut d = Infos::default();
    d.listen(&frame(0.0, Some(&w)), &v);
    let info = d.info(0).expect("Zustand der Stufe fehlt");
    assert_eq!(info.flags.len(), w.sites.len());
    assert!(d.info(1).is_none(), "unbekannte Stufe");
    d.listen(&frame(0.0, None), &v);
    assert!(d.info(0).is_none(), "Stufe ohne Spieler fällt aus dem Frame");
}

/// Kommt eine Stufe nach einer Lücke wieder in den Frame, öffnet sich keine Truhe, die inzwischen verschwunden ist.
#[test]
fn wiedereintritt_ohne_offene_truhe() {
    let v = FixedSimView::default();
    let mut w = World {
        pickups: vec![chest(1, 10.0)],
        ..Default::default()
    };
    let mut d = Infos::default();
    d.listen(&frame(1.0, Some(&w)), &v);
    d.listen(&frame(2.0, None), &v);
    w.pickups.clear();
    d.listen(&frame(3.0, Some(&w)), &v);
    assert_eq!(
        d.info(0).expect("Stufe 0").openings.len(),
        0,
        "Truhen öffnen sich nach dem Wiedereintritt"
    );
    w.pickups = vec![chest(2, 12.0)];
    d.listen(&frame(3.0, Some(&w)), &v);
    w.pickups.clear();
    d.listen(&frame(3.0, Some(&w)), &v);
    assert_eq!(
        d.info(0).expect("Stufe 0").openings.len(),
        1,
        "aufgehobene Truhe im laufenden Frame: erwartet 1"
    );
}

#[test]
fn preisziel_am_sichtbaren_platz_und_flag_ohne_welt() {
    use super::listen::info_flag;
    use super::testutil::wall_at;
    let v = FixedSimView {
        payable: true,
        gold_left: (5, true),
        ..Default::default()
    };
    // paid_gold > 0: `site_visible` ist sofort wahr (die Hub-Stufe des Platzes rechnet erst RU18).
    let mut site = wall_at(7, 10.0, 0, "unpaid");
    site.paid_gold = 1;
    let w = World {
        sites: vec![site],
        players: vec![k3c_sim::state::Player {
            x: 10.5,
            ..Default::default()
        }],
        hub_level: 1,
        ..Default::default()
    };
    let mut d = Infos::default();
    d.listen(&frame(0.0, Some(&w)), &v);
    let info = d.info(0).expect("Stufe 0");
    assert_eq!(info.flags.len(), 1);
    assert!(info.flags[0].payable && info.flags[0].gold_left == 5);
    assert_eq!(info.cands, vec![cand(7, 10.0)], "sichtbarer, bezahlbarer Platz");
    assert!(info_flag(None, 3).visible, "ohne Zustand sichtbar");
}
