//! Tests von `launch.rs` (RU48.1): Start ohne Fenster, zwei Spieler, Meldung statt Absturz bei fehlender Grafik.

use super::*;
use crate::game::fault::GUARD_TICKS;
use crate::game::stack::Mode;
use crate::game::testutil::{Log, LogDrawer};
use crate::local::testutil::{TWO_DEVICES, TempDir, crash_room, saved_depth, switch_stage};
use crate::view::layer::Layer;
use k3c_platform::run_headless;
use std::path::Path;

/// Spielstand-Ordner der Tests (im Workspace-`target/`, wird nur gelesen).
fn saves() -> String {
    format!("{}/../../target/launch-test", env!("CARGO_MANIFEST_DIR"))
}

fn args(extra: &[&str]) -> Args {
    let mut v: Vec<String> = ["--saves".to_string(), saves()].to_vec();
    v.extend(extra.iter().map(|s| (*s).to_string()));
    parse(&v).unwrap()
}

#[test]
fn ohne_schalter_gilt_der_standardordner() {
    let a = parse(&[]).unwrap();
    assert_eq!(a.saves, default_saves_dir());
    assert!(!a.scene.direct(), "ohne Szene zeigt das Spiel das Hauptmenü");
}

#[test]
fn hauptmenue_ohne_taktung_und_erstes_bild() {
    let a = args(&[]);
    let mut g = build_game(&a, open_session(&a), &Libs::default()).unwrap();
    assert_eq!(g.mode(), Mode::Menu);
    assert!(g.screen().is_some(), "Hauptmenü liegt oben");
    let mut c = k3c_platform::NullCanvas::default();
    k3c_platform::App::draw(&mut g, &mut c, 0.0);
}

/// Szene mit zwei Spielern (Tastatur und Pad 0, wie Menü → Neues Spiel mit zwei Geräten): das Spiel steht.
#[test]
fn neues_spiel_mit_zwei_geraeten_steht() {
    let a = args(&["--seed", "smoke", "--players", "2"]);
    let g = build_game(&a, open_session(&a), &Libs::default()).unwrap();
    assert_eq!(g.mode(), Mode::Play);
}

/// Der erste Takt liefert zwei Spieler und zwei Zellen.
#[test]
fn neues_spiel_erster_takt_zwei_spieler() {
    let a = args(&["--seed", "smoke", "--players", "2"]);
    let mut g = build_game(&a, open_session(&a), &Libs::default()).unwrap();
    let raw = k3c_platform::InputState::new();
    k3c_platform::App::step(&mut g, &raw, 1.0 / 30.0);
    assert_eq!(g.frame().seats.len(), 2);
    assert_eq!(g.frame().cells.len(), 2);
}

/// Das Fehlerfenster vor dem Spiel läuft, bis eine Beenden-Taste kommt (Go: `showFault`): Leertaste beendet wie Enter,
/// eine andere Taste nicht. Die ersten zwei Sekunden beendet keine.
#[test]
fn fehlerfenster_endet_mit_der_beenden_taste() {
    use k3c_platform::{InputScript, Key, ScriptEntry};
    let press = |step: u64, key: Key| {
        [
            ScriptEntry {
                step,
                keys: vec![key],
                pads: Vec::new(),
            },
            ScriptEntry {
                step: step + 1,
                keys: Vec::new(),
                pads: Vec::new(),
            },
        ]
    };
    let a = args(&["--grafik", "gibt-es-nicht"]);
    let mut app = Launch::new(&a);
    let space = InputScript::new(press(2, Key::Space).to_vec());
    run_headless(&mut app, GUARD_TICKS, Some(&space));
    assert!(app.fault().is_some() && !app.done(), "noch gesperrt");
    let other = InputScript::new(press(5, Key::A).to_vec());
    run_headless(&mut app, 12, Some(&other));
    assert!(app.fault().is_some() && !app.done(), "eine andere Taste beendet nicht");
    run_headless(&mut app, 12, Some(&space));
    assert!(app.done(), "Leertaste beendet das Fehlerfenster");
    assert!(app.fault().is_some(), "die Meldung bleibt für stderr und Exit 1");
}

