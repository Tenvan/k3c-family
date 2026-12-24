//! Tests des Schreibers mit Thread (B-1369): Reihenfolge und neuester Stand (AC-01), Warten bei Beenden, Verlassen, Laden
//! und Löschen (AC-02), Fehler und Absturz (AC-03), dazu gleiche Bytes wie im Takt.
#![allow(clippy::panic)] // die Testspeicher stellen Abstürze nach

use std::fmt::Display;
use std::path::Path;
use std::sync::mpsc::{Receiver, Sender, channel};
use std::sync::{Arc, Mutex};
use std::time::Duration;

use k3c_room::fehler::Fehler;
use k3c_room::room::{Env, Level, Log, RecordingLog, SaveWriter, Store};
use k3c_room::store::{Saves, Stamp};

use super::config::{Config, LogHandle};
use super::savethread::ThreadWriter;
use super::session::Session;
use super::testutil::{TWO_DEVICES, TempDir, fixed_now, has_cue, step_n, test_session};
use super::watched::{WatchedStore, lock};
use super::worlds::game_data;
use crate::game::sim::Sim as _;
use crate::view::devkeys::DevSession as _;
use crate::view::frame::CueKind;
use crate::view::session::{NewGame, Session as _};

type Seen = Arc<Mutex<Vec<String>>>;

/// Speicher im Speicher: merkt die geschriebenen Texte; „fehler“ scheitert, „panik“ stürzt ab. Mit `gate` meldet jedes
/// Schreiben seinen Beginn und wartet auf die Freigabe.
struct Probe {
    seen: Seen,
    gate: Option<(Sender<()>, Receiver<()>)>,
}

impl Store for Probe {
    fn load(&mut self, _name: &str) -> Result<Vec<u8>, Fehler> {
        Err(Fehler::NotFound)
    }
    fn store(&mut self, _name: &str, data: &[u8]) -> Result<String, Fehler> {
        if let Some((begun, go)) = &self.gate {
            begun.send(()).expect("Beginn melden");
            go.recv().expect("Freigabe");
        }
        let text = String::from_utf8_lossy(data).into_owned();
        assert!(text != "panik", "Platte weg");
        if text == "fehler" {
            return Err(Fehler::Io("Platte voll".into()));
        }
        lock(&self.seen).push(text);
        Ok(String::new())
    }
    fn delete(&mut self, _name: &str) -> Result<(), Fehler> {
        Ok(())
    }
}

/// Log, dessen Zeilen der Test liest; `broken`: stürzt bei jeder Zeile mit `ms` ab (damit endet der Thread selbst).
#[derive(Clone, Default)]
struct Lines {
    log: Arc<Mutex<RecordingLog>>,
    broken: bool,
}

impl Log for Lines {
    fn log(&mut self, level: Level, msg: &str, fields: &[(&str, &dyn Display)]) {
        assert!(!self.broken || !fields.iter().any(|(k, _)| *k == "ms"), "Log weg");
        lock(&self.log).log(level, msg, fields);
    }
}

impl Lines {
    fn has(&self, text: &str) -> bool {
        lock(&self.log).lines.iter().any(|l| l.contains(text))
    }
}

/// Der Raum im Kleinen: Speicher und Log des Managers, über die der Schreiber im Takt schreibt.
struct Desk {
    inline: Probe,
    lines: Lines,
}

impl Desk {
    fn new() -> Desk {
        let inline = Probe {
            seen: Seen::default(),
            gate: None,
        };
        let lines = Lines::default();
        Desk { inline, lines }
    }

    fn with<R>(&mut self, f: impl FnOnce(&mut Env) -> R) -> R {
        let data = game_data().expect("Spieldaten");
        f(&mut Env {
            now: fixed_now(),
            clock: &mut fixed_now,
            data: &data,
            store: &mut self.inline,
            log: &mut self.lines,
            sessions: None,
            dev: false,
            snapshot: None,
        })
    }

