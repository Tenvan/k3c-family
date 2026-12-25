//! Tests aus `saver_test.go` (B-276, N1/AC-03). Abweichung: Rust hat keine Schreib-Goroutine, der Standard-Schreiber
//! `InlineWriter` schreibt im Tick. Gos Prüfung „Tick wartet nicht auf die Datei“ (`blockStore`) und „Herunterfahren
//! wartet auf die laufende Speicherung“ (`firstBlockStore`) entfallen; geprüft wird die Reihenfolge, die ohne Thread
//! bleibt: erst der Zustand, dann die Datei, das Ereignis `saved` im Zustand des nächsten Ticks.
use super::save_testutil::{create_with, leave, saved};
use super::saver::SWITCH_SAVE_TICKS;
use super::testutil::{TestManager, join_room, manager, move_to_exit, rm, ticks};
use super::types::Options;

// N1/AC-03 (B-276/AC-03): Ein Stufenwechsel speichert `SWITCH_SAVE_TICKS` später, einmal; der Zustand des Speicher-Ticks geht
// vor der Datei hinaus (er trägt noch kein `saved`), der Zustand des nächsten Ticks meldet sie. `save_now` schreibt synchron.
#[test]
fn stufenwechsel_speichert_erst_zustand_dann_datei() {
    let (mut m, _) = manager();
    let (code, mut xi) = create_with(&mut m, "xbox", 1, "hinten", true, Options::default());
    move_to_exit(rm(&mut m, &code), 0);
    ticks(&mut m, &code, 70 + SWITCH_SAVE_TICKS as usize); // 2 s am Eingang, dann die Frist
    assert_eq!(rm(&mut m, &code).isl.stage_of(0), Some(1), "Stufe");
    assert_eq!(m.store.saves, 1, "Speicherungen nach dem Stufenwechsel");
    assert_eq!(saved(&m, "hinten").players[0].depth, 1);
    let events = xi.events();
    let switch = events
        .iter()
        .filter(|(_, stage, _)| *stage == 1)
        .map(|(tick, _, _)| *tick)
        .min()
        .expect("Zustand der Stufe 1");
    let saved_ticks: Vec<i64> = events
        .iter()
        .filter(|(_, _, evs)| evs.iter().any(|e| e["type"] == "saved"))
        .map(|(tick, _, _)| *tick)
        .collect();
    assert_eq!(
        saved_ticks,
        [switch + SWITCH_SAVE_TICKS + 1],
        "saved erst im Zustand nach dem Speicher-Tick, Wechsel in {switch}"
    );
    assert_eq!(m.with_room(&code, |r, env| r.save_now(env).is_ok()), Some(true));
    assert_eq!(m.store.saves, 2, "save_now");
}

// Herunterfahren speichert nach der Speicherung beim Verlassen (ohne Thread: beide liegen nacheinander im Store).
#[test]
fn herunterfahren_speichert_nach_verlassen() {
    let (mut m, _) = manager();
    let (code, _xi) = create_with(&mut m, "xbox", 1, "warten", true, Options::default());
    let _hi = join_room(&mut m, "handy", 2, &code, &[0]);
    leave(&mut m, &code, "handy", 2);
    assert_eq!(m.store.saves, 1, "Speicherung beim Verlassen");
    m.close();
    assert_eq!(m.store.saves, 2, "Speicherung beim Herunterfahren");
}

// Ein Panic beim Speichern beendet nicht den Raum; die nächste Speicherung läuft (der Schreiber ist danach nicht mehr
// belegt, sonst schriebe er nie wieder).
#[test]
fn panic_beim_speichern() {
    let (mut m, _) = manager();
    let (code, _xi) = create_with(&mut m, "xbox", 1, "panik", true, Options::default());
    m.store.panic_once = true;
    let before = m.store.saves;
    for _ in 0..2 {
        m.with_room(&code, |r, env| r.save(env)).expect("Raum");
    }
    assert_eq!(m.store.saves, before + 1, "nach dem Panic");
    let line = m
        .log
        .lines
        .iter()
        .find(|l| l.contains("💥 Spielstand nicht gespeichert, Speichern abgestürzt"));
    assert!(
        line.is_some_and(|l| l.contains("err=Platte weg")),
        "Log: {:?}",
        m.log.lines
    );
}

