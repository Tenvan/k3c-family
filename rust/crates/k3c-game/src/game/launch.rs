//! Port von `run` und `build` aus `native/k3c-game/main.go` (RU48.1): `k3c-game` ohne Unterbefehl und `k3c-game play` öffnen das
//! Fenster mit dem Hauptmenü. Die Sitzung (`local::Session`) ist die Simulation der Schleife, die Grafik lädt das
//! Programm beim ersten Bild (sie braucht die Zeichenfläche): Gemeinsames und die Ebene hinter dem Menü sofort, die
//! übrigen Ebenen neben dem Spiel (`loading_beside.rs`).
//!
//! Ein Fehler vor dem Spiel und ein Panic im Takt stehen als Meldung im Fenster (Go: `showFault`, `fault.go`); Enter, Esc,
//! Leertaste oder A/B am Pad schließt es nach zwei Sekunden, `run` gibt die Meldung danach zurück.

use std::any::Any;
use std::cell::RefCell;
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::rc::Rc;

use k3c_platform::{App, Canvas, Config as WindowConfig, InputState, Rect, WindowMode, log, run_window};

use super::alert::Failure;
use super::fault::Fault;
use super::keytable::key_rows;
use super::levels::planner::Planner;
use super::loading::beside::film_need;
use super::sim::Sim;
use super::{Args, Game, Libs, assemble, packages, parse_args};
use crate::art::complete;
use crate::art::packs::Packs;
use crate::art::{Config as ArtConfig, Library, default_config};
use crate::local::config::{Config as SessionConfig, PlatformLog, default_saves_dir};
use crate::local::session::Session;

/// Hinweis an jede Grafik-Meldung vor dem Spiel, die nicht von den gemalten Bildern kommt (die nennen ihn selbst).
const HINT: &str = "`task gen:gemalt` ausführen oder das Paket neu entpacken, dann neu starten.";

/// Liest die Schalter des Spiels (`parse_args` mit dem Standard-Ordner der Spielstände). Seit RU30.4 sind alle Schalter
/// des Go-Spiels freigegeben (Messmodus: `--measure`, `--warmup`, `--report`, `--measure-frames`, `--measure-load`,
/// `--novsync` und `--pacing`; `--novsync` setzt `Config::novsync` der Plattform, `--pacing` wirkt in Rust nicht).
pub fn parse(rest: &[String]) -> Result<Args, String> {
    parse_args(rest, &default_saves_dir())
}

/// Startet das Spiel im Fenster und läuft bis zum Ende; die Meldung eines Fehlers vor dem Spiel oder eines Panics im
/// Takt kommt als `Err` zurück (nach dem Fenster). Mit `by_window` schließt ein Startfehler das Spielfenster sofort, das
/// Meldungsfenster des Aufrufers nennt ihn.
pub fn run(args: &Args, by_window: bool) -> Result<(), Failure> {
    if !args.shots.is_empty() {
        return super::shots_run::run(args).map_err(Failure::from); // --shots: Bilder von der Grafikkarte, ohne Fenster
    }
    let mut session = play_session(args);
    if tidies_saves(args) {
        session.remove_unloadable_saves(); // nur hier: Bilder und `k3c-game sim` löschen nichts
    }
    let mut app = Launch::with_session(args, session);
    app.by_window = by_window;
    let size = (args.w > 0 && args.h > 0).then_some((args.w as u32, args.h as u32));
    let cfg = WindowConfig {
        title: "K3C".to_string(),
        size,
        novsync: args.measure.no_vsync,
        ..WindowConfig::default()
    };
    play(&mut app, |a| run_window(a, cfg)).map_err(|msg| Failure {
        shown: app.shows(&msg),
        msg,
    })
}

/// Ob der Start unladbare Spielstände löscht: nie bei Messungen und nur im eigenen Ordner neben der EXE. Hinter einem
/// anderen `--saves` können fremde JSON-Dateien liegen.
fn tidies_saves(args: &Args) -> bool {
    args.measure.seconds <= 0.0 && args.saves == default_saves_dir()
}