    fn submit(&mut self, w: &mut ThreadWriter, text: &str, tick: i64) {
        self.with(|env| w.submit(env, "TEST", "spiel", text.as_bytes().to_vec(), tick));
    }

    fn flush(&mut self, w: &mut ThreadWriter) {
        self.with(|env| w.flush(env));
    }
}

fn probe_writer(lines: &Lines, gate: Option<(Sender<()>, Receiver<()>)>) -> (ThreadWriter, Seen) {
    let seen = Seen::default();
    let theirs = Arc::clone(&seen);
    let log = LogHandle::new(Some(Box::new(lines.clone())));
    let w = ThreadWriter::start(log, move |_| Probe { seen: theirs, gate });
    (w, seen)
}

// AC-01: Während „eins“ geschrieben wird, warten „zwei“ und „drei“; geschrieben wird danach nur der neueste. Die Übergabe
// wartet nie auf die Platte, sonst bliebe der Test hier stehen (die Freigabe kommt erst danach).
#[test]
fn neuester_wartender_stand_gewinnt() {
    let mut desk = Desk::new();
    let ((begun, started), (go, release)) = (channel(), channel());
    let (mut w, seen) = probe_writer(&desk.lines, Some((begun, release)));
    desk.submit(&mut w, "eins", 1);
    started.recv().expect("Schreiben begonnen");
    desk.submit(&mut w, "zwei", 2);
    desk.submit(&mut w, "drei", 3);
    assert!(!w.take_written(), "gesichert, bevor geschrieben ist");
    go.send(()).expect("Freigabe");
    go.send(()).expect("Freigabe");
    desk.flush(&mut w);
    assert_eq!(*lock(&seen), ["eins", "drei"]);
    assert!(w.take_written() && !w.take_written(), "gesichert genau einmal gemeldet");
    assert!(lock(&desk.inline.seen).is_empty(), "nichts im Takt geschrieben");
}

// Wer den Schreiber fallen lässt, verliert den wartenden Stand nicht.
#[test]
fn fallenlassen_schreibt_zu_ende() {
    let mut desk = Desk::new();
    let (mut w, seen) = probe_writer(&desk.lines, None);
    desk.submit(&mut w, "letzter", 1);
    drop(w);
    assert_eq!(*lock(&seen), ["letzter"]);
}

// AC-03: Ein Schreibfehler und ein Absturz beim Schreiben stehen im Log; der nächste Stand geht wieder durch den Thread.
#[test]
fn fehler_stehen_im_log() {
    let mut desk = Desk::new();
    let (mut w, seen) = probe_writer(&desk.lines, None);
    for (text, line) in [
        (
            "fehler",
            "💥 Spielstand nicht gespeichert ns=room room=TEST save=spiel err=",
        ),
        (
            "panik",
            "Speichern abgestürzt ns=room room=TEST save=spiel err=Platte weg",
        ),
    ] {
        desk.submit(&mut w, text, 1);
        desk.flush(&mut w);
        assert!(desk.lines.has(line), "{line} fehlt: {:?}", lock(&desk.lines.log).lines);
        assert!(!w.take_written(), "{text} gilt als gesichert");
    }
    desk.submit(&mut w, "gut", 2);
    desk.flush(&mut w);
    assert_eq!(*lock(&seen), ["gut"]);
    assert!(lock(&desk.inline.seen).is_empty());
}

// AC-03: Endet der Thread selbst, schreibt der Raum im Takt weiter; auch der angefangene Stand landet auf der Platte.
#[test]
fn ende_des_threads_schreibt_im_takt() {
    let mut desk = Desk::new();
    let broken = Lines {
        broken: true,
        ..desk.lines.clone()
    };
    let (mut w, _) = probe_writer(&broken, None);
    desk.submit(&mut w, "eins", 1);
    desk.flush(&mut w);
    assert_eq!(*lock(&desk.inline.seen), ["eins"], "der angefangene Stand");
    desk.submit(&mut w, "zwei", 2);
    assert_eq!(*lock(&desk.inline.seen), ["eins", "zwei"], "sofort im Takt");
    assert!(w.take_written());
    let n = lock(&desk.lines.log)
        .lines
        .iter()
        .filter(|l| l.contains("💥 Speicher-Thread beendet"))
        .count();
    assert_eq!(n, 1, "der Ausfall steht einmal im Log");
}

