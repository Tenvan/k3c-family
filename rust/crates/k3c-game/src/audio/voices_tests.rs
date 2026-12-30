//! Lange Stimmen am Gerät: Laden ohne Warten (AC-04), Horn oder Glocke (AC-02), volle Stimmen-Grenze.

use std::cell::{Cell, RefCell};
use std::rc::Rc;
use std::sync::mpsc::channel;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use k3c_platform::{AUDIO_VOICES, SoundId};

use super::deck::MusicVoice;
use super::mix::{Loop, Mix, Request};
use super::output::{Device, MAX_EFFECTS, Output};
use super::register::Register;
use super::testutil::{FakeState, fake_decode, fake_device, one_piece, real_register, settle};

const BELL: SoundId = SoundId(900);
const FILES: [&str; 3] = ["tag.ogg", "horn.ogg", "feuer.ogg"];

/// Gerät mit Tagstück, Horn, Feuer und Glocke; die Dateien in `missing` fehlen.
fn device(name: &str, missing: &str) -> (Device, Rc<RefCell<FakeState>>) {
    let mut reg = Register {
        times: real_register().times,
        ..Register::default()
    };
    reg.music.insert("music:tag".into(), "tag.ogg".into());
    reg.music.insert("music:warnung".into(), "horn.ogg".into());
    reg.ambient.insert("ambient:feuer".into(), "feuer.ogg".into());
    let st = Rc::new(RefCell::new(FakeState::default()));
    let d = fake_device(name, reg, &st, &Rc::new(Cell::new(0)));
    for f in FILES.iter().filter(|f| **f != missing) {
        std::fs::write(d.dir.join(f), b"Ton").expect(f);
    }
    (d, st)
}

/// Das Tagstück läuft, alles Vorgeladene ist fertig.
fn ready(name: &str, missing: &str) -> (Device, Rc<RefCell<FakeState>>) {
    let (mut d, st) = device(name, missing);
    d.apply(&day());
    settle(&mut d);
    d.apply(&day());
    d.bank.as_mut().expect("Bank").singles.insert("sfx:warn".into(), BELL);
    (d, st)
}

fn day() -> Mix {
    Mix {
        effect_bus: 1.0,
        ambient_bus: 1.0,
        music_bus: 1.0,
        music: one_piece("music:tag", 1.0),
        ..Mix::default()
    }
}

/// Der Takt, in dem die Welle beginnt: Horn einmalig voll, Glocke als Ersatz.
fn wave() -> Mix {
    let mut m = day();
    m.music[1] = m.music[0];
    m.music[0] = MusicVoice {
        slot: "music:warnung",
        gain: 1.0,
        id: 2,
        once: true,
    };
    m.bell = Some(Request {
        slot: "sfx:warn".into(),
        gain: 1.0,
        ..Request::default()
    });
    m
}

/// Zahl der klingenden Glocken und Hörner (einmalige Stimmen, die keine Glocke sind).
fn heard(st: &Rc<RefCell<FakeState>>) -> (usize, usize) {
    let s = st.borrow();
    let on = |bell: bool| {
        s.players
            .iter()
            .filter(|p| p.is_playing() && !p.looped && (p.sound == BELL.0) == bell)
            .count()
    };
    (on(true), on(false))
}

// AC-04: Solange der Ladefaden dekodiert, läuft der Takt weiter: `apply` kehrt sofort zurück und startet keine Stimme.
// Der Dekodierer gibt nach drei Sekunden selbst auf: Ein wartender Takt macht den Test rot, statt ihn aufzuhängen.
#[test]
fn apply_never_waits_for_decoding() {
    let (mut d, st) = device("warten", "");
    let ((begun, started), (go, gate)) = (channel::<()>(), channel::<()>());
    let gate = Mutex::new(gate);
    d.store.set_decode(Arc::new(move |raw| {
        let _ = begun.send(());
        let _ = gate.lock().map(|g| g.recv_timeout(Duration::from_secs(3)));
        fake_decode(raw)
    }));
    d.apply(&day());
    started
        .recv_timeout(Duration::from_secs(5))
        .expect("der Ladefaden beginnt zu dekodieren");
    let t = Instant::now();
    for _ in 0..100 {
        d.apply(&day());
    }
    assert!(
        t.elapsed() < Duration::from_secs(2),
        "der Takt wartet: {:?}",
        t.elapsed()
    );
    assert!(st.borrow().players.is_empty(), "noch nichts geladen");
    drop(go); // Schranke auf, auch für alle weiteren Dateien
    settle(&mut d);
    let mut last = 0.0;
    for i in 0..31 {
        d.apply(&day());
        let v = st.borrow().players[0].vol;
        assert!((v - last).abs() < 0.04, "Takt {i}: Sprung {last} → {v}");
        last = v;
    }
    assert!((last - 1.0).abs() < 1e-6 && st.borrow().players.len() == 1);
}

