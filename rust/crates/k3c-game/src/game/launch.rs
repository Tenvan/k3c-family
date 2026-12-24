//! Port von `run` und `build` aus `native/k3c-game/main.go` (RU48.1): `k3c-game` ohne Unterbefehl und `k3c-game play` öffnen das
//! Fenster mit dem Hauptmenü. Die Sitzung (`local::Session`) ist die Simulation der Schleife, die Grafik lädt das
//! Programm beim ersten Bild (`LevelLoad` braucht die Zeichenfläche): die Welt (alle Biome) und die Rigs sofort, die
//! übrige Grafik je Stufe mit Ladeanzeige (`LibLoader`, RU30.1).
//!
//! Abweichungen von Go: Die Grafik der Welt aller Biome liegt gemeinsam im Speicher, weil `world` seine Bibliothek nur
//! liest (`Rc<Library>`); je Stufe lädt nur die geteilte Bibliothek (B-1109, Rest siehe Ticket). Ein Fehler vor dem Spiel und ein Panic im Takt stehen als Meldung im
//! Fenster (Go: `showFault`, `fault.go`); Enter, Esc, Leertaste oder A/B am Pad schließt es, `run` gibt die Meldung danach zurück.

use std::any::Any;
use std::cell::RefCell;
use std::collections::BTreeSet;
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::rc::Rc;

use k3c_data::{Source, load_all};
use k3c_platform::{App, Canvas, Config as WindowConfig, InputState, Rect, log, run_window};
use k3c_sim::state::World;

use super::fault::Fault;
use super::keytable::key_rows;
use super::levels::planner::Planner;
use super::loading::beside::film_need;
use super::sim::Sim;
use super::{Args, Game, LibLoader, Libs, Loader, assemble, packages, parse_args};
use crate::art::packs::Packs;
use crate::art::{Config as ArtConfig, Levels, Library, default_config};
use crate::local::config::{Config as SessionConfig, PlatformLog, default_saves_dir};
use crate::local::session::Session;
use crate::world;

/// Hinweis an jede Grafik-Meldung vor dem Spiel.
const HINT: &str = "Erst `task gen:paper` ausführen (rendert die Grafik nach public/grafik), dann neu starten.";
/// Schlüssel des einen Levels, unter dem alle Sheets liegen.
const LEVEL: &str = "spiel";

/// Liest die Schalter des Spiels (`parse_args` mit dem Standard-Ordner der Spielstände). Seit RU30.4 sind alle Schalter
/// des Go-Spiels freigegeben (Messmodus: `--measure`, `--warmup`, `--report`, `--measure-frames`, `--measure-load`,
/// `--novsync` und `--pacing`; `--novsync` setzt `Config::novsync` der Plattform, `--pacing` wirkt in Rust nicht).
pub fn parse(rest: &[String]) -> Result<Args, String> {
    parse_args(rest, &default_saves_dir())
}