/// `WatchedStore` auf einer langsamen Platte.
struct Slow(WatchedStore);

impl Store for Slow {
    fn load(&mut self, name: &str) -> Result<Vec<u8>, Fehler> {
        self.0.load(name)
    }
    fn store(&mut self, name: &str, data: &[u8]) -> Result<String, Fehler> {
        std::thread::sleep(Duration::from_millis(150));
        self.0.store(name, data)
    }
    fn delete(&mut self, name: &str) -> Result<(), Fehler> {
        self.0.delete(name)
    }
}

fn background_session(dir: &Path) -> Session {
    Session::open(Config {
        dir: dir.to_string_lossy().into_owned(),
        now: Some(Box::new(fixed_now)),
        background: true,
        ..Config::default()
    })
}

/// Ein Spiel „spiel-1“, dessen Thread auf eine langsame Platte schreibt; ein Stand ist übergeben und noch nicht da.
fn slow_game(dir: &TempDir) -> Session {
    let mut s = background_session(dir.path());
    s.new_game(NewGame {
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    })
    .expect("neues Spiel");
    let (path, shared) = (s.dir.clone(), Arc::clone(&s.results));
    let writer = ThreadWriter::start(s.log.clone(), move |time| {
        Slow(WatchedStore::new(Saves::new(path, move || time.get()), shared))
    });
    s.with_room(|r, env| {
        r.flush(env);
        r.saves = Box::new(writer);
    });
    let _ = std::fs::remove_file(dir.path().join("spiel-1.json"));
    s.with_room(|r, env| r.save(env));
    assert!(!dir.path().join("spiel-1.json").exists(), "der Takt hat gewartet");
    s
}

// AC-02: Liste, Neu-Laden und Beenden warten auf das Schreiben; danach steht der neueste Stand da.
#[test]
fn liste_laden_und_beenden_warten() {
    let dir = TempDir::new();
    let mut s = slow_game(&dir);
    assert!(
        s.list()
            .expect("Liste")
            .iter()
            .any(|e| e.name == "spiel-1" && e.loadable)
    );
    s.with_room(|r, env| r.save(env));
    s.reload().expect("neu laden");
    assert!(s.active(), "geladen");
    s.close().expect("beenden");
    assert!(dir.path().join("spiel-1.json").exists());
}

// AC-02: Ein neues Spiel wartet auf den ersten Stand des laufenden, sonst bekäme es dessen Namen.
#[test]
fn neues_spiel_wartet_auf_den_namen() {
    let dir = TempDir::new();
    let mut s = slow_game(&dir);
    s.new_game(NewGame {
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    })
    .expect("neues Spiel");
    assert_eq!(s.name, "spiel-2");
}

// AC-02: Beenden schreibt nach dem wartenden Stand den letzten; ein gelöschter Stand kommt nicht zurück.
#[test]
fn beenden_schreibt_zuletzt_und_geloeschtes_bleibt_weg() {
    let dir = TempDir::new();
    let mut s = slow_game(&dir);
    s.with_room(|r, _| r.isl.stages[0].stock.wood = 4321);
    s.close().expect("beenden");
    let file = dir.path().join("spiel-1.json");
    let raw = std::fs::read_to_string(&file).expect("Spielstand");
    assert!(raw.contains("4321"), "nicht der letzte Stand");
    s.delete("spiel-1").expect("löschen");
    std::thread::sleep(Duration::from_millis(200));
    assert!(!file.exists(), "gelöschter Stand ist zurück");
}

