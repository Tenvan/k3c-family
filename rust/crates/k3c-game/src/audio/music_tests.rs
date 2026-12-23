//! Port von `native/k3c-game/audio/music_test.go`.

use std::collections::BTreeMap;

use super::danger::Danger;
use super::duck::{DuckShape, DuckWindow, duck_gain, extend_duck};
use super::events_tests::missing_files;
use super::music::*;
use super::testutil::real_register;

const STATES: [MusicState; 12] = [
    MusicState::Dawn,
    MusicState::Warning,
    MusicState::Clear,
    MusicState::Day,
    MusicState::Dusk,
    MusicState::Night,
    MusicState::Battle,
    MusicState::Depth,
    MusicState::Boss,
    MusicState::Lobby,
    MusicState::Defeat,
    MusicState::Ending,
];

// AC-01: Jeder Zustand außer None hat einen Musik-Slot mit Datei im Register, kein Stück doppelt.
#[test]
fn music_slots_have_files() {
    assert!(
        MUSIC_SLOTS.len() == MusicState::Festival as usize + 1 && MUSIC_SLOTS[MusicState::None as usize].is_empty()
    );
    let reg = real_register();
    let mut files = std::collections::BTreeSet::new();
    for st in STATES {
        let slot = st.slot();
        let f = reg.music.get(slot).map_or("", String::as_str);
        assert!(
            !slot.is_empty() && !f.is_empty() && files.insert(f),
            "Zustand {st:?}: Slot {slot:?}, Datei {f:?} fehlt oder doppelt"
        );
    }
}

// AC-02: Fehlt einem Musik-Slot die Datei im Register, nennt die Prüfung genau diesen Slot.
#[test]
fn missing_files_names_music_slot() {
    let mut files = real_register().music;
    let slots: BTreeMap<String, String> = MUSIC_SLOTS[MusicState::Day as usize..]
        .iter()
        .map(|s| (s.to_string(), s.to_string()))
        .collect();
    assert!(missing_files(&slots, &files).is_empty(), "Musik-Slots ohne Datei");
    files.remove(MusicState::Boss.slot());
    assert_eq!(missing_files(&slots, &files), ["music:boss → music:boss"]);
}

/// `next_music_state` mit den Zeiten aus data/sounds.json.
fn next(prev: MusicState, since: f64, v: &MusicView<'_>, castle_fallen: bool) -> MusicState {
    next_music_state((prev, since), v, castle_fallen, &real_register().times)
}

fn view(phase: &str, enemies: i64, depth: i64, boss: bool, victory: bool) -> MusicView<'_> {
    MusicView {
        lobby: false,
        phase,
        danger: if enemies > 0 { Danger::Attack } else { Danger::None },
        depth,
        boss,
        victory,
        ..MusicView::default()
    }
}

// AC-02: Musikwechsel des Zustands-Automaten next_music_state: Tageszeit und Priorität.
#[test]
fn next_music_state_priority() {
    use MusicState::{Boss, Dawn, Day, Depth, Dusk, Ending, Lobby, Night, None, Warning};
    let lobby = MusicView {
        lobby: true,
        ..view("night", 3, 0, true, true)
    };
    let cases = [
        ("Tag", view("day", 0, 0, false, false), Day),
        ("Abend", view("dusk", 0, 0, false, false), Dusk),
        ("Nacht", view("night", 0, 0, false, false), Night),
        ("Morgen", view("dawn", 0, 0, false, false), Dawn),
        ("Lobby vor allem", lobby, Lobby),
        ("Sieg", view("night", 3, 2, false, true), Ending),
        ("Boss", view("night", 3, 2, true, false), Boss),
        ("Angriff", view("night", 3, 2, false, false), Warning),
        ("Tiefe", view("night", 0, 2, false, false), Depth),
        ("unbekannte Phase = Lücke", view("?", 0, 0, false, false), None),
    ];
    for (name, v, want) in cases {
        assert_eq!(next(None, 0.0, &v, false), want, "{name}");
    }
}

