//! Spiegel der Welt-Events im Zustand (B-1268): `night_events` führt Überfall, Sandsturm und Nebel nur, wo sie wirken;
//! `dusk_events` kündigt sie in der Abenddämmerung vorher an (B-995, abgeleitet, nie gespeichert).

use super::storm_tests::with_event;
use super::testutil::{moon_island, night_of};
use crate::island::step_island;
use crate::island::testutil::DT;
use crate::state::shared::ActiveEvent;
use crate::state::{CycleInfo, World};
use crate::world::state_mirror::mirror_state;

fn ids(list: &[ActiveEvent]) -> Vec<&str> {
    list.iter().map(|e| e.id.as_str()).collect()
}

/// Die Dämmerung vor der Nacht `n` mit 20 Zyklus-Sekunden Rest.
fn dusk_of(w: &mut World, n: i64) {
    w.cycle = CycleInfo {
        phase: "dusk".into(),
        day: n,
        seconds_left: 20.0,
        ..Default::default()
    };
}

/// Orte, an denen das Event `id` nicht wirkt.
fn without_effect(id: &str) -> Vec<(&'static str, World)> {
    let mut frieden = with_event(id, 5);
    frieden.peace = true;
    let mut tief = with_event(id, 5);
    tief.biome.depth = 1;
    let mut out = vec![("Frieden", frieden), ("unter Tage", tief)];
    if id == "raid" {
        let mut zu = with_event(id, 5);
        zu.portals.clear();
        let mut pool = with_event(id, 5);
        pool.biome.cycle.r#type = "aggressionPool".into();
        out.extend([("ohne Portale", zu), ("ohne Tag/Nacht", pool)]);
    }
    out
}

#[test]
fn nacht_spiegel_fuehrt_welt_events_wo_sie_wirken() {
    for id in ["raid", "sandstorm", "fog"] {
        let mut w = with_event(id, 5);
        mirror_state(&mut w, 0, None);
        assert_eq!(ids(&w.night_events), [id]);
    }
}

#[test]
fn nacht_spiegel_ohne_welt_event_wo_es_nicht_wirkt() {
    for id in ["raid", "sandstorm", "fog"] {
        for (ort, mut w) in without_effect(id) {
            mirror_state(&mut w, 0, None);
            assert_eq!(ids(&w.night_events), [""; 0], "{id}: {ort}");
        }
    }
}

#[test]
fn sandsturm_und_nebel_brauchen_weder_portale_noch_tag_und_nacht() {
    for id in ["sandstorm", "fog"] {
        let mut w = with_event(id, 5);
        w.portals.clear();
        w.biome.cycle.r#type = "aggressionPool".into();
        mirror_state(&mut w, 0, None);
        assert_eq!(ids(&w.night_events), [id]);
    }
}

#[test]
fn vollmond_und_blutmond_bleiben_im_spiegel() {
    for (n, id) in [(7, "fullMoon"), (13, "bloodMoon")] {
        let mut w = with_event("raid", 99);
        night_of(&mut w, n);
        w.peace = true;
        w.biome.depth = 1;
        w.portals.clear();
        mirror_state(&mut w, 0, None);
        assert_eq!(ids(&w.night_events), [id], "wie bisher");
    }
}

#[test]
fn daemmerung_kuendigt_die_welt_events_der_nacht_an() {
    let mut w = with_event("raid", 7);
    w.island_events.as_mut().expect("Insel").nights.insert("fog".into(), 7);
    dusk_of(&mut w, 7);
    mirror_state(&mut w, 0, None);
    assert_eq!(ids(&w.dusk_events), ["raid", "fog"], "ohne den Vollmond der Nacht 7");
    assert_eq!(w.dusk_events[0].seconds_left, 20.0, "Rest der Dämmerung");
    assert!(w.night_events.is_empty(), "die Nacht läuft noch nicht");
    night_of(&mut w, 7);
    mirror_state(&mut w, 0, None);
    assert!(w.dusk_events.is_empty(), "in der Nacht keine Ankündigung");
    dusk_of(&mut w, 8);
    mirror_state(&mut w, 0, None);
    assert!(w.dusk_events.is_empty(), "Nacht 8 hat kein Welt-Event");
}

#[test]
fn daemmerung_ohne_ankuendigung_wo_das_event_nicht_wirkt() {
    for id in ["raid", "sandstorm", "fog"] {
        for (ort, mut w) in without_effect(id) {
            dusk_of(&mut w, 5);
            mirror_state(&mut w, 0, None);
            assert_eq!(ids(&w.dusk_events), [""; 0], "{id}: {ort}");
        }
    }
}

/// Mit echter Insel: nur die Oberfläche kündigt an, und die Ankündigung steht in keinem JSON (Spielstand, Protokoll).
#[test]
fn insel_kuendigt_an_der_oberflaeche_an_und_speichert_es_nicht() {
    let (data, mut isl) = moon_island(5);
    for w in &mut isl.stages {
        let mut v = (*crate::state::links::values(w)).clone();
        for ev in v.events.iter_mut().filter(|e| e.id == "sandstorm") {
            ev.every_nights = 5;
        }
        w.vals = Some(std::sync::Arc::new(v));
    }
    step_island(&mut isl, &[], &data.difficulty, DT);
    assert_eq!(isl.stages[0].cycle.phase, "dusk");
    assert_eq!(ids(&isl.stages[0].dusk_events), ["sandstorm"]);
    assert!(isl.stages[1].dusk_events.is_empty(), "unter Tage nichts");
    let json = serde_json::to_string(&isl.stages[0]).expect("JSON");
    assert!(!json.contains("sandstorm\",\"secondsLeft"), "abgeleitet: {json}");
}