/// Startet das Spiel im Fenster und läuft bis zum Ende; die Meldung eines Fehlers vor dem Spiel oder eines Panics im
/// Takt kommt als `Err` zurück (nach dem Fenster).
pub fn run(args: &Args) -> Result<(), String> {
    if args.assets {
        return print_assets(); // --assets: ohne Fenster und ohne Grafik
    }
    if !args.shots.is_empty() {
        return super::shots_run::run(args); // --shots: Bilder gegen den Software-Rasterer, ohne Fenster
    }
    let mut app = Launch::with_session(args, play_session(args));
    let size = (args.w > 0 && args.h > 0).then_some((args.w as u32, args.h as u32));
    let cfg = WindowConfig {
        title: "K3C".to_string(),
        size,
        novsync: args.measure.no_vsync,
        ..WindowConfig::default()
    };
    play(&mut app, |a| run_window(a, cfg))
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

/// Gibt die Grafik-Ordner aller Level aus (`--assets`, je Zeile `gruppe/id` unter `public/grafik`), Go: `printAssets`.
fn print_assets() -> Result<(), String> {
    let parts = assemble(packages(&Libs::default(), None))?;
    for d in super::assets::asset_dirs(&parts.assets)? {
        println!("{d}");
    }
    Ok(())
}

/// Baut die Schleife aus Sitzung, Grafik und Schaltern; `libs` trägt die Grafik (`Libs::default()` ohne).
pub fn build_game(args: &Args, session: Session, libs: &Libs) -> Result<Game, String> {
    build_game_with(args, Box::new(session), libs)
}

/// Wie `build_game` mit einer beliebigen Simulation (Tests umhüllen die echte Sitzung).
pub fn build_game_with(args: &Args, sim: Box<dyn Sim>, libs: &Libs) -> Result<Game, String> {
    let mut parts = assemble(packages(libs, Some(Box::new(key_rows))))?;
    // Die Grafik der übrigen Module lädt die Schleife je Stufe (`LibLoader`, RU30.1, B-1109)
    parts.art = libs
        .shared
        .as_ref()
        .map(|l| Box::new(LibLoader::new(Rc::clone(l), libs.skip.clone())) as Box<dyn Loader>);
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
    let set = film_need().zip(libs.shared.as_ref());
    if set.is_some_and(|(n, l)| l.borrow().painted_level(&n.level).is_some()) {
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
    Session::open(SessionConfig {
        dir: args.saves.clone(),
        log: Some(Box::new(PlatformLog)),
        background: true,
        keep_pending: args.measure.seconds <= 0.0,
        ..SessionConfig::default()
    })
}

/// Das Programm als `App`: baut das Spiel beim ersten Bild, fängt Panics und zeigt Fehler als Meldung.
pub struct Launch {
    args: Args,
    session: Option<Session>,
    game: Option<Game>,
    /// Meldung im Fenster; gesetzt: die Schleife zeigt nur sie (`run` gibt sie am Ende zurück)
    fault: Option<Fault>,
    quit: bool,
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
        if self.args.measure.seconds > 0.0 {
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
        if let Some(f) = &self.fault {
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
                Ok(Ok(g)) => self.game = Some(g),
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

    fn fullscreen(&self) -> Option<bool> {
        self.game.as_ref().and_then(Game::fullscreen)
    }
}

/// Text eines Panics (`&str` oder `String`).
fn panic_text(p: &(dyn Any + Send)) -> String {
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

/// Die Assets der Welt in allen Biomen (eigene Bibliothek, `Rc<Library>`, liegt wegen des Nur-Lesens von `world`
/// gemeinsam im Speicher; die übrigen Module laden je Stufe, `LibLoader`).
fn world_assets() -> Result<Vec<String>, String> {
    let data = load_all(&Source::from_env()).map_err(|e| format!("Daten: {e}"))?;
    let world_src = world::new(None).asset_source.ok_or("world ohne Asset-Quelle")?;
    let mut out = BTreeSet::new();
    for b in &data.biomes {
        let w = World {
            biome: b.clone(),
            ..World::default()
        };
        out.extend(world_src.assets(&b.id, &w));
    }
    Ok(out.into_iter().collect())
}

fn levels(assets: Vec<String>) -> Levels {
    Levels::from([(LEVEL.to_string(), assets)])
}

/// Lädt die Grafik auf `c`: Welt-Bibliothek ohne Rigs, geteilte Bibliothek mit Rigs und den Illustrationen des Menüs
/// (fehlende Menü-Bilder lässt das Menü weg, `usable`).
pub(super) fn load_libs(args: &Args, c: &mut dyn Canvas) -> Result<Libs, String> {
    let cfg = art_config(args);
    let fail = |what: &str, e: &dyn std::fmt::Display| format!("{what}: {e}\n{HINT}");
    let for_world = world_assets()?;
    let skip: BTreeSet<String> = for_world.iter().cloned().collect();
    let mut wlib = Library::new(ArtConfig {
        rig_dir: std::path::PathBuf::new(),
        ..cfg.clone()
    })
    .map_err(|e| fail("Grafik", &e))?;
    wlib.set_levels(&levels(for_world), c).map_err(|e| fail("Grafik", &e))?;
    let mut slib = Library::new(cfg).map_err(|e| fail("Grafik", &e))?;
    slib.load_rigs(c).map_err(|e| fail("Rigs", &e))?;
    if let Some(p) = load_painted(&slib.config().grafik_dir, c) {
        (wlib.shelf, slib.painted) = (Some(p.shelf()), Some(p.art()));
        slib.packs = Some(p);
    }
    Ok(Libs {
        world: Some(Rc::new(wlib)),
        shared: Some(Rc::new(RefCell::new(slib))),
        skip,
    })
}

/// Lädt die gemalte Grafik, falls das Profil sie will und die Zeichenfläche sie kann: Gemeinsames und die Ebene von Film und
/// Kulisse, die übrigen später neben dem Spiel. Fehlt Gemeinsames, bleibt alles beim Papierschnitt; fehlt nur etwas einer
/// Ebene, bleibt es diese. Nie halb gemalt, nie ein Startfehler.
fn load_painted(grafik: &std::path::Path, c: &mut dyn Canvas) -> Option<Packs> {
    let first = film_need()?;
    if !c.can_paint() {
        return None;
    }
    let packs = Planner::open()
        .and_then(|book| Packs::open(grafik, Box::new(book), first, c))
        .and_then(|p| p.ok_or_else(|| "Ordner fehlt (`task gen:gemalt`)".to_string()));
    match packs {
        Ok(p) => {
            let art = p.art();
            log::info(
                "📂 Gemalte Grafik geladen",
                &[("bewegungen", &art.len()), ("mib", &(art.bytes() >> 20))],
            );
            Some(p)
        }
        Err(e) => {
            log::warn("🤒 Gemalte Grafik fehlt, Papierschnitt statt dessen", &[("err", &e)]);
            None
        }
    }
}

#[cfg(test)]
#[path = "launch_tests.rs"]
mod launch_tests;