// Wechselt der zweite Spieler im Warten ebenfalls, sichert der Raum einmal, `SWITCH_SAVE_TICKS` nach dem ersten Wechsel.
#[test]
fn zweiter_wechsel_verschiebt_das_speichern_nicht() {
    let (mut m, _) = manager();
    let (code, _xi) = create_with(&mut m, "xbox", 1, "beide", true, Options::default());
    let _hi = join_room(&mut m, "handy", 2, &code, &[0]);
    ticks(&mut m, &code, 1);
    let start = m.store.saves;
    let wait = usize::try_from(SWITCH_SAVE_TICKS).expect("Takte");
    move_to_exit(rm(&mut m, &code), 0);
    until_stage(&mut m, &code, 0);
    ticks(&mut m, &code, 4);
    move_to_exit(rm(&mut m, &code), 1);
    assert_eq!(rm(&mut m, &code).isl.stage_of(1), Some(0), "der zweite folgt noch");
    ticks(&mut m, &code, wait - 1 - 4);
    assert_eq!(rm(&mut m, &code).isl.stage_of(1), Some(1), "der zweite ist auch unten");
    assert_eq!(m.store.saves, start, "noch nicht");
    ticks(&mut m, &code, 1);
    assert_eq!(m.store.saves, start + 1, "Frist ab dem ersten Wechsel");
    assert_eq!(saved(&m, "beide").players.iter().filter(|p| p.depth == 1).count(), 2);
    ticks(&mut m, &code, 3 * wait);
    assert_eq!(m.store.saves, start + 1, "nur einmal");
}

// Geht im Warten jemand, sichert der Raum wie immer sofort, und die wartende Speicherung entfällt.
#[test]
fn verlassen_ersetzt_das_wartende_speichern() {
    let (mut m, _) = manager();
    let (code, _xi) = create_with(&mut m, "xbox", 1, "geht", true, Options::default());
    let _hi = join_room(&mut m, "handy", 2, &code, &[0]);
    ticks(&mut m, &code, 1);
    let start = m.store.saves;
    move_to_exit(rm(&mut m, &code), 0);
    until_stage(&mut m, &code, 0);
    ticks(&mut m, &code, 3);
    assert_eq!(m.store.saves, start, "wartet");
    leave(&mut m, &code, "handy", 2);
    assert_eq!(m.store.saves, start + 1, "sofort beim Verlassen");
    assert_eq!(saved(&m, "geht").players[0].depth, 1, "der Wechsel steht drin");
    ticks(&mut m, &code, 100);
    assert_eq!(m.store.saves, start + 1, "wartendes entfällt");
}

// Der Inselwechsel sichert weiter im selben Takt.
#[test]
fn inselwechsel_speichert_sofort() {
    let (mut m, _) = manager();
    let (code, _xi) = create_with(&mut m, "xbox", 1, "insel", true, Options::default());
    ticks(&mut m, &code, 1);
    let start = m.store.saves;
    let number = rm(&mut m, &code).isl.number;
    rm(&mut m, &code).isl.switch_ready = true;
    ticks(&mut m, &code, 1);
    assert_ne!(rm(&mut m, &code).isl.number, number, "neue Insel");
    assert_eq!(m.store.saves, start + 1);
}

// B-1369: Wer die Takte in der Frist anhält, zieht das vorgemerkte Speichern vor (`save_pending`), einmal; ohne Wechsel
// schreibt der Aufruf nichts.
#[test]
fn vorgemerktes_speichern_laesst_sich_vorziehen() {
    let (mut m, _) = manager();
    let (code, _xi) = create_with(&mut m, "xbox", 1, "pause", true, Options::default());
    ticks(&mut m, &code, 1);
    let start = m.store.saves;
    let pending = |m: &mut TestManager| m.with_room(&code, |r, env| r.save_pending(env)).expect("Raum");
    pending(&mut m);
    assert_eq!(m.store.saves, start, "ohne Wechsel nichts");
    move_to_exit(rm(&mut m, &code), 0);
    until_stage(&mut m, &code, 0);
    ticks(&mut m, &code, 3);
    assert_eq!(m.store.saves, start, "die Frist läuft");
    pending(&mut m);
    pending(&mut m);
    assert_eq!(m.store.saves, start + 1);
    assert_eq!(saved(&m, "pause").players[0].depth, 1);
    ticks(&mut m, &code, 100);
    assert_eq!(m.store.saves, start + 1, "die Frist ist erledigt");
}

/// Taktet, bis Monarch `i` unten angekommen ist.
fn until_stage(m: &mut TestManager, code: &str, i: i64) {
    for _ in 0..100 {
        ticks(m, code, 1);
        if rm(m, code).isl.stage_of(i) == Some(1) {
            return;
        }
    }
    panic!("Monarch {i} bleibt oben");
}