/// Seit RU30.4 ist der Messmodus freigegeben: `--measure` mit allen Begleit-Schaltern wird angenommen und gelesen.
#[test]
fn schalter_des_messmodus_werden_angenommen() {
    let v: Vec<String> = [
        "--seed=t",
        "--measure=5",
        "--warmup=2",
        "--report=r.json",
        "--novsync",
        "--measure-frames=b.jsonl",
        "--measure-load=5,160,120",
        "--pacing=x",
    ]
    .iter()
    .map(|s| (*s).to_string())
    .collect();
    let a = parse(&v).unwrap_or_else(|e| unreachable!("{e}"));
    let m = &a.measure;
    assert!(m.seconds == 5.0 && m.warmup == 2.0 && m.no_vsync, "{m:?}");
    assert_eq!(
        (m.report.as_str(), m.frames.as_str(), m.load.as_str()),
        ("r.json", "b.jsonl", "5,160,120")
    );
}

/// Seit RU30.3 ist der Dev-Schalter `--stats` freigegeben; `--river` gibt es nicht mehr.
#[test]
fn dev_schalter_stats_wird_angenommen() {
    let a = parse(&["--stats".to_string()]);
    assert!(a.is_ok_and(|a| a.stats));
    assert!(parse(&["--river=tiles".to_string()]).is_err());
}

/// Seit RU30.2 sind Aufnahme, Eingabe-Folge, Ablauf und Ladeanzeige freigegeben.
#[test]
fn schalter_der_aufnahme_werden_angenommen() {
    for f in [
        &["--shots=x"][..],
        &["--shots=x", "--input", "0@0=R"],
        &["--shots=x", "--flow"],
        &["--shots=x", "--stall"],
    ] {
        let v: Vec<String> = f.iter().map(|s| (*s).to_string()).collect();
        assert!(parse(&v).is_ok(), "{f:?}");
    }
}

/// Ein Schreibfehler im echten Spiel steht im Log des Programms (B-1369). stderr liest nur ein anderer Prozess: Der Test
/// startet sich selbst noch einmal, dieser zweite Lauf spielt mit einem Ordner, den es nicht geben kann.
#[test]
fn schreibfehler_steht_im_log_des_spiels() {
    use crate::view::input::{DeviceID, DeviceKind};
    use crate::view::session::{NewGame, Session as _};
    const CHILD: &str = "K3C_TEST_SCHREIBFEHLER";
    if std::env::var_os(CHILD).is_some() {
        let mut a = args(&[]);
        a.saves = format!("{}/Cargo.toml/saves", env!("CARGO_MANIFEST_DIR")); // unter einer Datei
        let mut s = play_session(&a);
        s.new_game(NewGame {
            name: "logprobe".into(),
            devices: vec![
                DeviceID::new(DeviceKind::Keyboard, 0),
                DeviceID::new(DeviceKind::Gamepad, 0),
            ],
            ..NewGame::default()
        })
        .unwrap();
        switch_stage(&mut s);
        s.pause(true); // sichert den Wechsel im Thread
        let _ = s.list(); // wartet auf den Thread
        return;
    }
    let out = std::process::Command::new(std::env::current_exe().unwrap())
        .args(["--exact", "--nocapture"])
        .arg(std::thread::current().name().unwrap())
        .env(CHILD, "1")
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{text}");
    let line = text.lines().find(|l| l.contains("Spielstand nicht gespeichert"));
    let line = line.unwrap_or_else(|| panic!("kein Schreibfehler im Log: {text}"));
    assert!(
        line.starts_with("ERROR 💥") && line.contains("save=logprobe err="),
        "{line}"
    );
    assert!(!text.contains("campaignId"), "Inhalt des Spielstands im Log: {text}");
}

/// Das Programm mit der Sitzung `s` in einem Spiel ohne Grafik.
fn launched(a: &Args, s: Session) -> Launch {
    let game = build_game(a, s, &Libs::default()).unwrap();
    Launch {
        game: Some(game),
        session: None,
        ..Launch::new(a)
    }
}

/// Schalter mit eigenem Ordner der Spielstände.
fn args_in(dir: &TempDir, extra: &[&str]) -> Args {
    let mut a = args(extra);
    a.saves = dir.dir();
    a
}

/// Ein laufendes Spiel „fenster“ der echten Sitzung, drei Takte nach einem Stufenwechsel; gespeichert ist noch nichts.
fn switched(a: &Args) -> Session {
    use crate::view::session::{NewGame, Session as _};
    let mut s = play_session(a);
    let g = NewGame {
        name: "fenster".into(),
        devices: TWO_DEVICES.to_vec(),
        ..NewGame::default()
    };
    s.new_game(g).unwrap();
    switch_stage(&mut s);
    assert_eq!(
        saved_depth(Path::new(&a.saves), "fenster"),
        None,
        "die Frist läuft noch"
    );
    s
}

