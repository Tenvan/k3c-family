//! Screenshot der Entwickler-Taste F12 (B-888, B-1345): das nächste Bild des Fensters als PNG nach `reports/` (Arbeitsordner),
//! Name nach Datum und Uhrzeit. Die Plattform kopiert dafür die fertige Fensterfläche; das Bild hat ihre Größe und Farben. Ein
//! Fehler steht im Log, das Spiel läuft weiter.

use std::path::{Path, PathBuf};

use k3c_platform::{Canvas, log};

use super::Game;
use crate::art::pngio::{Image, write_png};
use crate::devtools::report::Zeit;

impl Game {
    /// Wünscht das Bild, das gerade entsteht, wenn F12 es verlangt hat, und schreibt ein fertiges nach `dir`.
    pub(super) fn dev_shot(&mut self, c: &mut dyn Canvas, dir: &Path) {
        if let Some(s) = c.take_shot() {
            let img = Image {
                width: s.width,
                height: s.height,
                pix: s.rgba,
            };
            match save_shot(dir, &Zeit::now(), &img) {
                Ok(path) => log::info("📄 Screenshot geschrieben", &[("datei", &path.display())]),
                Err(e) => log::warn("💥 Screenshot nicht geschrieben", &[("err", &e)]),
            }
        }
        if std::mem::take(&mut self.shot_next) && !c.want_shot() {
            log::warn(
                "🚫 Screenshot (F12): Die Fensterfläche lässt sich hier nicht lesen",
                &[],
            );
        }
    }
}

/// Schreibt `img` als `shot-<Datum>-<Zeit>.png` in `dir` (legt `dir` an) und liefert den Pfad.
pub fn save_shot(dir: &Path, now: &Zeit, img: &Image) -> Result<PathBuf, String> {
    std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    let name = format!(
        "shot-{:04}{:02}{:02}-{:02}{:02}{:02}.{:03}.png",
        now.year,
        now.month,
        now.day,
        now.hour,
        now.minute,
        now.second,
        now.nanos / 1_000_000
    );
    let path = dir.join(name);
    write_png(&path, img)?;
    Ok(path)
}

#[cfg(test)]
#[path = "devshot_tests.rs"]
mod devshot_tests;