// AC-02: Geht ein Spieler und fällt danach das Spiel ohne Beenden weg, ist der übergebene Stand trotzdem geschrieben.
#[test]
fn verlassen_verliert_nichts() {
    let dir = TempDir::new();
    let mut s = slow_game(&dir);
    s.leave(1).expect("Spieler geht");
    drop(s);
    assert!(
        dir.path().join("spiel-1.json").exists(),
        "Stand beim Fallenlassen verloren"
    );
}

// AC-03: Ein nicht beschreibbarer Ordner meldet SaveFailed im Spiel, nur später; das Spiel läuft weiter.
#[test]
fn schreibfehler_erscheint_im_spiel() {
    let dir = TempDir::new();
    std::fs::write(dir.path().join("datei"), b"").expect("Datei");
    let mut s = background_session(&dir.path().join("datei").join("saves"));
    s.new_game(NewGame {
        name: "fest".into(),
        devices: TWO_DEVICES[..1].to_vec(),
        ..NewGame::default()
    })
    .expect("neues Spiel");
    s.with_room(|r, env| r.save(env));
    s.settle();
    assert!(has_cue(&s.step(), CueKind::SaveFailed), "keine Meldung im Spiel");
    assert!(s.active());
}

// Der Thread schreibt dieselben Bytes und dieselben Sicherungen wie der Schreiber im Takt.
#[test]
fn gleiche_dateien_wie_im_takt() {
    let play = |mut s: Session, dir: &TempDir| {
        s.new_game(NewGame {
            name: "gleich".into(),
            devices: TWO_DEVICES.to_vec(),
            ..NewGame::default()
        })
        .expect("neues Spiel");
        for _ in 0..3 {
            step_n(&mut s, 20);
            s.with_room(|r, env| r.save(env));
            s.settle();
        }
        s.close().expect("beenden");
        files(dir.path())
    };
    let (a, b) = (TempDir::new(), TempDir::new());
    let inline = play(test_session(&a), &a);
    let thread = play(background_session(b.path()), &b);
    assert!(inline.len() > 3, "Spielstand und Sicherungen: {}", inline.len());
    assert!(inline == thread, "Dateien verschieden");
}

/// Name und Inhalt aller Dateien unter `dir`, nach Name sortiert.
fn files(dir: &Path) -> Vec<(String, Vec<u8>)> {
    let mut out = Vec::new();
    for e in std::fs::read_dir(dir).expect("Ordner").flatten() {
        let (path, name) = (e.path(), e.file_name().to_string_lossy().into_owned());
        if path.is_dir() {
            out.extend(files(&path).into_iter().map(|(n, d)| (format!("{name}/{n}"), d)));
        } else {
            out.push((name, std::fs::read(&path).expect("Datei")));
        }
    }
    out.sort();
    out
}

// Die Uhr des Stores im Thread ist die Zeit der Übergabe (Namen der Sicherungen wie im Takt).
#[test]
fn uhr_ist_die_zeit_der_uebergabe() {
    let mut desk = Desk::new();
    let seen: Arc<Mutex<Vec<Stamp>>> = Arc::default();
    struct Watch(super::savethread::JobTime, Arc<Mutex<Vec<Stamp>>>);
    impl Store for Watch {
        fn load(&mut self, _: &str) -> Result<Vec<u8>, Fehler> {
            Err(Fehler::NotFound)
        }
        fn store(&mut self, _: &str, _: &[u8]) -> Result<String, Fehler> {
            lock(&self.1).push(self.0.get());
            Ok(String::new())
        }
        fn delete(&mut self, _: &str) -> Result<(), Fehler> {
            Ok(())
        }
    }
    let theirs = Arc::clone(&seen);
    let mut w = ThreadWriter::start(LogHandle::new(None), move |time| Watch(time, theirs));
    desk.submit(&mut w, "x", 1);
    desk.flush(&mut w);
    assert_eq!(*lock(&seen), [fixed_now()]);
}

#[path = "savethread_wait_tests.rs"]
mod wait;