/// Fenster-X oder Alt+F4 kurz nach einem Stufenwechsel: Die Datei zeigt die neue Tiefe.
#[test]
fn fenster_zu_sichert_den_stufenwechsel() {
    let dir = TempDir::new();
    let a = args_in(&dir, &[]);
    play(&mut launched(&a, switched(&a)), |_| Ok(())).unwrap();
    assert_eq!(saved_depth(dir.path(), "fenster"), Some(1));
}

/// Ein Panic der Grafikkarte kurz nach dem Stufenwechsel sichert die neue Tiefe und kommt als Fehler zurück.
#[test]
fn panic_im_fenster_sichert_den_stufenwechsel() {
    let dir = TempDir::new();
    let a = args_in(&dir, &[]);
    let err = play(&mut launched(&a, switched(&a)), |_| panic!("Speicher voll")).unwrap_err();
    assert_eq!(err, "Panic im Fenster: Speicher voll");
    assert_eq!(saved_depth(dir.path(), "fenster"), Some(1));
}

/// Meldet das Spiel mitten im Lauf einen Fehler (kaputte Ebene), sichert die Taste, die es beendet, die neue Tiefe.
#[test]
fn fehlermeldung_sichert_den_stand() {
    use k3c_platform::{InputScript, Key, ScriptEntry};
    let dir = TempDir::new();
    let a = args_in(&dir, &[]);
    let mut app = launched(&a, switched(&a));
    let err = "Gemalte Ebene Tiefe 1 (Höhle) ist kaputt: hoehle/fels fehlt.";
    app.game.as_mut().unwrap().report_fault(err.to_string());
    let press = |step, keys| ScriptEntry {
        step,
        keys,
        pads: Vec::new(),
    };
    let enter = InputScript::new(vec![press(2, vec![Key::Enter]), press(3, Vec::new())]);
    run_headless(&mut app, GUARD_TICKS, None);
    run_headless(&mut app, 2, Some(&enter));
    assert_eq!((app.done(), app.fault()), (false, Some(err)), "wartet auf die Taste");
    assert_eq!(saved_depth(dir.path(), "fenster"), None);
    run_headless(&mut app, 5, Some(&enter));
    assert!(app.done());
    assert_eq!(saved_depth(dir.path(), "fenster"), Some(1));
}

/// Fenster-X mitten im Spiel sichert den letzten Takt; ein abgebrochener Messlauf schreibt nichts.
#[test]
fn fenster_zu_sichert_den_letzten_takt() {
    for (extra, writes) in [(&[][..], true), (&["--measure", "60"][..], false)] {
        let dir = TempDir::new();
        let mut v = vec!["--seed", "smoke", "--players", "2"];
        v.extend(extra);
        let a = args_in(&dir, &v);
        let mut app = launched(&a, play_session(&a));
        let mut time = 0.0;
        play(&mut app, |app| {
            run_headless(app, 40, None);
            assert!(!app.done(), "niemand hat beendet");
            time = app.game().unwrap().frame().stages[0].world.as_ref().unwrap().time;
            Ok(())
        })
        .unwrap();
        let files: Vec<_> = std::fs::read_dir(dir.path())
            .unwrap()
            .flatten()
            .filter(|e| e.path().extension().is_some_and(|x| x == "json"))
            .collect();
        assert_eq!(files.len(), usize::from(writes), "{extra:?}");
        for f in files {
            let v: serde_json::Value = serde_json::from_slice(&std::fs::read(f.path()).unwrap()).unwrap();
            assert_eq!(v["time"].as_f64(), Some(time), "Spielzeit des letzten Takts");
        }
    }
}

