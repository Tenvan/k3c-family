//! Port von `main` aus `native/k3c-game/main.go` (RU30.6): Schalter lesen, den Wegwerf-Ordner der Messung anlegen und
//! aufräumen, das Spiel laufen lassen und das Ende melden. `build`, das Fenster und das Fehlerfenster liegen in
//! `launch.rs` (`Launch` zeigt einen Fehler vor dem Spiel mit demselben `Fault` wie einen Fehler im Spiel, Go: `showFault`),
//! die Aufnahme in `shots_run.rs` (eigener Wegwerf-Ordner), `--assets` in `launch::run`.
//!
//! Ein Fehler endet mit `💥 <Meldung>` auf stderr und Exit-Code 1 (Go: `fatal`), das normale Ende meldet
//! `🛑 K3C natives Spiel beendet` auf stdout; `--assets` endet still (Go: `return` vor der Meldung).

use std::process::ExitCode;

use super::Args;
use super::launch::{self, Launch};
use super::shots_run::{remove_temp, shot_saves};
use crate::hud::rec;
use crate::playtest::flag::Options;
use crate::playtest::{self, Playtest};
use k3c_platform::{App, Canvas, Config as WindowConfig, InputState, run_window};
use std::path::PathBuf;
use std::time::{Instant, SystemTime, UNIX_EPOCH};

/// Meldung nach dem normalen Ende.
pub const END_MESSAGE: &str = "🛑 K3C natives Spiel beendet";

/// Läuft mit den gelesenen Schaltern bis zum Ende. Die Messung (`--measure`) arbeitet in einem Wegwerf-Ordner neben den
/// Spielständen (Autosave verändert `--saves` nicht), der danach verschwindet, auch bei einem Fehler (Go: `removeTemp`
/// vor `fatal`). Aufnahme (`--shots`) und `--assets` kommen ohne Umweg an `launch::run`.
pub fn run(args: &Args) -> Result<(), String> {
    in_scratch(args, launch::run)
}

/// Führt `f` aus, beim Messen mit einem Wegwerf-Ordner als `--saves`, der danach verschwindet.
fn in_scratch(args: &Args, f: impl FnOnce(&Args) -> Result<(), String>) -> Result<(), String> {
    if args.assets || args.measure.seconds <= 0.0 {
        return f(args);
    }
    let tmp = shot_saves(args)?;
    let mut a = args.clone();
    a.saves = tmp.display().to_string();
    let res = f(&a);
    remove_temp(&tmp);
    res
}

/// Der Spieltest läuft im Fenster, auch beim Messen (Vergleich mit und ohne, B-1221); `--assets` und `--shots` haben
/// kein Fenster, dort bleibt `--playtest` ohne Wirkung.
fn playtest_for(args: &Args, opts: Option<Options>) -> Option<Options> {
    opts.filter(|_| !args.assets && args.shots.is_empty())
}

/// Der Spieltest zu den Schaltern; beim Messen ohne Fragebogen, damit der Lauf endet.
fn playtest_of(args: &Args, o: &Options) -> Playtest {
    let pt = Playtest::open(&o.dir).configure(o.jank_ms, Some(PathBuf::from(&args.saves)));
    if args.measure.seconds > 0.0 {
        pt.without_survey()
    } else {
        pt
    }
}

/// Liest die Schalter und startet das Spiel; zweiter Wert: `--assets` (endet ohne `🛑`-Meldung).
///
/// `--playtest <ordner>` (WZ66, B-1220) wird vorab herausgelöst; im Fenster (auch mit `--measure`) startet es REC und
/// Marker, mit `--assets` und `--shots` bleibt es ohne Wirkung. Ohne den Schalter läuft alles wie bisher.
pub fn start(rest: &[String]) -> (Result<(), String>, bool) {
    let (opts, rest) = match playtest::flag::extract(rest) {
        Ok(v) => v,
        Err(e) => return (Err(e), false),
    };
    match launch::parse(&rest) {
        Ok(a) => {
            let res = match playtest_for(&a, opts) {
                Some(o) => in_scratch(&a, |a| run_playtest(a, &o)),
                None => run(&a),
            };
            (res, a.assets)
        }
        Err(e) => (Err(e), false),
    }
}

/// Meldet das Ergebnis wie Go (`fatal` bzw. `🛑`-Zeile) und liefert den Exit-Code.
pub fn finish(res: Result<(), String>, quiet: bool) -> u8 {
    match res {
        Ok(()) => {
            if !quiet {
                println!("{END_MESSAGE}");
            }
            0
        }
        Err(e) => {
            eprintln!("💥 {e}");
            1
        }
    }
}

