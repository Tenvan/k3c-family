//! Vorrat der langen Klänge: einmal laden, Fehler einmal melden, Ungenutztes freigeben.

use std::cell::RefCell;
use std::rc::Rc;

use super::super::testutil::{FakeAudio, FakeState, fake_decode, temp_dir};
use super::*;

fn store(name: &str, files: &[(&str, &[u8])]) -> (Store, FakeAudio, Rc<RefCell<FakeState>>) {
    let dir = temp_dir(name);
    for (f, raw) in files {
        std::fs::write(dir.join(f), raw).expect(f);
    }
    let mut s = Store::new(dir);
    s.set_decode(Arc::new(fake_decode));
    let st = Rc::new(RefCell::new(FakeState::default()));
    (s, FakeAudio(Rc::clone(&st)), st)
}

#[test]
fn loads_each_file_once() {
    let (mut s, mut ctx, st) = store("vorrat", &[("a.ogg", b"a")]);
    let mut notes = Vec::new();
    assert_eq!(s.get("a.ogg"), None, "erst bestellt");
    assert_eq!(s.get("a.ogg"), None);
    s.finish(&mut ctx, &mut notes);
    assert_eq!(s.get("a.ogg"), Some(SoundId(0)));
    s.collect(&mut ctx, &mut notes);
    assert_eq!((st.borrow().loads, notes.len()), (1, 0));
}

#[test]
fn broken_and_missing_files_are_reported_once() {
    let (mut s, mut ctx, _) = store("defekt", &[("a.ogg", b"kaputt")]);
    let mut notes = Vec::new();
    for _ in 0..3 {
        assert!(s.get("a.ogg").is_none() && s.get("fehlt.ogg").is_none());
        s.finish(&mut ctx, &mut notes);
    }
    assert_eq!(notes.len(), 2, "{notes:?}");
    assert!(notes.iter().all(|n| n.contains("Ton nicht abspielbar")), "{notes:?}");
}

#[test]
fn idle_sounds_free_their_memory() {
    let (mut s, mut ctx, st) = store("frei", &[("a.ogg", b"a"), ("horn.ogg", b"h")]);
    let mut notes = Vec::new();
    s.keep("horn.ogg");
    s.get("a.ogg");
    s.finish(&mut ctx, &mut notes);
    let a = s.get("a.ogg").expect("geladen");
    for _ in 0..=IDLE_TICKS {
        s.collect(&mut ctx, &mut notes);
    }
    assert_eq!(st.borrow().freed, [a.0], "nur das Ungenutzte");
    assert!(s.get("horn.ogg").is_some(), "das Horn bleibt bereit");
    assert!(s.get("a.ogg").is_none(), "lädt bei Bedarf neu");
}

// Stürzt der Dekodierer ab, trifft das nur seine Datei: eine Meldung, der Ladefaden arbeitet weiter.
#[test]
fn crashing_decoder_only_breaks_its_file() {
    let (mut s, mut ctx, _) = store("absturz", &[("a.ogg", b"boese"), ("b.ogg", b"gut")]);
    s.set_decode(Arc::new(|raw| {
        assert!(raw != b"boese", "Absturz im Dekodierer (Test)");
        fake_decode(raw)
    }));
    let mut notes = Vec::new();
    s.get("a.ogg");
    s.get("b.ogg");
    s.finish(&mut ctx, &mut notes);
    assert!(s.get("a.ogg").is_none() && s.get("b.ogg").is_some());
    assert_eq!(notes.len(), 1, "{notes:?}");
    assert!(
        notes[0].contains("a.ogg") && notes[0].contains("abgestürzt"),
        "{notes:?}"
    );
}

// Fällt der Ladefaden aus, steht das genau einmal im Log; offene und neue Aufträge gelten als fehlgeschlagen, Geladenes
// klingt weiter. Beide Wege: Der Kanal ist getrennt, oder ein neuer Auftrag geht nicht mehr hinaus.
#[test]
fn lost_worker_is_reported_once() {
    for by_order in [false, true] {
        let (mut s, mut ctx, _) = store(if by_order { "auftrag" } else { "getrennt" }, &[("a.ogg", b"a")]);
        let mut notes = Vec::new();
        s.get("a.ogg");
        s.finish(&mut ctx, &mut notes);
        let (jobs, orders) = channel::<String>();
        let (results, done) = channel::<Done>();
        s.worker = Worker::Running { jobs, done };
        s.get("offen.ogg");
        drop(orders);
        if by_order {
            s.get("neu.ogg"); // send schlägt fehl
        }
        drop(results);
        for _ in 0..3 {
            s.collect(&mut ctx, &mut notes);
            assert!(s.get("spaeter.ogg").is_none());
        }
        assert_eq!(notes.len(), 1, "{notes:?}");
        assert!(notes[0].contains("Ladefaden für Ton ausgefallen"), "{notes:?}");
        assert!(
            s.entries.values().all(|e| !matches!(e.state, State::Loading)),
            "hängt nicht im Laden"
        );
        assert!(s.get("a.ogg").is_some(), "Geladenes bleibt");
    }
}
