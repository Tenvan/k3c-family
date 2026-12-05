//! Tests zu `bottle/mod.rs` an ganzen Inseln (B-971 AC-07, AC-08): Spielstand mit Flasche und Markierung, Inselwechsel,
//! Insel ohne Tiefe 0 und unveränderte Zufallsfolgen der Stufe.

use super::*;
use crate::island::switch_testutil::{gate_island, test_islands};
use crate::island::testutil::{DT, count, island_json, load_island, new_island, save_json, test_data};
use crate::island::{next_island, step_island};
use crate::state::Event;

/// Rechnet die Insel bis zum Tag `day` (höchstens `limit` Takte) und sammelt die Ereignisse aller Stufen.
fn run_to_day(isl: &mut Island, data: &Data, day: i64, limit: usize) -> Vec<Event> {
    let mut out = Vec::new();
    for _ in 0..limit {
        if isl.stages[0].cycle.day >= day {
            break;
        }
        step_island(isl, &[], &data.difficulty, DT);
        for w in &isl.stages {
            out.extend(w.events.iter().cloned());
        }
    }
    out
}

/// Die Stufen als JSON ohne Ereignisse (der Zustand ohne die Flaschen-Meldungen).
fn state_without_events(isl: &Island) -> Vec<String> {
    let mut c = isl.clone();
    for w in &mut c.stages {
        w.events.clear();
    }
    island_json(&c)
}

#[test]
fn spielstand_mit_flasche_und_markierung_laedt_byte_gleich() {
    // AC-07: liegende Flasche und laufende Markierung (Zielart, Stufe, Ort) überstehen Speichern und Laden
    let data = test_data();
    let mut isl = new_island(&data, "flasche-save", &[0, 1]);
    for (ashore, target) in [(Some(12.0), None), (None, Some(BottleTarget { stage: 1, x: 40.0 }))] {
        isl.stages[0].bottle.ashore = ashore;
        isl.stages[0].bottle.target = target;
        isl.stages[0].bottle.last_day = Some(3);
        isl.stages[0].bottle.found = 2;
        let raw = save_json(&isl, "2026-12-05T00:00:00Z");
        let back = load_island(&data, &raw);
        assert_eq!(save_json(&back, "2026-12-05T00:00:00Z"), raw, "byte-gleich");
        for w in &back.stages {
            assert_eq!(w.bottle.ashore, ashore, "Flasche in jeder Stufe");
            assert_eq!(w.bottle.target, target, "Markierung in jeder Stufe");
            assert_eq!(w.bottle.kind, BottleTargetKind::Chest);
            assert_eq!(w.bottle.found, 2);
        }
    }
}

#[test]
fn inselwechsel_verwirft_flasche_und_markierung_zaehler_zieht_mit() {
    // AC-07 / R8: die neue Insel beginnt ohne Flasche, Markierung und Rhythmus; der Zähler der Kampagne bleibt
    let data = test_data();
    let (w, def) = test_islands(&data);
    let mut cur = gate_island(&data, &w, 1);
    for s in &mut cur.stages {
        s.bottle.ashore = Some(9.0);
        s.bottle.target = Some(BottleTarget { stage: 1, x: 20.0 });
        s.bottle.last_day = Some(5);
        s.bottle.found = 3;
    }
    let next = next_island(&data, &cur, &def).expect("nächste Insel");
    for s in &next.stages {
        assert_eq!(s.bottle.ashore, None, "Flasche verfällt");
        assert_eq!(s.bottle.target, None, "Markierung verfällt");
        assert_eq!(s.bottle.last_day, None, "Rhythmus zählt ab Ankunft");
        assert_eq!(s.bottle.found, 3, "Zähler zieht mit");
    }
}

#[test]
fn insel_ohne_tiefe_null_bekommt_nie_eine_flasche() {
    // AC-08: ohne Stufe der Tiefe 0 keine Konfiguration und keine Flasche, auch nach Tag firstDay
    let data = test_data();
    let mut isl = new_island(&data, "flasche-tief", &[1, 2]);
    assert!(isl.stages.iter().all(|w| w.bottle_cfg.is_none()));
    let ev = run_to_day(&mut isl, &data, data.bottle.first_day + 2, 200_000);
    assert!(isl.stages[0].cycle.day >= data.bottle.first_day + 2, "Tage vergangen");
    assert_eq!(count(&ev, "bottleAshore"), 0);
    assert!(isl.stages.iter().all(|w| w.bottle.ashore.is_none()));
}

#[test]
fn zufallsfolgen_der_stufe_mit_und_ohne_flaschenpost_gleich() {
    // AC-08: Die Flasche würfelt aus eigenem Strom; Level, Wellen und Zufall der Stufen bleiben gleich
    let data = test_data();
    let mut mit = new_island(&data, "flasche-rng", &[0, 1]);
    let mut ohne = mit.clone();
    for w in &mut ohne.stages {
        w.bottle_cfg = None;
    }
    let day = data.bottle.first_day + 1;
    let ev = run_to_day(&mut mit, &data, day, 200_000);
    run_to_day(&mut ohne, &data, day, 200_000);
    assert!(count(&ev, "bottleAshore") > 0, "die Flasche ist erschienen");
    assert_eq!(state_without_events(&mit), state_without_events(&ohne));
    for (a, b) in mit.stages.iter().zip(&ohne.stages) {
        let (mut ra, mut rb) = (a.rng.clone(), b.rng.clone());
        for _ in 0..8 {
            assert_eq!(ra.next().to_bits(), rb.next().to_bits(), "Zufallsstrom der Stufe");
        }
    }
}
