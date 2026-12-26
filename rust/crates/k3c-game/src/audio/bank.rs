//! Port von `native/k3c-game/audio/bank.go`: die Klang-Bank.
//!
//! Abweichungen von Go: Die Bank hält statt dekodierter PCM-Bytes je Slot ein `SoundId` aus `AudioOut::load`; das
//! Dekodieren macht die Plattform. Jeder Effekt ist eine Einzeldatei, einen Atlas gibt es nicht (B-1377).
//! Jede Warnung landet zusätzlich in `notes` (Tests prüfen „genau einmal im Log“ ohne Log-Umleitung).

use std::collections::BTreeMap;
use std::fmt::Display;
use std::path::Path;
use std::time::Instant;

use k3c_platform::log::{self, Level};
use k3c_platform::{AudioOut, SoundId};

use super::register::Register;

/// Pfade relativ zur Repo-Wurzel (Aufruf über `task native:game`, wie art.DefaultConfig).
pub const DEFAULT_PUBLIC_DIR: &str = "public";

/// bank hält die Effekte geladen (je Slot ein Klang der Plattform). Nach dem Laden nur gelesen.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Bank {
    /// Slot → geladene Einzeldatei
    pub singles: BTreeMap<String, SoundId>,
    /// Warnungen beim Laden (je fehlende oder kaputte Datei genau eine)
    pub notes: Vec<String>,
}

impl Bank {
    /// clip liefert den Ton eines Effekt-Slots: die Einzeldatei; `None` = stumm.
    pub fn clip(&self, slot: &str) -> Option<SoundId> {
        self.singles.get(slot).copied()
    }
}

/// clip einer vielleicht noch nicht geladenen Bank (Go: Methode auf `nil`): ohne Bank stumm.
pub fn clip(b: Option<&Bank>, slot: &str) -> Option<SoundId> {
    b.and_then(|b| b.clip(slot))
}

/// Schreibt eine Warnung ins Log und merkt sie in `notes`.
pub fn warn(notes: &mut Vec<String>, msg: &str, fields: &[(&str, &dyn Display)]) {
    log::warn(msg, fields);
    notes.push(log::line(Level::Warn, msg, fields));
}

/// Lange Klänge (Zauber, Fall des Bosses): zusammen kosten sie mehr als 100 ms, darum lädt sie der Vorrat (`store`) im
/// Hintergrund statt der Bank im Takt.
pub fn in_background(slot: &str) -> bool {
    slot.starts_with("sfx:skill:") || slot == "sfx:bossFallen"
}

/// load_bank lädt die Einzeldateien aus dir (public/) über `out`. Fehlt etwas, bleibt der Slot stumm; jede
/// fehlende oder kaputte Datei steht genau einmal im Log. Slots aus `in_background` lässt sie aus. Die Reihenfolge der Slots ist sortiert (gleiche Logs je Lauf).
/// Die Ladezeit steht im Log (`ms`, Vorentscheidung RU17.5: synchron, ein Thread erst über 100 ms).
pub fn load_bank(dir: &Path, reg: &Register, out: &mut dyn AudioOut) -> Bank {
    let t0 = Instant::now();
    let mut b = Bank::default();
    // BTreeMap: Schlüssel schon sortiert (Go: slices.Sort)
    let slots: Vec<&String> = reg.effects.keys().filter(|slot| !in_background(slot)).collect();
    for slot in slots {
        match load_file(&dir.join(&reg.effects[slot]), out) {
            Ok(id) => {
                b.singles.insert(slot.clone(), id);
            }
            Err(e) => warn(
                &mut b.notes,
                "❌ Ton-Datei nicht ladbar, Slot stumm",
                &[("slot", slot), ("err", &e)],
            ),
        }
    }
    let ms = t0.elapsed().as_millis();
    log::info("📂 Ton geladen", &[("einzeln", &b.singles.len()), ("ms", &ms)]);
    b
}

/// load_file liest eine ganze Datei (ogg, mp3, wav) und lädt sie über die Plattform.
pub fn load_file(path: &Path, out: &mut dyn AudioOut) -> Result<SoundId, String> {
    let raw = std::fs::read(path).map_err(|e| format!("{}: {e}", path.display()))?;
    out.load(&raw).map_err(|e| format!("{}: {e}", path.display()))
}
