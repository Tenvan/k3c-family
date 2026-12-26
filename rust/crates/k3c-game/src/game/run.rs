//! Port von `main` aus `native/k3c-game/main.go` (RU30.6): Schalter lesen, den Wegwerf-Ordner der Messung anlegen und
//! aufräumen, das Spiel laufen lassen und das Ende melden. `build`, das Fenster und das Fehlerfenster liegen in
//! `launch.rs` (`Launch` zeigt einen Fehler vor dem Spiel mit demselben `Fault` wie einen Fehler im Spiel, Go: `showFault`),
//! die Aufnahme in `shots_run.rs` (eigener Wegwerf-Ordner).
//!
//! Ein Fehler endet mit `💥 <Meldung>` auf stderr und Exit-Code 1 (Go: `fatal`), das normale Ende meldet
//! `🛑 K3C natives Spiel beendet` auf stdout. Beim Spielen stehen beide und jeder Panic auch in `saves/k3c-game.log`
//! (NW5.7): Beim Doppelklick gibt es keine Konsole.

use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use k3c_platform::log;

use super::Args;
use super::alert::{self, Failure};
use super::launch;
use super::shots_run::{remove_temp, shot_saves};
use crate::local::config::default_saves_dir;
use crate::menu::version::version;

/// Meldung nach dem normalen Ende.
pub const END_MESSAGE: &str = "🛑 K3C natives Spiel beendet";

/// Name der Logdatei im Ordner der Spielstände.
const LOG_FILE: &str = "k3c-game.log";

/// Läuft mit den gelesenen Schaltern bis zum Ende. Die Messung (`--measure`) arbeitet in einem Wegwerf-Ordner neben den
/// Spielständen (Autosave verändert `--saves` nicht), der danach verschwindet, auch bei einem Fehler (Go: `removeTemp`
/// vor `fatal`). Die Aufnahme (`--shots`) kommt ohne Umweg an `launch::run`.
/// `by_window`: Einen Startfehler zeigt `play` danach in einem Meldungsfenster, nicht das Spielfenster.
fn run(args: &Args, by_window: bool) -> Result<(), Failure> {
    in_scratch(args, |a| launch::run(a, by_window))
}

/// Führt `f` aus, beim Messen mit einem Wegwerf-Ordner als `--saves`, der danach verschwindet.
fn in_scratch<E: From<String>>(args: &Args, f: impl FnOnce(&Args) -> Result<(), E>) -> Result<(), E> {
    if args.measure.seconds <= 0.0 {
        return f(args);
    }
    let tmp = shot_saves(args)?;
    let mut a = args.clone();
    a.saves = tmp.display().to_string();
    let res = f(&a);
    remove_temp(&tmp);
    res
}

/// Die Logdatei neben den Spielständen; Messung und Aufnahme melden sich nur auf der Konsole.
fn log_path(args: &Args) -> Option<PathBuf> {
    let playing = args.measure.seconds <= 0.0 && args.shots.is_empty();
    playing.then(|| Path::new(&args.saves).join(LOG_FILE))
}

/// Schaltet die Logdatei und die Meldung von Panics dorthin ein. Lässt sie sich nicht öffnen, läuft das Spiel ohne.
fn open_log(path: &Path) -> Result<(), String> {
    if let Err(e) = log::to_file(path) {
        log::warn("💥 Keine Logdatei, Meldungen nur auf der Konsole", &[("err", &e)]);
        return Err(e);
    }
    let previous = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        log::record(&format!("ERROR 💥 {}", info.to_string().replace('\n', " ")));
        previous(info);
    }));
    log::info(
        "📄 Meldungen stehen auch in der Logdatei",
        &[("datei", &path.display()), ("version", &version())],
    );
    Ok(())
}

/// Meldet das Ergebnis wie Go (`fatal` bzw. `🛑`-Zeile) und liefert den Exit-Code.
pub fn finish(res: Result<(), String>) -> u8 {
    match res {
        Ok(()) => {
            println!("{END_MESSAGE}");
            log::record(END_MESSAGE);
            0
        }
        Err(e) => {
            eprintln!("💥 {e}");
            log::record(&format!("💥 {e}"));
            1
        }
    }
}

/// Der Aufruf `k3c-game [play] [Schalter]`: Exit-Code 0 oder 1. `by_window` (`alert::by_window`): Ein Fehler, den das
/// Spielfenster nicht gezeigt hat, steht danach in einem Meldungsfenster.
pub fn play(rest: &[String], by_window: bool) -> ExitCode {
    let parsed = launch::parse(rest);
    let path = match &parsed {
        Ok(args) => log_path(args),
        // Etwa eine Verknüpfung mit falschem Schalter: Ohne Konsole stünde der Fehler sonst nirgends.
        Err(_) => Some(Path::new(&default_saves_dir()).join(LOG_FILE)),
    };
    let log = path.map(|p| open_log(&p).map(|()| p));
    let res = parsed
        .map_err(Failure::from)
        .and_then(|args| guarded(|| run(&args, by_window)));
    let alert = match (&res, &log) {
        (Err(f), Some(log)) if by_window && !f.shown => Some(alert::text(&f.msg, log)),
        _ => None,
    };
    let code = finish(res.map_err(|f| f.msg));
    if let Some(text) = alert {
        show(&text);
    }
    ExitCode::from(code)
}

/// Macht aus einem Panic außerhalb der Schleife (etwa beim Öffnen der Spielstände) einen Fehler.
fn guarded(f: impl FnOnce() -> Result<(), Failure>) -> Result<(), Failure> {
    catch_unwind(AssertUnwindSafe(f))
        .unwrap_or_else(|p| Err(format!("Panic beim Start: {}", launch::panic_text(p.as_ref())).into()))
}

#[cfg(windows)]
fn show(text: &str) {
    k3c_winconsole::show_error("K3C", text);
}

/// Nur Windows baut ohne Konsole.
#[cfg(not(windows))]
fn show(_text: &str) {}

#[cfg(test)]
#[path = "run_tests.rs"]
mod run_tests;
