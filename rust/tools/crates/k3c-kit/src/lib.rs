//! Gemeinsamer Code der Rust-Werkzeuge (Entscheidung 014, Leitfaden `docs/standards/rust-werkzeuge.md`): Port von
//! `tools/workkit` und `engine/conlog`. Die Go-Fassung ist das Orakel; Verhalten, Dateiformate und Ausgaben bleiben gleich.
//!
//! - [`logger`]: Gegenstück zu Go `log/slog` (Level, Senken, Attribute).
//! - [`conlog`]: lesbare, farbige Konsolenzeile je Eintrag (`engine/conlog`).
//! - [`console`]: Konsolenpuffer je Quelle und Zeilen-Writer (`workkit/console`).
//! - [`applog`]: eigenes Log eines Werkzeugs als JSON-Datei plus Spiegel in den Konsolenpuffer (`workkit/applog`).
//! - [`proc`]: Kindprozesse, die sich samt Enkeln beenden lassen (`workkit/proc`).
//! - [`usage`]: Nutzungsstatistik der MCP-Aufrufe samt Datei (`workkit/usage`).
//! - [`mcp`]: MCP-Server samt Zählern, Checkout-Zuordnung und Schreibschutz (`workkit/mcpkit`).
//! - [`uikit`]: HTTP-API der Oberfläche im Browser-Dev-Betrieb (`workkit/uikit`).
//! - [`claude`]: Deep Link „In Claude öffnen“ (`workkit/claude`).
//! - [`winicon`]: Fenster-Icon zur Laufzeit unter Windows (`workkit/winicon`).

pub mod applog;
pub mod claude;
pub mod conlog;
pub mod console;
pub mod fslock;
pub mod llm;
pub mod logger;
pub mod mcp;
pub mod proc;
pub mod uikit;
pub mod usage;
pub mod winicon;

#[cfg(test)]
pub(crate) mod testutil;
