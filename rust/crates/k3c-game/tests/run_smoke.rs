//! Smoke-Test des Spiels ohne Fenster (RU48.2, RU48.3): ein neues Spiel mit zwei Spielern läuft 17 000 Takte (567 s,
//! über den Beginn der Nacht bei 480 s hinaus) durch dieselbe Verdrahtung wie `k3c-game` (`game::launch`), ohne Grafik. Spieler 1 (Tastatur)
//! läuft am Tag durch die Stufe hin und her und zahlt, in der Nacht steht er an der Burg; Spieler 2 (Pad 0) steht. Er
//! kehrt vor dem Bau des freiwilligen Endbosses um (B-1419): Wer ohne Gold hineinläuft, verliert dort die Krone und damit
//! die Partie. Geprüft: kein Panic, dieselbe Partie läuft ohne Ausgang mit beiden Spielern durch, die Zeit der Welt wächst
//! in jedem Takt, Spieler 1 läuft und zahlt wirklich, in der Nacht erscheinen Gegner, Zeichnen läuft in jedem Bild.

#![allow(clippy::unwrap_used, clippy::expect_used, clippy::panic)] // Testcode: Fehlschlag ist der Befund

use k3c_game::game::keytable::keys_for;
use k3c_game::game::launch::{build_game, parse};
use k3c_game::game::{Game, Libs};
use k3c_game::local::config::Config;
use k3c_game::local::session::Session;
use k3c_game::view::frame::Outcome;
use k3c_game::view::keys::{KEY_MOVE, KEY_PAY};
use k3c_game::view::profile::PROFILE_WASD;
use k3c_platform::{App, Canvas, InputScript, InputState, ScriptEntry, run_headless};

/// Takte des Laufs: Die Nacht beginnt nach 6 min Tag und 2 min Dämmerung (480 s, 14400 Takte); 17 000 Takte (567 s)
/// reichen in die Nacht, 6000 Takte (200 s) endeten noch am Tag (Abweichung von AC-02, Grund im Ergebnis RU48.3).
const TICKS: u32 = 17_000;

/// Beginn der Nacht in Takten (siehe `TICKS`).
const NIGHT: u64 = 14_400;
/// Eine Strecke von Spieler 1 am Tag in Takten: 80 s, rund 400 Units vom Start (272) bis 671. Der Bau liegt mit diesem
/// Seed bei 750 und löst 15 Units davor aus.
const LEG: u64 = 2_400;
/// Weg vom Start zur Burg (400) am Abend in Takten.
const TO_CASTLE: u64 = 768;

/// Leerer Spielstand-Ordner je Test (unter `target/tmp`): Einstellungen und Spielstände früherer Läufe ändern sonst die
/// Tastenbelegung und damit den Lauf.
fn saves(name: &str) -> String {
    let dir = format!("{}/{name}", env!("CARGO_TARGET_TMPDIR"));
    let _ = std::fs::remove_dir_all(&dir);
    dir
}

/// Laufrichtung von Spieler 1 im Takt `step`: am Tag abwechselnd eine Strecke nach rechts und zurück, zu Beginn der Nacht
/// bis zur Burg, dann steht er. Liefert den Index in `keys_for(…, KEY_MOVE)` (0 links, 1 rechts).
fn direction(step: u64) -> Option<usize> {
    if step >= NIGHT {
        return (step < NIGHT + TO_CASTLE).then_some(1);
    }
    Some(if (step / LEG).is_multiple_of(2) { 1 } else { 0 })
}

/// Eingabe von Spieler 1 mit der Tastenbelegung `half` (0 wasd, 1 pfeile): läuft nach `direction`, tippt alle 30 Takte
/// „zahlen“.
fn script(half: i64) -> InputScript {
    let walk = keys_for(half, KEY_MOVE);
    let pay = *keys_for(half, KEY_PAY).first().expect("Taste zahlen");
    let entries = (0..u64::from(TICKS))
        .step_by(15)
        .enumerate()
        .map(|(i, step)| {
            let mut keys: Vec<_> = direction(step).map(|d| walk[d]).into_iter().collect();
            // selten werfen: losgelassene Münzen bleiben liegen (B-1535), sonst steht der Beutel bald leer
            if i % 8 == 0 {
                keys.push(pay);
            }
            ScriptEntry {
                step,
                keys,
                pads: Vec::new(),
            }
        })
        .collect();
    InputScript::new(entries)
}

/// Schleife mit Messung: Zeit der Welt, größte Zahl Gegner, gezeichnete Bilder, dazu je Takt der Lauf der Partie.
struct Probe {
    g: Game,
    ticks: u64,
    time: f64,
    max_enemies: usize,
    frames: u64,
    /// Takte ohne laufende Partie zu zweit (Menü, Ausgang, fehlender Spieler)
    broken: u64,
    /// Takte, in denen die Zeit der Welt nicht wuchs
    stalled: u64,
    /// westlichster und östlichster Ort von Spieler 1
    walked: (f64, f64),
    /// Münzen, die Spieler 1 gezahlt hat
    paid: usize,
}

impl Probe {
    fn new(g: Game) -> Self {
        Self {
            g,
            ticks: 0,
            time: 0.0,
            max_enemies: 0,
            frames: 0,
            broken: 0,
            stalled: 0,
            walked: (f64::MAX, f64::MIN),
            paid: 0,
        }
    }
}