/// Ein Panic beim Zeichnen sichert, bevor das Spiel verworfen wird; ein Panic im Takt des Raums sichert nicht.
#[test]
fn panic_beim_zeichnen_sichert_im_takt_nicht() {
    let dir = TempDir::new();
    let a = args_in(&dir, &["--seed", "smoke", "--players", "2"]);
    let mut app = launched(&a, play_session(&a));
    run_headless(&mut app, 5, None);
    let saves = || {
        std::fs::read_dir(dir.path())
            .unwrap()
            .flatten()
            .filter(|e| e.path().is_file())
            .count()
    };
    assert_eq!(saves(), 0, "noch nichts gesichert");
    let broken = LogDrawer {
        panics: true,
        ..LogDrawer::new(Layer::HUD, "kaputt", &Log::default())
    };
    app.game.as_mut().unwrap().parts.drawers.push(Box::new(broken));
    app.draw(&mut k3c_platform::NullCanvas::default(), 0.0);
    assert!(app.game().is_none() && app.fault().is_some_and(|f| f.contains("Panic beim Zeichnen")));
    assert_eq!(saves(), 1);

    let dir = TempDir::new();
    let a = args_in(&dir, &[]);
    let mut s = switched(&a);
    crash_room(&mut s);
    play(&mut launched(&a, s), |_| Ok(())).unwrap();
    assert_eq!(
        saved_depth(dir.path(), "fenster"),
        None,
        "Stand eines abgestürzten Raums"
    );
}

/// B-1386: „Weiter“ melden das Pause-Menü und die Sitzung im selben Bild, zu hören ist es einmal; ebenso die Pause. Gleich,
/// welche Bildhälfte pausiert und ob sie mit B, Esc (Zurück und Menü zugleich), der Menü-Taste oder „Fortsetzen“ weiterspielt.
#[test]
fn pause_und_weiter_klingen_einmal() {
    use crate::audio::events::{SLOT_UI_PAUSE, SLOT_UI_RESUME, is_ui};
    use crate::view::frame::CueKind;
    let keys = [
        "0@5=a:menu,0@10=a:back",
        "0@5=a:menu,0@10=a:back,0@10=a:menu",
        "1@5=a:menu,1@10=a:back",
        "1@5=a:menu,1@10=a:menu",
        "0@5=a:menu,1@5=a:menu,1@10=a:confirm",
    ];
    for script in keys {
        let dir = TempDir::new();
        let a = args_in(&dir, &["--seed", "smoke", "--players", "2", "--input", script]);
        let mut g = build_game(&a, open_session(&a), &Libs::default()).unwrap();
        let mut sound = crate::audio::Sound::new();
        let (mut heard, mut told) = (Vec::new(), 0);
        for _ in 0..20 {
            run_headless(&mut g, 1, None);
            let f = g.frame();
            told += f.cues.iter().filter(|c| c.kind == CueKind::Resume).count();
            let mix = sound.plan.plan(f);
            heard.extend(
                mix.effects
                    .iter()
                    .filter(|r| is_ui(&r.slot))
                    .map(|r| r.slot.to_string()),
            );
        }
        assert_eq!(told, 2, "{script}: Menü und Sitzung melden beide");
        assert_eq!(heard, [SLOT_UI_PAUSE, SLOT_UI_RESUME], "{script}");
        assert_eq!(g.mode(), Mode::Play, "{script}");
    }
}

#[path = "launch_art_tests.rs"]
pub(in crate::game) mod art;

/// B-1445: Ein Startfehler schließt ohne Konsole das Spielfenster sofort und gilt als ungezeigt; mit Konsole bleibt die
/// Meldung im Spielfenster stehen.
#[test]
fn startfehler_geht_ohne_konsole_an_das_meldungsfenster() {
    for by_window in [true, false] {
        let mut app = Launch::new(&args(&["--grafik", "gibt-es-nicht"]));
        app.by_window = by_window;
        app.draw(&mut k3c_platform::NullCanvas::default(), 0.0);
        let msg = app.fault().expect("Meldung").to_string();
        assert!(msg.contains("gibt-es-nicht"), "{msg}");
        assert_eq!((app.done(), app.shows(&msg)), (by_window, !by_window));
    }
    assert!(!Launch::new(&args(&[])).shows("Fenster geht nicht auf"));
}

// B-1449: Hinter `--saves` können fremde Dateien liegen, dort löscht der Start nichts.
#[test]
fn aufgeraeumt_wird_nur_der_eigene_ordner() {
    let args = |list: &[&str]| parse(&list.iter().map(ToString::to_string).collect::<Vec<_>>()).expect("Schalter");
    assert!(super::tidies_saves(&args(&[])));
    assert!(!super::tidies_saves(&args(&["--saves", "data"])));
    assert!(!super::tidies_saves(&args(&["--measure", "5"])));
}