/// Führt die Schleife `show` aus und sichert danach das laufende Spiel: Fenster-X und Alt+F4 beenden sie ohne
/// `Mode::Quit`, ein Panic der Grafikkarte (etwa voller Speicher beim Hochladen einer Ebene) liegt außerhalb von `draw`.
fn play(app: &mut Launch, show: impl FnOnce(&mut Launch) -> Result<(), String>) -> Result<(), String> {
    let res = catch_unwind(AssertUnwindSafe(|| show(app)))
        .unwrap_or_else(|p| Err(format!("Panic im Fenster: {}", panic_text(p.as_ref()))));
    app.close_game();
    res?;
    app.fault().map(str::to_string).map_or(Ok(()), Err)
}

/// Baut die Schleife aus Sitzung, Grafik und Schaltern; `libs` trägt die Grafik (`Libs::default()` ohne).
pub fn build_game(args: &Args, session: Session, libs: &Libs) -> Result<Game, String> {
    build_game_with(args, Box::new(session), libs)
}

/// Wie `build_game` mit einer beliebigen Simulation (Tests umhüllen die echte Sitzung).
pub fn build_game_with(args: &Args, sim: Box<dyn Sim>, libs: &Libs) -> Result<Game, String> {
    let mut parts = assemble(packages(libs, Some(Box::new(key_rows))))?;
    parts.art.clone_from(&libs.shared); // die Pakete der Ebenen lädt die Schleife
    log::info(
        "🚀 K3C natives Spiel",
        &[
            ("pakete", &parts.names.join(",")),
            ("drawer", &parts.drawers.len()),
            ("spielstaende", &args.saves),
        ],
    );
    let mut game = Game::new(parts, sim, args.clone())?;
    game.wire_stress_starter();
    let set = film_need().level;
    if libs
        .shared
        .as_ref()
        .is_some_and(|l| l.borrow().painted_level(&set).is_some())
    {
        game.hire_film();
    }
    Ok(game)
}

/// Öffnet die Sitzung mit dem Ordner der Spielstände aus den Schaltern.
pub fn open_session(args: &Args) -> Session {
    Session::open(SessionConfig {
        dir: args.saves.clone(),
        ..SessionConfig::default()
    })
}

/// Wie `open_session` für das Spiel im Fenster: Spielstände schreibt ein eigener Thread, damit das Sichern nicht stockt;
/// die Meldungen der Sitzung (Schreibfehler, Absturz des Threads) stehen im Log des Programms.
fn play_session(args: &Args) -> Session {
    let mut session = Session::open(SessionConfig {
        dir: args.saves.clone(),
        log: Some(Box::new(PlatformLog)),
        background: true,
        keep_pending: args.measure.seconds <= 0.0,
        ..SessionConfig::default()
    });
    // B-1494: der Entwickler-Stand ist der Teststand und bietet alle Welten an
    if crate::menu::main_screen::dev_build() {
        session.enable_dev_mode();
    }
    session
}

/// Das Programm als `App`: baut das Spiel beim ersten Bild, fängt Panics und zeigt Fehler als Meldung.
pub struct Launch {
    args: Args,
    session: Option<Session>,
    game: Option<Game>,
    /// Meldung im Fenster; gesetzt: die Schleife zeigt nur sie (`run` gibt sie am Ende zurück)
    fault: Option<Fault>,
    quit: bool,
    /// Einen Startfehler zeigt der Aufrufer in einem Meldungsfenster (B-1445)
    by_window: bool,
    /// Das Spiel stand schon einmal (nach dem ersten Bild)
    started: bool,
    /// Größe des Monitors, auch schon gemeldet, bevor das Spiel steht
    monitor: Option<(u32, u32)>,
}

impl Launch {
    /// Das Programm mit offener Sitzung; Spiel und Grafik entstehen beim ersten Bild.
    pub fn new(args: &Args) -> Launch {
        Launch::with_session(args, open_session(args))
    }