impl App for Probe {
    fn step(&mut self, input: &InputState, dt: f64) {
        self.g.step(input, dt);
        self.ticks += 1;
        let f = self.g.frame();
        self.broken += u64::from(f.seats.len() != 2 || f.outcome != Outcome::None);
        self.paid += f.events.iter().filter(|e| e.type_() == "coinGive").count();
        let world = f.stages.first().and_then(|s| s.world.as_deref());
        if let Some(w) = world {
            self.stalled += u64::from(w.time <= self.time);
            if let Some(p) = w.players.first() {
                self.walked = (self.walked.0.min(p.x), self.walked.1.max(p.x));
            }
            self.time = w.time;
            self.max_enemies = self.max_enemies.max(w.enemies.len());
        }
    }

    fn draw(&mut self, c: &mut dyn Canvas, alpha: f64) {
        self.g.draw(c, alpha);
        self.frames += 1;
    }

    fn done(&self) -> bool {
        self.g.done()
    }
}

/// Das Skript spielt ab der gebauten Burg: ohne Gründung kämen keine Wellen (B-1469).
fn with_castle(dir: &str) -> Session {
    Session::open(Config {
        dir: dir.to_string(),
        castle_start: true,
        ..Config::default()
    })
}

#[test]
fn zwei_spieler_17000_takte_ohne_panic() {
    let args = parse(&[
        "--saves".into(),
        saves("run-smoke"),
        "--seed".into(),
        "smoke".into(),
        "--players".into(),
        "2".into(),
    ])
    .expect("Schalter");
    let g = build_game(&args, with_castle(&args.saves), &Libs::default()).expect("Spiel");
    let half = i64::from(g.frame().settings.keyboard_profile() != PROFILE_WASD);
    let mut p = Probe::new(g);
    run_headless(&mut p, TICKS, Some(&script(half)));
    assert_eq!(p.ticks, u64::from(TICKS), "alle Takte gerechnet");
    assert_eq!(p.frames, u64::from(TICKS), "jedes Bild gezeichnet");
    assert_eq!(p.broken, 0, "eine Partie zu zweit, ohne Ausgang und Menü");
    assert_eq!(p.stalled, 0, "die Zeit der Welt wächst in jedem Takt");
    assert!(p.time > 500.0, "Zeit der Welt wächst: {}", p.time);
    assert!(p.walked.1 - p.walked.0 > 300.0, "Spieler 1 läuft: {:?}", p.walked);
    assert!(p.paid > 0, "Spieler 1 zahlt");
    assert!(p.max_enemies > 0, "in der Nacht erscheinen Gegner");
    assert_eq!(p.g.frame().seats.len(), 2, "zwei Spieler");
}

/// Ohne Takte: Menü → Frame ist lieferbar, die Sitzung hat keine Welt.
#[test]
fn menue_liefert_frame_ohne_spiel() {
    let args = parse(&["--saves".into(), saves("run-smoke-leer")]).expect("Schalter");
    let mut g = build_game(&args, with_castle(&args.saves), &Libs::default()).expect("Spiel");
    assert!(g.screen().is_some());
    let mut c = k3c_platform::NullCanvas::default();
    g.draw(&mut c, 0.0);
    assert!(g.frame().stages.is_empty() && g.frame().seats.is_empty());
}

/// Eingabe: je Taste ein Druck von 3 Takten, alle 12 Takte einer (Menüs nehmen nur die Flanke).
fn presses(keys: &[k3c_platform::Key]) -> InputScript {
    let entries = keys
        .iter()
        .enumerate()
        .flat_map(|(i, &key)| {
            let step = 12 * (i as u64 + 1);
            [
                ScriptEntry {
                    step,
                    keys: vec![key],
                    pads: Vec::new(),
                },
                ScriptEntry {
                    step: step + 3,
                    keys: Vec::new(),
                    pads: Vec::new(),
                },
            ]
        })
        .collect();
    InputScript::new(entries)
}

/// Hauptmenü → Neues Spiel → Welt → Lobby → Spiel, nur mit Enter (Tastatur 1): Menüs liefern ohne Spielstände keinen
/// Panic (Spielstand-Liste, Weltliste), das Spiel startet und läuft.
#[test]
fn menue_neues_spiel_startet_und_laeuft() {
    let args = parse(&["--saves".into(), saves("run-smoke-menue")]).expect("Schalter");
    let g = build_game(&args, with_castle(&args.saves), &Libs::default()).expect("Spiel");
    let mut p = Probe::new(g);
    use k3c_platform::Key::{ArrowDown, Enter};
    // Neues Spiel, Welt bestätigen, in der Lobby fünf Zeilen nach unten auf „Start“, bestätigen
    let keys = [
        Enter, Enter, ArrowDown, ArrowDown, ArrowDown, ArrowDown, ArrowDown, Enter,
    ];
    run_headless(&mut p, 600, Some(&presses(&keys)));
    assert_eq!(p.g.mode(), k3c_game::game::Mode::Play, "Neues Spiel läuft");
    assert!(!p.g.frame().seats.is_empty(), "mindestens ein Spieler");
    assert!(p.time > 0.0, "die Welt läuft");
}
