//! Tests der Logdatei (NW5.7, B-1141): Ordner anlegen, alten Lauf aufheben, gesperrte Datei, Zeile in der Datei.

use super::*;
use std::fs;
use std::path::PathBuf;

/// Eigener Ordner unter `.work/` im Repo (kein Temp).
fn work(name: &str) -> PathBuf {
    let dir = PathBuf::from(format!(
        "{}/../../../.work/{name}-{}",
        env!("CARGO_MANIFEST_DIR"),
        std::process::id()
    ));
    let _ = fs::remove_dir_all(&dir);
    dir
}

#[test]
fn zweiter_start_hebt_den_alten_lauf_auf() {
    let dir = work("log-alt");
    let path = dir.join("saves/k3c-game.log"); // der Ordner fehlt noch
    for text in ["eins", "zwei", "drei"] {
        open(&path).unwrap().write_all(text.as_bytes()).unwrap();
    }
    assert_eq!(fs::read_to_string(&path).unwrap(), "drei");
    assert_eq!(fs::read_to_string(dir.join("saves/k3c-game.alt.log")).unwrap(), "zwei");
    fs::remove_dir_all(&dir).unwrap();
}

#[cfg(windows)]
#[test]
fn gesperrte_datei_ist_ein_fehler_ohne_abbruch() {
    use std::os::windows::fs::OpenOptionsExt;
    let dir = work("log-gesperrt");
    fs::create_dir_all(&dir).unwrap();
    let path = dir.join("k3c-game.log");
    let lock = OpenOptions::new()
        .create(true)
        .append(true)
        .share_mode(0)
        .open(&path)
        .unwrap();
    let err = to_file(&path).unwrap_err();
    assert!(err.contains("k3c-game.log"), "{err}");
    warn("🤒 läuft ohne Datei weiter", &[]);
    drop(lock);
    fs::remove_dir_all(&dir).unwrap();
}