    fn with_session(args: &Args, session: Session) -> Launch {
        Launch {
            args: args.clone(),
            session: Some(session),
            game: None,
            fault: None,
            quit: false,
            by_window: false,
            started: false,
            monitor: None,
        }
    }

    /// Das Spiel, sobald es steht (nach dem ersten Bild).
    pub fn game(&self) -> Option<&Game> {
        self.game.as_ref()
    }

    /// Die Meldung, wenn Start oder Takt gescheitert sind, sonst der Fehler, den das Spiel im Fenster gemeldet hat
    /// (`Game::fault`).
    pub fn fault(&self) -> Option<&str> {
        self.fault
            .as_ref()
            .map(Fault::err)
            .or_else(|| self.game.as_ref().and_then(Game::fault))
    }

    /// Hat das Spielfenster die Meldung `msg` lesbar gezeigt?
    fn shows(&self, msg: &str) -> bool {
        self.fault() == Some(msg) && (self.started || !self.by_window)
    }

    /// Beendet und sichert das laufende Spiel; nach einem regulären Ende gibt es keins mehr. Ein abgebrochener Messlauf
    /// sichert nicht. Ein Panic dabei (das Spiel kann beschädigt sein) steht nur im Log.
    fn close_game(&mut self) {
        let measuring = self.args.measure.seconds > 0.0;
        let Some(g) = self.game.as_mut().filter(|_| !measuring) else {
            return;
        };
        if let Err(p) = catch_unwind(AssertUnwindSafe(|| g.close_sim())) {
            log::error(
                "💥 Sichern beim Beenden abgestürzt",
                &[("err", &panic_text(p.as_ref()))],
            );
        }
    }

    /// Hält die Meldung fest (Fenster, stderr, Rückgabe) und verwirft das Spiel.
    fn fail(&mut self, msg: String) {
        log::error("💥 Fehler im Spiel, Meldung im Fenster", &[("err", &msg)]);
        self.fault = Some(if msg.starts_with("Grafik") {
            Fault::missing(msg)
        } else {
            Fault::new(msg)
        });
        self.game = None;
        // Messlauf ohne Fenster-Fehlerbild (Go: `showFault` nur ohne `--measure`): sofort mit Fehler enden
        if self.args.measure.seconds > 0.0 || (self.by_window && !self.started) {
            self.quit = true;
        }
    }

    /// Baut das Spiel mit der Grafik auf `c`.
    fn build(&mut self, c: &mut dyn Canvas) -> Result<Game, String> {
        let session = self.session.take().ok_or("Sitzung fehlt")?;
        let libs = load_libs(&self.args, c)?;
        build_game(&self.args, session, &libs)
    }
}

impl App for Launch {
    fn step(&mut self, input: &InputState, dt: f64) {
        if let Some(f) = &mut self.fault {
            self.quit |= f.update(input); // Enter, Esc, Leertaste oder A/B am Pad (Go: `Fault.Update`)
            return;
        }
        let Some(g) = self.game.as_mut() else {
            return;
        };
        if let Err(p) = catch_unwind(AssertUnwindSafe(|| g.step(input, dt))) {
            self.fail(format!("Panic im Takt: {}", panic_text(p.as_ref())));
        }
    }

    fn draw(&mut self, c: &mut dyn Canvas, alpha: f64) {
        if self.fault.is_none() && self.game.is_none() {
            match catch_unwind(AssertUnwindSafe(|| self.build(c))) {
                Ok(Ok(mut g)) => {
                    if let Some((w, h)) = self.monitor {
                        g.monitor(w, h);
                    }
                    self.game = Some(g);
                    self.started = true;
                }
                Ok(Err(e)) => self.fail(e),
                Err(p) => self.fail(format!("Panic beim Start: {}", panic_text(p.as_ref()))),
            }
        }
        if let Some(g) = self.game.as_mut()
            && let Err(p) = catch_unwind(AssertUnwindSafe(|| g.draw(c, alpha)))
        {
            self.close_game(); // Zeichnen ändert den Raum nicht, sein Stand ist heil
            self.fail(format!("Panic beim Zeichnen: {}", panic_text(p.as_ref())));
        }
        if let Some(f) = &self.fault {
            let (w, h) = c.size();
            c.layer(0); // ein Panic im Spiel kann Ebene und Ausschnitt verstellt haben
            c.clip(None);
            c.rect(Rect::new(0.0, 0.0, w, h), [0.0, 0.0, 0.0, 1.0]);
            c.layer(30);
            f.draw(c);
        }
    }