// Vorgeladen setzt das Horn im selben Takt voll ein, die Glocke schweigt; nach seinem Ende startet nichts neu.
#[test]
fn horn_replaces_the_bell_and_plays_once() {
    let (mut d, st) = ready("horn", "");
    d.apply(&wave());
    assert_eq!(heard(&st), (0, 1), "nur das Horn");
    let horn = st.borrow().players.iter().position(|p| !p.looped).expect("Horn");
    assert_eq!(st.borrow().players[horn].vol, 1.0, "volle Lautstärke im ersten Takt");
    st.borrow_mut().players[horn].err = true; // zu Ende gespielt
    let n = st.borrow().players.len();
    let mut later = wave();
    later.bell = None;
    d.apply(&later);
    d.apply(&later);
    assert_eq!(st.borrow().players.len(), n, "kein zweites Horn");
}

// Kann das Horn nicht klingen, läutet die Glocke: Datei fehlt, lädt noch, Musik abgestellt oder zu leise.
#[test]
fn bell_rings_when_the_horn_cannot_be_heard() {
    let (mut d, st) = ready("ohnehorn", "horn.ogg");
    d.apply(&wave());
    assert_eq!(heard(&st), (1, 0), "Datei fehlt");

    let (mut d, st) = ready("laedt", "");
    let (go, gate) = channel::<()>();
    let gate = Mutex::new(gate);
    let mut late = wave();
    late.music[0].slot = "music:spaet"; // noch nie bestellt
    let mut reg = (*d.reg).clone();
    reg.music.insert("music:spaet".into(), "feuer.ogg".into());
    reg.music.insert("music:warnung".into(), "tag.ogg".into());
    d.reg = Arc::new(reg);
    d.store.set_decode(Arc::new(move |raw| {
        let _ = gate.lock().map(|g| g.recv_timeout(Duration::from_secs(3)));
        fake_decode(raw)
    }));
    d.apply(&late);
    assert_eq!(heard(&st).0, 1, "Horn lädt noch");
    drop(go);

    for (name, music_bus) in [("aus", 0.0), ("leise", 0.05)] {
        let (mut d, st) = ready(name, "");
        let mut m = wave();
        m.music_bus = music_bus;
        d.apply(&m);
        assert_eq!(heard(&st).0, 1, "Musik {name}");
    }
}

// Alle Stimmen belegt: Das Horn wird abgewiesen, die Glocke darf es versuchen, und sobald ein Platz frei ist, klingt das
// Horn nach, einmal und voll. Eine abgewiesene Schleife blendet nach.
#[test]
fn rejected_voices_start_when_a_slot_is_free() {
    let (mut d, st) = ready("voll", "");
    st.borrow_mut().limit = Some(1); // das Tagstück belegt den einzigen Platz
    let mut m = wave();
    m.loops = vec![Loop {
        key: 7,
        slot: "ambient:feuer",
        gain: 0.8,
        ..Loop::default()
    }];
    d.apply(&m);
    assert_eq!(st.borrow().players.len(), 1, "alles abgewiesen");
    m.bell = None;
    d.apply(&m);
    st.borrow_mut().limit = Some(3);
    d.apply(&m);
    assert_eq!(heard(&st), (0, 1), "das Horn holt nach");
    settle(&mut d);
    d.apply(&m);
    d.apply(&m);
    let s = st.borrow();
    let fire = s.players.last().expect("Feuer");
    assert!(
        s.players.len() == 3 && fire.looped && fire.vol < 0.1,
        "blendet ein: {s:?}"
    );
}

// Zauberklänge und Bossmusik lädt der Vorrat im Hintergrund: Der Takt wartet nicht, und beim ersten Einsatz sind sie da.
#[test]
fn spells_and_boss_load_in_background() {
    let (mut d, st) = device("zauber", "");
    let mut reg = (*d.reg).clone();
    reg.effects.insert("sfx:skill:meteor".into(), "meteor.ogg".into());
    reg.music.insert("music:boss".into(), "boss.ogg".into());
    d.reg = Arc::new(reg);
    for f in ["meteor.ogg", "boss.ogg"] {
        std::fs::write(d.dir.join(f), b"Ton").expect(f);
    }
    let mut m = day();
    m.effects.push(Request {
        slot: "sfx:skill:meteor".into(),
        gain: 0.5,
        ..Request::default()
    });
    d.apply(&m);
    assert!(d.bank.as_ref().expect("Bank").singles.is_empty(), "nicht im Takt laden");
    assert!(st.borrow().players.is_empty(), "noch nicht geladen: still");
    settle(&mut d);
    assert!(d.store.get("boss.ogg").is_some(), "Bossmusik liegt bereit");
    d.apply(&m);
    let s = st.borrow();
    assert!(s.players.iter().any(|p| !p.looped && p.vol == 0.5_f32), "{s:?}");
}