/// Der Aufruf `k3c-game [play] [Schalter]`: Exit-Code 0 oder 1.
pub fn play(rest: &[String]) -> ExitCode {
    let (res, quiet) = start(rest);
    ExitCode::from(finish(res, quiet))
}

/// Das Spiel samt Spieltest (umhüllt `Launch` mit REC und Markern; ohne `--playtest` wird es nie gebaut).
pub struct PlaytestApp {
    inner: Launch,
    pt: Playtest,
    last_draw: Option<Instant>,
    ready: bool,
    measuring: bool,
}

impl PlaytestApp {
    pub fn new(inner: Launch, pt: Playtest) -> PlaytestApp {
        PlaytestApp {
            inner,
            pt,
            last_draw: None,
            ready: false,
            measuring: false,
        }
    }
}

/// Fenster des Spieltests: Vollbild von Anfang an (die Aufnahme zeigt den Monitor, kein Fenster-Blitzer), beim Messen
/// dagegen wie ohne Spieltest (`launch::run`), damit beide Läufe vergleichbar sind (B-1221).
fn playtest_window(args: &Args) -> WindowConfig {
    let size = (args.w > 0 && args.h > 0).then_some((args.w as u32, args.h as u32));
    WindowConfig {
        title: "K3C".to_string(),
        size,
        novsync: args.measure.no_vsync,
        fullscreen: args.measure.seconds <= 0.0,
        ..WindowConfig::default()
    }
}

/// Vollbild-Wunsch im Lauf: sobald das Spiel einen hat (`inner`), im Spieltest Vollbild, beim Messen der des Spiels.
fn playtest_fullscreen(measuring: bool, inner: Option<bool>) -> Option<bool> {
    if measuring { inner } else { inner.map(|_| true) }
}

/// Unix-ms der Systemuhr.
fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| u64::try_from(d.as_millis()).unwrap_or(u64::MAX))
}

impl App for PlaytestApp {
    fn step(&mut self, input: &InputState, dt: f64) {
        if self.inner.done() {
            self.pt.survey_step(input); // Fragebogen nach dem Beenden (WZ66.3); das Spiel steht
            return;
        }
        let game = self.inner.game();
        self.pt.set_menu(game.and_then(|g| g.menu_place()));
        self.pt.step(input, game.map(|g| g.frame()), now_ms());
        let gi = self.pt.game_input(input);
        self.inner.step(&gi, dt);
        if self.inner.done() {
            self.pt.survey_begin(now_ms());
        }
    }

    fn draw(&mut self, c: &mut dyn Canvas, alpha: f64) {
        self.inner.draw(c, alpha);
        // Erstes echtes Bild (Einstellungen geladen, Menü steht): ab jetzt darf die Aufnahme beginnen.
        if !self.ready && self.inner.fullscreen().is_some() {
            self.ready = true;
            self.pt.announce_ready(now_ms());
        }
        let now = Instant::now();
        if let Some(t) = self.last_draw.replace(now) {
            self.pt
                .frame_done(now_ms(), now.duration_since(t).as_secs_f64() * 1000.0);
        }
        c.layer(31);
        c.clip(None);
        rec::draw_rec(c, self.pt.failed());
        if let Some(sv) = self.pt.survey() {
            playtest::survey_draw::draw(c, sv);
        }
        let cells = self.inner.game().map_or(&[][..], |g| &g.frame().cells);
        rec::draw_flashes(c, cells, |p| self.pt.marked(p), self.pt.marked_window());
    }

    fn done(&self) -> bool {
        self.inner.done() && self.pt.survey().is_none()
    }

    /// Der Spieltest läuft im Vollbild, außer beim Messen (`playtest_fullscreen`).
    fn fullscreen(&self) -> Option<bool> {
        playtest_fullscreen(self.measuring, self.inner.fullscreen())
    }
}

/// Startet das Spiel im Fenster mit Spieltest (Ordner und Schwelle in `o`); Fehler wie `game::launch::run`.
pub fn run_playtest(args: &Args, o: &Options) -> Result<(), String> {
    let mut app = PlaytestApp::new(Launch::new(args), playtest_of(args, o));
    app.measuring = args.measure.seconds > 0.0;
    run_window(&mut app, playtest_window(args))?;
    app.inner.fault().map(str::to_string).map_or(Ok(()), Err)
}

#[cfg(test)]
#[path = "run_tests.rs"]
mod run_tests;
