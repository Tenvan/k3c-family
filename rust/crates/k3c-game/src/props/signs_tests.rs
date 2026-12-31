//! Regeln der Schilder: wer sie wann liest und dass Name und Bild zu Welt und Daten passen.

use super::*;
use crate::props::building_texts::building_texts;
use crate::props::testutil::{FixedSimView, StubSheets, camera, wall_at};

const ALL: (f64, f64) = (-100.0, 100.0);

fn site(id: i64, x: f64) -> Site {
    Site {
        kind: "workshop".into(),
        ..wall_at(id, x, 1, "built")
    }
}

/// Welt mit den Plätzen `at` rechts der Burg.
fn world(at: &[f64]) -> World {
    World {
        hub_x: -50.0,
        unfounded: true,
        sites: at.iter().enumerate().map(|(i, x)| site(i as i64 + 1, *x)).collect(),
        ..World::default()
    }
}

fn king(x: f64) -> Player {
    Player { x, ..Player::default() }
}

/// Der König am Schild des Platzes `i`.
fn at_sign(w: &World, i: usize) -> Player {
    king(sign_of(w, &w.sites[i]).x)
}

fn reads(w: &World, p: &Player) -> Option<i64> {
    read(w, p, ALL, &FixedSimView::default()).map(|s| s.id)
}

/// B-1577: am Schild die Tafel, vor dem Gebäude die Münzen.
#[test]
fn nur_im_stehen_und_am_schild() {
    let w = world(&[10.0]);
    let king_there = at_sign(&w, 0);
    assert_eq!(reads(&w, &king_there), Some(1), "am Schild");
    for x in [8.5, 10.0, 11.5] {
        assert_eq!(reads(&w, &king(x)), None, "vor dem Gebäude bei {x}");
    }
    assert_eq!(
        reads(&w, &king(king_there.x - NEAR - 0.1)),
        None,
        "noch nicht am Schild"
    );
    let riding = Player { vx: 3.0, ..king_there };
    assert_eq!(reads(&w, &riding), None, "im Vorbeireiten");
}

#[test]
fn bei_zwei_schildern_gilt_das_naehere() {
    let w = world(&[10.0, 20.0]);
    let (a, b) = (at_sign(&w, 0), at_sign(&w, 1));
    assert_eq!((reads(&w, &a), reads(&w, &b)), (Some(1), Some(2)));
    let w = world(&[10.0, 12.6]);
    let a = at_sign(&w, 0).x;
    assert_eq!(reads(&w, &king(a)), Some(1));
    assert_eq!(reads(&w, &king(12.1)), None, "vor dem zweiten Haus zahlt er");
}

#[test]
fn nachts_mit_gegnern_im_bild_bleibt_sie_zu() {
    let mut w = world(&[10.0]);
    w.enemies = vec![Enemy {
        x: 30.0,
        hp: 5.0,
        ..Enemy::default()
    }];
    w.cycle.phase = "day".into();
    assert_eq!(reads(&w, &at_sign(&w, 0)), Some(1), "am Tag offen");
    w.cycle.phase = "night".into();
    assert_eq!(reads(&w, &at_sign(&w, 0)), None);
    let near = read(&w, &at_sign(&w, 0), (0.0, 20.0), &FixedSimView::default());
    assert!(near.is_some(), "Gegner außerhalb dieser Bildhälfte");
    w.enemies[0].hp = 0.0;
    assert_eq!(reads(&w, &at_sign(&w, 0)), Some(1), "besiegt");
}

/// In Mine, Eisenstollen und Kristallhöhle kommen Wellen zu jeder Zeit.
#[test]
fn mit_aggressionspool_zaehlt_jeder_gegner_der_nicht_flieht() {
    let mut w = world(&[10.0]);
    w.biome.cycle.r#type = "aggressionPool".into();
    w.cycle.phase = "day".into();
    w.enemies = vec![Enemy {
        x: 30.0,
        hp: 5.0,
        ..Enemy::default()
    }];
    assert_eq!(reads(&w, &at_sign(&w, 0)), None, "Kampf am Tag");
    w.enemies[0].fleeing = true;
    assert_eq!(reads(&w, &at_sign(&w, 0)), Some(1), "er flieht");
    (w.enemies[0].fleeing, w.enemies[0].x) = (false, 300.0);
    assert_eq!(reads(&w, &at_sign(&w, 0)), Some(1), "außerhalb des Bilds");
}

