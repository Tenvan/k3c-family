//! Log nach stderr mit Emoji-Regel (`CLAUDE.md` › Logging): Jede Meldung beginnt mit einem Emoji aus [`EMOJIS`].
//! Nach [`to_file`] steht jede Zeile auch in der Logdatei: Das Spiel hat beim Doppelklick keine Konsole (NW5.7).
//! Format wie `slog`-Text: Stufe, Meldung, dann `schlüssel=wert` je Feld.

use std::fmt::Display;
use std::fs::{File, OpenOptions};
use std::io::Write;
use std::path::Path;
use std::sync::{Mutex, OnceLock, PoisonError};

/// Die Logdatei des Prozesses, sobald [`to_file`] sie geöffnet hat.
static FILE: OnceLock<Mutex<File>> = OnceLock::new();

/// Erlaubte Emojis am Anfang einer Meldung (je ein Codepunkt, kein U+FE0F), Reihenfolge wie in `CLAUDE.md`.
pub const EMOJIS: [char; 30] = [
    '🚀', '🛑', '🔁', '✅', '❌', '💥', '🚫', '⏳', '🐢', '🔌', '👑', '👋', '💾', '📂', '🩹', '🧹', '📨', '📄', '🔒',
    '🚦', '🤒', '💓', '🏰', '🪜', '⏩', '🌙', '🏹', '🪙', '🔨', '🐛',
];

/// Stufe einer Meldung.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum Level {
    Debug,
    Info,
    Warn,
    Error,
}

impl Level {
    fn name(self) -> &'static str {
        match self {
            Level::Debug => "DEBUG",
            Level::Info => "INFO",
            Level::Warn => "WARN",
            Level::Error => "ERROR",
        }
    }
}

/// Wahr, wenn `msg` mit einem erlaubten Emoji beginnt.
pub fn starts_with_emoji(msg: &str) -> bool {
    msg.chars().next().is_some_and(|c| EMOJIS.contains(&c)) && !msg.contains('\u{FE0F}')
}

/// Formatiert eine Zeile: `WARN 🤒 Meldung grund=…`.
pub fn line(level: Level, msg: &str, fields: &[(&str, &dyn Display)]) -> String {
    let mut s = format!("{} {msg}", level.name());
    for (k, v) in fields {
        s.push_str(&format!(" {k}={v}"));
    }
    s
}

/// Schreibt ab jetzt jede Meldung auch nach `path`. Fehlt der Ordner, entsteht er; die Datei des letzten Starts bleibt als
/// `….alt.log` daneben liegen. Einmal je Prozess.
pub fn to_file(path: &Path) -> Result<(), String> {
    let file = open(path).map_err(|e| format!("{}: {e}", path.display()))?;
    FILE.set(Mutex::new(file))
        .map_err(|_| "Logdatei ist schon offen".to_string())
}

fn open(path: &Path) -> std::io::Result<File> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    // Scheitert das Umbenennen (kein alter Lauf, Datei gesperrt), hängt der neue Lauf an.
    let _ = std::fs::rename(path, path.with_extension("alt.log"));
    OpenOptions::new().create(true).append(true).open(path)
}

/// Schreibt `text` als Zeile nur in die Logdatei, für Meldungen, die ihren Text auf der Konsole selbst setzen.
pub fn record(text: &str) {
    if let Some(file) = FILE.get() {
        let _ = file
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .write_all(format!("{text}\n").as_bytes());
    }
}

/// Schreibt eine Meldung nach stderr und in die Logdatei; im Debug-Build prüft es die Emoji-Regel.
pub fn log(level: Level, msg: &str, fields: &[(&str, &dyn Display)]) {
    debug_assert!(starts_with_emoji(msg), "Log-Meldung ohne Emoji aus der Liste: {msg}");
    let text = line(level, msg, fields);
    let _ = writeln!(std::io::stderr(), "{text}");
    record(&text);
}

pub fn debug(msg: &str, fields: &[(&str, &dyn Display)]) {
    log(Level::Debug, msg, fields);
}

pub fn info(msg: &str, fields: &[(&str, &dyn Display)]) {
    log(Level::Info, msg, fields);
}

pub fn warn(msg: &str, fields: &[(&str, &dyn Display)]) {
    log(Level::Warn, msg, fields);
}

pub fn error(msg: &str, fields: &[(&str, &dyn Display)]) {
    log(Level::Error, msg, fields);
}

#[cfg(test)]
#[path = "log_tests.rs"]
mod log_tests;
