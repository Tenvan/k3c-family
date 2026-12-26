//! Tests von `run.rs` (RU30.6): Exit-Code und Meldungen wie `fatal` in `main.go`, ungültige Schalter vor jedem Fenster.

use super::*;
use std::path::PathBuf;

fn strs(v: &[&str]) -> Vec<String> {
    v.iter().map(|s| (*s).to_string()).collect()
}

#[test]
fn fehler_ist_exit_1_ende_ist_exit_0() {
    assert_eq!(finish(Ok(())), 0);
    assert_eq!(finish(Err("kaputt".to_string())), 1);
}

#[test]
fn ungueltige_schalter_enden_vor_dem_fenster() {
    let msg = launch::parse(&strs(&["--gibt-es-nicht"])).err().unwrap_or_default();
    assert!(msg.starts_with("🚫 ungültige Schalter"), "Meldung: {msg}");
}

/// Eigener Ordner unter `.work/` im Repo (kein Temp).
fn work(name: &str) -> String {
    format!(
        "{}/../../../.work/{name}-{}",
        env!("CARGO_MANIFEST_DIR"),
        std::process::id()
    )
}

#[test]
fn messung_arbeitet_im_wegwerf_ordner() {
    let saves = work("run-scratch");
    let args = launch::parse(&strs(&["--saves", &saves, "--measure", "1"])).unwrap();
    let mut seen = String::new();
    let res = in_scratch(&args, |a| {
        seen.clone_from(&a.saves);
        Err("kaputt".to_string())
    });
    assert_eq!(res, Err("kaputt".to_string()));
    assert!(seen != saves && seen.starts_with(&saves), "{seen}");
    assert!(!PathBuf::from(&seen).exists(), "auch nach einem Fehler entfernt");
    let args = launch::parse(&strs(&["--saves", &saves])).unwrap();
    in_scratch(&args, |a| {
        assert_eq!(a.saves, saves, "ohne Messung die echten Spielstände");
        Ok::<(), String>(())
    })
    .unwrap();
    let _ = std::fs::remove_dir_all(&saves);
}

#[test]
fn wegwerf_ordner_der_messung_liegt_neben_den_spielstaenden() {
    let saves = format!(
        "{}/../../../.work/run-measure-{}",
        env!("CARGO_MANIFEST_DIR"),
        std::process::id()
    );
    let args = launch::parse(&strs(&[
        "--saves",
        &saves,
        "--measure",
        "1",
        "--grafik",
        "gibt-es-nicht",
    ]))
    .unwrap();
    // Die Grafik fehlt: das Fenster würde die Meldung zeigen, `launch::run` öffnet es hier nicht, darum prüft der Test
    // nur die Ordner-Logik von `shot_saves` und `remove_temp`.
    let tmp = shot_saves(&args).unwrap();
    assert!(tmp.starts_with(&saves) && tmp.is_dir(), "{tmp:?}");
    remove_temp(&tmp);
    assert!(!tmp.exists(), "Wegwerf-Ordner entfernt");
    let _ = std::fs::remove_dir_all(&saves);
}

#[test]
fn logdatei_nur_beim_spielen() {
    let path = |v: &[&str]| log_path(&launch::parse(&strs(v)).unwrap());
    assert_eq!(
        path(&["--saves", "ort"]),
        Some(PathBuf::from("ort").join("k3c-game.log"))
    );
    assert_eq!(path(&["--saves", "ort", "--measure", "1"]), None);
    assert_eq!(path(&["--saves", "ort", "--shots", "bilder"]), None);
}

/// Start, Ende mit Fehler und ein Panic stehen in der Logdatei (NW5.7). Datei und Panic-Hook gelten für den ganzen
/// Prozess, darum startet der Test sich selbst noch einmal.
#[test]
fn logdatei_haelt_start_panic_und_ende_fest() {
    const CHILD: &str = "K3C_TEST_LOGDATEI";
    if let Some(saves) = std::env::var_os(CHILD) {
        open_log(&PathBuf::from(saves).join(LOG_FILE)).unwrap();
        let _ = std::panic::catch_unwind(|| panic!("Probe"));
        finish(Err("kaputt".to_string()));
        finish(Ok(()));
        return;
    }
    let saves = work("run-log");
    let out = std::process::Command::new(std::env::current_exe().unwrap())
        .args(["--exact", "--nocapture"])
        .arg(std::thread::current().name().unwrap())
        .env(CHILD, &saves)
        .output()
        .unwrap();
    let console = String::from_utf8_lossy(&out.stderr);
    assert!(out.status.success(), "{console}");
    let text = std::fs::read_to_string(PathBuf::from(&saves).join(LOG_FILE)).unwrap();
    let lines: Vec<&str> = text.lines().collect();
    assert_eq!(lines.len(), 4, "{text}");
    assert!(
        lines[0].starts_with("INFO 📄 Meldungen stehen auch in der Logdatei"),
        "{text}"
    );
    assert!(
        lines[1].starts_with("ERROR 💥 ") && lines[1].contains("Probe"),
        "{text}"
    );
    assert_eq!(lines[2..], ["💥 kaputt", END_MESSAGE]);
    assert!(console.contains("Probe"), "der bisherige Hook läuft weiter: {console}");
    let _ = std::fs::remove_dir_all(&saves);
}

#[test]
fn panic_ausserhalb_der_schleife_ist_ein_ungezeigter_fehler() {
    let err = guarded(|| panic!("Ordner weg")).unwrap_err();
    assert_eq!(err, Failure::from("Panic beim Start: Ordner weg".to_string()));
    assert_eq!(guarded(|| Ok(())), Ok(()));
}