// AC-02: Übergänge aus einem Zustand: Niederlage und Sieg bleiben, bis die Lobby wieder läuft.
#[test]
fn next_music_state_sticky() {
    use MusicState::{Defeat, Ending, Lobby, Night};
    let day = view("day", 0, 0, false, false);
    let night = view("night", 0, 0, false, false);
    let lobby = MusicView { lobby: true, ..day };
    assert_eq!(next(Night, 1.0, &night, false), Night, "anderes Ereignis");
    assert_eq!(
        next(Night, 1.0, &view("night", 2, 0, false, false), true),
        Defeat,
        "Burg fällt"
    );
    assert_eq!(
        next(Defeat, 1.0, &view("day", 0, 0, false, true), false),
        Defeat,
        "Niederlage bleibt"
    );
    assert_eq!(next(Defeat, 1.0, &lobby, false), Lobby, "Lobby beendet Niederlage");
    assert_eq!(next(Ending, 1.0, &day, false), Ending, "Sieg bleibt");
}

// AC-02: Warnung, Kampf und Entwarnung je nach Gefahr, Sicht und Zeit im Zustand.
#[test]
fn next_music_state_in_danger() {
    use MusicState::{Battle, Clear, Night, Warning};
    let v = |danger, sighted, cleared| MusicView {
        phase: "night",
        danger,
        sighted,
        cleared,
        ..MusicView::default()
    };
    let (attack, near, calm) = (Danger::Attack, Danger::Near, Danger::None);
    let cases = [
        ("Angriff in der Ferne", Night, 9.0, v(attack, false, false), Warning),
        (
            "Angriff steht schon im Bild",
            Night,
            9.0,
            v(attack, true, false),
            Battle,
        ),
        ("Wache am Weg: kein Horn", Night, 9.0, v(near, true, false), Battle),
        ("Warnung klingt aus", Warning, 16.0, v(attack, true, false), Warning),
        ("dann Kampf", Warning, 16.4, v(attack, false, false), Battle),
        ("Kampf bleibt", Battle, 500.0, v(attack, false, false), Battle),
        ("besiegt", Battle, 5.0, v(calm, false, true), Clear),
        ("besiegt noch in der Warnung", Warning, 5.0, v(calm, false, true), Clear),
        ("weggeritten", Battle, 5.0, v(calm, false, false), Night),
        ("Entwarnung klingt", Clear, 6.2, v(calm, false, false), Clear),
        ("und führt zurück", Clear, 6.3, v(calm, false, false), Night),
        ("neuer Angriff", Clear, 1.0, v(attack, false, false), Warning),
    ];
    for (name, prev, since, view, want) in cases {
        assert_eq!(next(prev, since, &view, false), want, "{name}");
    }
}

// AC-01/AC-02: Zeiten der Wechsel aus der bestätigten Hörprobe; kein Wechsel lässt das alte Stück abbrechen.
#[test]
fn change_times() {
    let times = real_register().times;
    let of = |a, b| {
        let c = change(a, b, &times);
        (c.out, c.wait, c.rise)
    };
    use MusicState::{Battle, Clear, Dawn, Day, Defeat, Dusk, Lobby, Night, Warning};
    for (a, b) in [(Dawn, Day), (Day, Dusk), (Dusk, Night), (Night, Dawn)] {
        assert_eq!(of(a, b), (4.5, 3.5, 1.5), "{a:?} → {b:?}");
    }
    let (_, wait, rise) = of(Night, Warning);
    assert_eq!((wait, rise), (0.0, 0.0), "die Warnung wartet nicht");
    assert_eq!(of(Warning, Battle), (f64::INFINITY, 0.0, 2.7));
    assert!((times.battle_after - 16.36).abs() < 0.01 && times.warning_length > times.battle_after + times.battle.rise);
    assert_eq!(of(Clear, Night), (f64::INFINITY, 0.0, 2.0));
    for (a, b) in [
        (Battle, Clear),
        (Battle, Night),
        (Day, Defeat),
        (Day, Lobby),
        (Lobby, Day),
        (Day, Warning),
    ] {
        assert!(change(a, b, &times).out >= 1.0, "{a:?} → {b:?} bricht ab");
    }
}