// Ein Gewitter von Effekten lässt Musik und Umgebung ihre Plätze.
#[test]
fn effects_leave_room_for_music() {
    let (mut d, st) = ready("gewitter", "");
    st.borrow_mut().limit = Some(AUDIO_VOICES);
    let mut m = day();
    for i in 0..AUDIO_VOICES {
        let slot = format!("sfx:{i}");
        let id = SoundId(100 + u32::try_from(i).expect("klein"));
        d.bank.as_mut().expect("Bank").singles.insert(slot.clone(), id);
        m.effects.push(Request {
            slot: slot.into(),
            gain: 1.0,
            ..Request::default()
        });
    }
    d.apply(&m);
    let on = st.borrow().players.iter().filter(|p| p.is_playing()).count();
    assert_eq!(on, MAX_EFFECTS + 1, "Effekte begrenzt, dazu das Tagstück");
    d.apply(&wave());
    assert_eq!(heard(&st).0, 0, "keine Glocke nötig");
    assert!(
        st.borrow().players.iter().any(|p| !p.looped && p.sound < 100),
        "das Horn hat Platz"
    );
}

// Pause: Ein laufender Zauber hält an und klingt danach weiter, Menüklänge der Pause klingen; endet das Spiel, endet er auch.
#[test]
fn a_running_spell_waits_for_the_end_of_the_pause() {
    let (mut d, st) = ready("pause", "");
    let play = |slot: &str| Request {
        slot: slot.to_string().into(),
        gain: 0.5,
        ..Request::default()
    };
    for (id, slot) in [(700, "sfx:strike"), (701, "sfx:ui-back")] {
        d.bank.as_mut().expect("Bank").singles.insert(slot.into(), SoundId(id));
    }
    let find = |id: u32| {
        let s = st.borrow();
        let p = s.players.iter().rfind(|p| p.sound == id).expect("Stimme");
        (p.held, p.is_playing())
    };
    let mut m = day();
    m.effects = vec![play("sfx:strike")];
    d.apply(&m);
    (m.paused, m.effects) = (true, vec![play("sfx:ui-back")]);
    d.apply(&m);
    m.effects.clear();
    d.apply(&m);
    assert_eq!([find(700), find(701)], [(true, true), (false, true)]);
    assert!(st.borrow().players.iter().all(|p| !p.looped || !p.held), "Musik läuft");
    m.paused = false;
    d.apply(&m);
    assert_eq!(find(700), (false, true), "klingt weiter");
    m.paused = true;
    d.apply(&m);
    m.over = true;
    d.apply(&m);
    assert_eq!(find(700), (true, false), "Spiel beendet");
}

// Räume der Ebenen: einmal eingerichtet; ein Klang unter Tage schickt seinen Anteil, einer von oben keinen. Was gleich
// gebraucht wird, lädt schon.
#[test]
fn sounds_below_ring_in_the_room_of_their_depth() {
    let (mut d, st) = device("raum", "");
    let mut reg = (*d.reg).clone();
    reg.rooms = real_register().rooms;
    reg.music.insert("music:tiefe:mine".into(), "horn.ogg".into());
    d.reg = Arc::new(reg);
    let mut m = day();
    m.soon = vec!["music:tiefe:mine", "ambient:feuer", "music:gibt-es-nicht"];
    d.apply(&m);
    settle(&mut d);
    assert!(d.store.get("feuer.ogg").is_some() && d.store.get("horn.ogg").is_some());
    d.bank.as_mut().expect("Bank").singles.insert("sfx:strike".into(), BELL);
    for room in [Some(1), None] {
        m.effects = vec![Request {
            slot: "sfx:strike".into(),
            gain: 0.5,
            room,
        }];
        m.loops = vec![Loop {
            key: 7,
            slot: "ambient:feuer",
            gain: 0.8,
            room,
        }];
        d.apply(&m);
        let s = st.borrow();
        assert_eq!(s.rooms, 4);
        let echo = s.players.iter().rfind(|p| p.sound == BELL.0).expect("Schlag").echo;
        assert_eq!(echo.map(|e| e.room), room);
        assert!(
            echo.is_none_or(|e| (e.share - 0.2).abs() < 1e-6),
            "Effekte wie bisher: {echo:?}"
        );
    }
    let s = st.borrow();
    let fire = s
        .players
        .iter()
        .find(|p| p.looped && p.echo.is_some())
        .expect("Schleife im Raum");
    let hooves = fire.echo.expect("Hall").share;
    assert!((hooves - 0.32).abs() < 1e-6, "Hufe mit ihrem eigenen Anteil: {hooves}");
}
