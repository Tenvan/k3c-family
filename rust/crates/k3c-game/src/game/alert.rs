//! Meldungsfenster bei einem Startfehler ohne Konsole (B-1445): Beim Doppelklick gibt es weder eine Konsole noch immer ein
//! Spielfenster, die Ursache stünde sonst nur in der Logdatei. Hier fallen Entscheidung und Text, das Fenster öffnet
//! `k3c-winconsole`.

use std::path::PathBuf;

use super::fault::split_err;

/// Ein Fehler des Spiels; `shown`: Das Spielfenster hat ihn schon gezeigt.
#[derive(Debug, PartialEq, Eq)]
pub struct Failure {
    pub msg: String,
    pub shown: bool,
}

impl From<String> for Failure {
    fn from(msg: String) -> Failure {
        Failure { msg, shown: false }
    }
}

/// Meldet, ob ein Startfehler ein eigenes Fenster bekommt: nur beim Spielen ohne jede Ausgabe (`has_output`: Konsole,
/// Datei oder Pipe). Läufe, Messung und Aufnahme warten sonst auf einen Klick, den niemand macht. `args` sind die
/// Argumente der EXE, auch ungültige.
pub fn by_window(args: &[String], has_output: bool) -> bool {
    let playing = args.first().is_none_or(|a| a == "play" || a.starts_with('-'));
    !has_output && playing && !args.iter().any(|a| unattended(a))
}

/// Schalter der Aufnahme und der Messung, in jeder Schreibweise (`-x`, `--x`, `--x=…`).
fn unattended(arg: &str) -> bool {
    let name = arg.trim_start_matches('-').split('=').next().unwrap_or_default();
    arg.starts_with('-') && (name == "shots" || name.starts_with("measure"))
}

/// Text des Fensters: Ursache und Ort der Logdatei, oder warum es keine gibt.
pub fn text(msg: &str, log: &Result<PathBuf, String>) -> String {
    let (first, more) = split_err(msg);
    let more = if more > 0 {
        format!("\n(und {more} weitere Zeilen)")
    } else {
        String::new()
    };
    let place = match log {
        Ok(path) => format!("Die Meldung steht auch in\n{}", path.display()),
        Err(e) => format!("Die Logdatei lässt sich nicht schreiben:\n{e}"),
    };
    format!("Das Spiel kann nicht laufen.\n\n{first}{more}\n\n{place}")
}

#[cfg(test)]
#[path = "alert_tests.rs"]
mod alert_tests;
