//! Die Logdatei des Prozesses (NW5.7): eigenes Testprogramm, weil sie je Prozess nur einmal aufgeht.
#![allow(clippy::unwrap_used)] // Testcode

use k3c_platform::log;
use std::fs;
use std::path::PathBuf;

#[test]
fn zeilen_stehen_in_der_datei() {
    let dir = PathBuf::from(format!(
        "{}/../../../.work/log-datei-{}",
        env!("CARGO_MANIFEST_DIR"),
        std::process::id()
    ));
    let path = dir.join("saves/k3c-game.log");
    log::info("🚀 vor der Datei", &[]);
    log::to_file(&path).unwrap();
    log::warn("🤒 Meldung", &[("grund", &"x")]);
    log::record("🛑 Ende");
    assert_eq!(fs::read_to_string(&path).unwrap(), "WARN 🤒 Meldung grund=x\n🛑 Ende\n");
    assert!(log::to_file(&path).is_err(), "nur einmal je Prozess");
    let _ = fs::remove_dir_all(&dir);
}
