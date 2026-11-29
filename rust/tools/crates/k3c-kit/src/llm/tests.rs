use std::fs;
#[cfg(windows)]
use std::path::Path;
#[cfg(windows)]
use std::sync::atomic::{AtomicBool, Ordering};
#[cfg(windows)]
use std::time::{Duration, Instant};

#[cfg(windows)]
use super::run_stoppbar;
use super::{Kind, list, runtime, runtime_dir};

#[test]
fn list_nennt_zweck_und_projektor() {
    let dir = tempfile::tempdir().unwrap();
    let models = dir.path().join("models");
    fs::create_dir_all(models.join("vision")).unwrap();
    fs::create_dir_all(models.join("text")).unwrap();
    for file in [
        "vision/Qwen-4B-Q4_K_M.gguf",
        "vision/mmproj-Qwen-4B-Q8_0.gguf",
        "text/small-Q4_0.gguf",
        "ggml-large.bin",
        "other.bin",
    ] {
        fs::write(models.join(file), b"abc").unwrap();
    }
    let got = list(dir.path());
    let short: Vec<(&str, Kind)> = got.iter().map(|m| (m.path.as_str(), m.kind)).collect();
    assert_eq!(
        short,
        [
            ("models/vision/Qwen-4B-Q4_K_M.gguf", Kind::Vision),
            ("models/text/small-Q4_0.gguf", Kind::Text),
            ("models/ggml-large.bin", Kind::Speech),
        ]
    );
    assert!(got[0].mmproj.as_ref().is_some_and(|p| p.is_file()));
}

#[test]
fn laufzeit_aus_umgebung_oder_models() {
    let dir = tempfile::tempdir().unwrap();
    assert!(runtime_dir(dir.path(), "").ends_with("models/vision/llama"));
    assert_eq!(runtime(dir.path(), "", "llama-completion.exe"), None);
    fs::write(dir.path().join("llama-completion.exe"), b"x").unwrap();
    let env = dir.path().to_string_lossy();
    assert!(runtime(dir.path(), &env, "llama-completion.exe").is_some());
}

/// Ein echter Kindprozess, der nach rund zwei Sekunden `marke` schreibt, sofern er dann noch lebt.
#[cfg(windows)]
fn spaeter(marke: &Path, timeout: Duration, stop: &AtomicBool) -> Result<String, String> {
    let befehl = format!("ping -n 3 127.0.0.1 >nul & echo x>{}", marke.display());
    run_stoppbar(Path::new("cmd.exe"), &["/c".to_string(), befehl], timeout, stop)
}

#[cfg(windows)]
#[test]
fn abbruch_und_frist_beenden_den_prozess() {
    let dir = tempfile::tempdir().unwrap();
    let [durch, abgebrochen, frist] = ["durch", "abbruch", "frist"].map(|n| dir.path().join(n));
    let nie = AtomicBool::new(false);
    spaeter(&durch, Duration::from_secs(30), &nie).unwrap();
    assert!(durch.is_file(), "Gegenprobe: ohne Abbruch entsteht die Datei");

    let stop = AtomicBool::new(false);
    let start = Instant::now();
    let fehler = std::thread::scope(|s| {
        s.spawn(|| {
            std::thread::sleep(Duration::from_millis(300));
            stop.store(true, Ordering::Relaxed);
        });
        spaeter(&abgebrochen, Duration::from_secs(30), &stop).unwrap_err()
    });
    assert_eq!(fehler, "abgebrochen");
    assert!(start.elapsed() < Duration::from_millis(1500));
    let fehler = spaeter(&frist, Duration::from_millis(300), &nie).unwrap_err();
    assert!(fehler.starts_with("keine Antwort"), "{fehler}");

    std::thread::sleep(Duration::from_secs(3));
    assert!(!abgebrochen.exists() && !frist.exists());
}