// Ducking: sinkt, hält, steigt; überlappend verlängert; in der Rampe hinauf ohne Sprung.
#[test]
fn duck() {
    let near = |a: f64, b: f64| (a - b).abs() < 1e-9;
    assert_eq!(duck_gain(3.0, &DuckWindow::default()), 1.0, "ohne Warnung voll");
    let d = DuckShape {
        level: 0.4,
        attack: 0.3,
        hold: 1.0,
        release: 1.5,
    };
    let w = extend_duck(&DuckWindow::default(), 10.0, d);
    let checks = [
        (10.0, 1.0),
        (10.0 + d.attack / 2.0, f64::midpoint(1.0, d.level)),
        (10.0 + d.attack, d.level),
        (w.end, d.level),
        (w.end + d.release / 2.0, f64::midpoint(1.0, d.level)),
        (w.end + d.release, 1.0),
    ];
    for (t, want) in checks {
        let g = duck_gain(t, &w);
        assert!(near(g, want), "t={t}: {g}, erwartet {want}");
    }
    let o = extend_duck(
        &extend_duck(&extend_duck(&DuckWindow::default(), 0.0, d), 0.5, d),
        1.0,
        d,
    );
    assert!(o.start == 0.0 && near(o.end, 1.0 + d.hold), "verlängert: {o:?}");
    let mut x = 0.0;
    while x < 4.0 {
        assert!(duck_gain(x, &o) >= d.level - 1e-9, "t={x} unter level");
        x += 0.05;
    }
    let at = w.end + d.release / 2.0;
    let w2 = extend_duck(&w, at, d);
    assert!(
        near(duck_gain(at, &w2), duck_gain(at, &w)) && near(duck_gain(at + d.attack, &w2), d.level),
        "Sprung in der Rampe hinauf: {w2:?}"
    );
}

// RU62.13 (B-1002): Das Fest ersetzt Tages-, Nacht- und Kampfmusik, nicht Lobby, Niederlage und Sieg; die Welt wählt das
// Stück über den Himmels-Effekt, sonst gilt der Rückfall.
#[test]
fn festival_replaces_day_night_and_battle_music() {
    let fest = |phase: &'static str, enemies: i64| MusicView {
        phase,
        danger: if enemies > 0 { Danger::Attack } else { Danger::None },
        festival: "lanterns",
        ..MusicView::default()
    };
    for (phase, enemies) in [("day", 0), ("night", 0), ("dusk", 0), ("day", 3)] {
        assert_eq!(
            next(MusicState::None, 1.0, &fest(phase, enemies), false),
            MusicState::Festival,
            "{phase} mit {enemies} Gegnern"
        );
    }
    let lobby = MusicView {
        lobby: true,
        ..fest("day", 0)
    };
    assert_eq!(next(MusicState::Festival, 1.0, &lobby, false), MusicState::Lobby);
    assert_eq!(
        next(MusicState::Festival, 1.0, &fest("day", 0), true),
        MusicState::Defeat
    );
    // Abfahrt: das Fest endet, die Tagesmusik kehrt zurück
    assert_eq!(
        next(MusicState::Festival, 1.0, &view("day", 0, 0, false, false), false),
        MusicState::Day
    );
    assert_eq!(festival_slot("lanterns"), "music:fest:sengoku");
    assert_eq!(festival_slot("torches"), "music:fest:nil");
    assert_eq!(festival_slot("x"), "music:fest");
    assert_eq!(MusicState::Festival.slot(), "music:fest");
}