    fn done(&self) -> bool {
        self.quit || self.game.as_ref().is_some_and(Game::done)
    }

    fn window(&self) -> Option<WindowMode> {
        self.game.as_ref().and_then(App::window)
    }

    fn monitor(&mut self, w: u32, h: u32) {
        self.monitor = Some((w, h));
        if let Some(g) = &mut self.game {
            g.monitor(w, h);
        }
    }
}

/// Text eines Panics (`&str` oder `String`).
pub(super) fn panic_text(p: &(dyn Any + Send)) -> String {
    p.downcast_ref::<&str>()
        .map(|s| (*s).to_string())
        .or_else(|| p.downcast_ref::<String>().cloned())
        .unwrap_or_else(|| "unbekannt".to_string())
}

/// Grafik-Pfade: Standard im Repo, `--grafik` ersetzt den Grafik-Ordner.
fn art_config(args: &Args) -> ArtConfig {
    let mut cfg = default_config();
    if !args.grafik.is_empty() {
        cfg.grafik_dir = args.grafik.clone().into();
    }
    cfg
}

/// Öffnet die Grafik auf `c`: die gemalten Pakete, dazu die Bibliothek der Welt (Schriften, liest nur) und die geteilte.
/// Die gemalte Grafik kommt zuerst: Fehlt sie, soll die Meldung sie nennen.
pub(super) fn load_libs(args: &Args, c: &mut dyn Canvas) -> Result<Libs, String> {
    open_libs(art_config(args), c)
}

/// Wie `load_libs`, mit den Pfaden aus `cfg`.
fn open_libs(cfg: ArtConfig, c: &mut dyn Canvas) -> Result<Libs, String> {
    let packs = load_painted(&cfg.grafik_dir, c)?;
    let open = |cfg| Library::new(cfg).map_err(|e| format!("Grafik: {e}\n{HINT}"));
    let (mut wlib, mut slib) = (open(cfg.clone())?, open(cfg)?);
    (wlib.shelf, slib.painted) = (Some(packs.shelf()), Some(packs.art()));
    slib.packs = Some(packs);
    Ok(Libs {
        world: Some(Rc::new(wlib)),
        shared: Some(Rc::new(RefCell::new(slib))),
    })
}

/// Prüft die gemalte Grafik und lädt Gemeinsames samt der Ebene von Film und Kulisse, die übrigen kommen später neben dem
/// Spiel. Fehlt etwas oder kann die Zeichenfläche nicht malen, startet kein Spiel; der Fehler ist die Meldung im Fenster.
fn load_painted(grafik: &std::path::Path, c: &mut dyn Canvas) -> Result<Packs, String> {
    let files = complete::files(grafik)?;
    if !c.can_paint() {
        return Err("Diese Grafikkarte kann die gemalte Welt nicht zeichnen.".to_string());
    }
    let book = Box::new(Planner::open()?);
    let packs = Packs::start(files, book, film_need(), c).map_err(|e| complete::broken(&e))?;
    let art = packs.art();
    log::info(
        "📂 Gemalte Grafik geladen",
        &[("bewegungen", &art.len()), ("mib", &(art.bytes() >> 20))],
    );
    Ok(packs)
}

#[cfg(test)]
#[path = "launch_tests.rs"]
pub(in crate::game) mod launch_tests;