/// Am leeren Platz hängt das Zeichen der Bauart; es leuchtet, wenn der Platz Münzen nimmt, am Gründungsplatz immer.
#[test]
fn das_schild_am_leeren_platz_zeigt_die_bauart() {
    let mut w = world(&[10.0]);
    for (kind, state, want) in [
        ("tower", "unpaid", Some("wehr")),
        ("workshop", "unpaid", Some("siedlung")),
        ("stairsDown", "unpaid", Some("treppe")),
        (FOUNDATION, "unpaid", Some("siedlung-hell")),
        ("tower", "waitingWorker", None),
        ("tower", "built", None),
    ] {
        (w.sites[0].kind, w.sites[0].state) = (kind.into(), state.into());
        let mut p = Planner::new(Some(StubSheets::rc()));
        p.signs(&w, None, &camera(10.0));
        let got: Vec<_> = p.body.iter().skip(1).map(|i| i.look.anim).collect();
        assert_eq!(got, want.into_iter().collect::<Vec<_>>(), "{kind} {state}");
    }
}

#[test]
fn die_tafel_ersetzt_die_anderen_schilder_bis_sie_zu_ist() {
    let mut r = Readers::default();
    let s = Sign {
        id: 4,
        x: 1.0,
        at: 3.0,
        top: TOP,
    };
    assert_eq!(r.step(0, Some(s), 1.0), Some(4));
    assert_eq!(r.step(1, None, 1.0), None, "der andere König sieht seine Schilder");
    assert_eq!(r.step(0, None, 1.0 + 0.5 * CLOSING), Some(4), "klappt noch zu");
    assert_eq!(r.step(0, None, 1.1 + CLOSING), None);
}

#[test]
fn am_gebaeude_steht_genau_ein_schild() {
    let mut w = world(&[10.0]);
    for (id, biome, want) in [
        ("standard", "forest", "objekte/infoschild-wald"),
        ("nil", "forest", "objekte/infoschild-nil"),
        ("nil", "mine", "objekte/infoschild-mine"),
    ] {
        (w.world_id, w.biome.id) = (id.into(), biome.into());
        for open in [false, true] {
            let mut p = Planner::new(Some(StubSheets::rc()));
            p.reading = open.then_some(1);
            p.signs(&w, None, &camera(10.0));
            let got: Vec<_> = p.body.iter().map(|i| (i.look.asset, i.look.anim)).collect();
            assert_eq!(got, [(want, if open { "offen" } else { "idle" })]);
        }
    }
}

/// B-1586: Burg und Haus daneben teilen sich ein Schild. Es öffnet für beide, je nachdem, zu wem hin der König steht.
#[test]
fn burg_und_nachbar_teilen_sich_ein_schild() {
    for level in 1..=5 {
        let mut w = world(&[0.0]);
        (w.unfounded, w.hub_level, w.hub_x, w.castle.x, w.castle.id) = (false, level, 0.0, 0.0, 99);
        let width = |w: &World| widths().castle(&w.world_id, level) / 2.0;
        w.sites[0].x = -width(&w) - 0.5 - widths().width(&w.world_id, "workshop").expect("Breite") / 2.0;
        let (house, castle) = (sign_of(&w, &w.sites[0]), castle_sign_of(&w).expect("Burg"));
        assert_eq!(house.x, castle.x, "Stufe {level}");
        for (reading, want) in [(None, "idle"), (Some(1), "offen"), (Some(99), "offen")] {
            let mut p = Planner::new(Some(StubSheets::rc()));
            p.reading = reading;
            p.signs(&w, None, &camera(castle.x));
            let got: Vec<_> = p.body.iter().map(|i| i.look.anim).collect();
            assert_eq!(got, [want], "Stufe {level}: genau ein Schild");
        }
        assert_eq!(reads(&w, &king(castle.x + 0.3)), Some(99), "zur Burg hin");
        assert_eq!(reads(&w, &king(castle.x - 0.3)), Some(1), "zur Werkstatt hin");
        w.sites.clear();
        assert_eq!(castle_sign_of(&w).expect("Burg").x, -width(&w) - BESIDE, "ohne Nachbar");
    }
}

/// AC-01: Name, Zweck und Wirkung stehen in beiden Sprachen da, der Name ist der aus `data/buildings.json`.
#[test]
fn texte_vollstaendig_und_namen_wie_in_den_daten() {
    let raw = Source::Embedded.read("buildings.json").expect("buildings.json");
    let data: serde_json::Map<String, serde_json::Value> = serde_json::from_str(&raw).expect("JSON");
    let texts = &building_texts().buildings;
    for (kind, t) in texts {
        for b in [&t.name, &t.purpose, &t.gain] {
            assert!(!b.de.is_empty() && !b.en.is_empty(), "{kind}");
        }
        // Die Burg heißt je Hub-Stufe anders
        if let Some(d) = data.get(kind).filter(|_| kind != "castle") {
            assert_eq!(t.name.de, d["name"], "{kind}");
        }
    }
    for kind in data.keys() {
        assert!(texts.contains_key(kind), "{kind} ohne Text");
    }
}
