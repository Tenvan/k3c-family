//! Kurz gesperrte Dateien (Windows: Virenscanner und Indexer halten frische Dateien offen, B-1324): Fehlererkennung
//! und eine begrenzte Wiederholung. Nur erwartbare Sperren werden wiederholt, jeder andere Fehler meldet sofort.

use std::io;
use std::process::{Command, Output};
use std::time::Duration;

use serde_json::json;

use crate::logger::Logger;

/// Windows: `ERROR_ACCESS_DENIED` und `ERROR_SHARING_VIOLATION`.
const ERROR_ACCESS_DENIED: i32 = 5;
const ERROR_SHARING_VIOLATION: i32 = 32;

/// Versuche je Vorgang und Pause vor dem n-ten Wiederholen (n mal `PAUSE`).
pub const TRIES: u32 = 6;
const PAUSE: Duration = Duration::from_millis(40);

/// Ob `error` unter Windows eine kurz gehaltene Datei meldet (Zugriff verweigert, Freigabeverletzung).
#[must_use]
pub fn is_locked(error: &io::Error) -> bool {
    cfg!(windows)
        && matches!(
            error.raw_os_error(),
            Some(ERROR_ACCESS_DENIED | ERROR_SHARING_VIOLATION)
        )
}

/// Ob die Fehlerausgabe eines Programms (z. B. git) eine kurz gehaltene Datei meldet.
#[must_use]
pub fn is_locked_text(stderr: &str) -> bool {
    let text = stderr.to_lowercase();
    [
        "permission denied",
        "zugriff verweigert",
        "access is denied",
        "used by another process",
    ]
    .iter()
    .any(|m| text.contains(m))
}

/// Pause vor dem Versuch `tries + 1` (wächst mit jedem Versuch).
#[must_use]
pub fn pause(tries: u32) -> Duration {
    PAUSE * tries
}

/// Führt `op` aus und wiederholt es höchstens [`TRIES`] mal, solange es an einer kurz gehaltenen Datei scheitert
/// (⏳ im Log, nach dem letzten Versuch ❌). `what` nennt die Datei oder den Vorgang für das Log.
///
/// # Errors
/// Der letzte Fehler von `op`.
pub fn retry<T>(what: &str, log: &Logger, mut op: impl FnMut() -> io::Result<T>) -> io::Result<T> {
    let mut result = op();
    let mut tries = 1;
    while tries < TRIES {
        let Some(e) = result.as_ref().err().filter(|e| is_locked(e)) else {
            break;
        };
        log.warn(
            "⏳ Datei gesperrt, neuer Versuch",
            &[
                ("datei", json!(what)),
                ("versuch", json!(tries + 1)),
                ("err", json!(e.to_string())),
            ],
        );
        std::thread::sleep(pause(tries));
        result = op();
        tries += 1;
    }
    if let Err(e) = &result
        && tries > 1
    {
        log.error(
            "❌ Datei bleibt gesperrt",
            &[
                ("datei", json!(what)),
                ("versuche", json!(tries)),
                ("err", json!(e.to_string())),
            ],
        );
    }
    result
}

/// Führt `cmd` aus; scheitert es mit der Fehlerausgabe einer kurz gehaltenen Datei (z. B. git: „Permission denied“),
/// wird es bis [`TRIES`] mal wiederholt (⏳ auf stderr). Jeder andere Ausgang kommt sofort zurück.
///
/// # Errors
/// Das Programm lässt sich nicht starten.
pub fn run(cmd: &mut Command) -> io::Result<Output> {
    let mut tries = 1;
    loop {
        let out = cmd.output()?;
        let locked = !out.status.success() && is_locked_text(&String::from_utf8_lossy(&out.stderr));
        if !locked || tries >= TRIES {
            return Ok(out);
        }
        eprintln!(
            "⏳ Datei gesperrt, neuer Versuch {} für {:?}",
            tries + 1,
            cmd.get_program()
        );
        std::thread::sleep(pause(tries));
        tries += 1;
    }
}

#[cfg(test)]
#[path = "fslock_tests.rs"]
mod tests;
