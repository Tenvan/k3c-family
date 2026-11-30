use std::fs;
#[cfg(windows)]
use std::path::Path;
#[cfg(windows)]
use std::sync::atomic::{AtomicBool, Ordering};
#[cfg(windows)]
use std::time::{Duration, Instant};

#[cfg(windows)]
use super::run_stoppbar;
use super::{Kind, list, models_root, resolve, runtime, runtime_dir};

// B-1309/AC-01: `models/ordner.json` lenkt Liste und Laufzeit um; die Pfade bleiben logisch.
#[test]
fn gewaehlter_ordner_lenkt_liste_und_laufzeit_um() {
    let repo = tempfile::tempdir().unwrap();
    let other = tempfile::tempdir().unwrap();
    fs::create_dir_all(repo.path().join("models")).unwrap();
    fs::create_dir_all(other.path().join("vision/llama")).unwrap();
    fs::write(other.path().join("vision/a-Q4_0.gguf"), b"x").unwrap();
    fs::write(other.path().join("vision/llama/llama-completion.exe"), b"x").unwrap();
    assert!(list(repo.path()).is_empty());

    let pointer = serde_json::json!({ "dir": other.path() }).to_string();
    fs::write(repo.path().join("models/ordner.json"), pointer).unwrap();
    assert_eq!(models_root(repo.path()), other.path());
    let got = list(repo.path());
    assert_eq!(got[0].path, "models/vision/a-Q4_0.gguf");
    assert_eq!(got[0].file, other.path().join("vision").join("a-Q4_0.gguf"));
    assert!(runtime(repo.path(), "", "llama-completion.exe").is_some());
    assert_eq!(resolve(repo.path(), "models/text"), other.path().join("text"));
    assert_eq!(resolve(repo.path(), "models"), other.path());
    assert_eq!(resolve(repo.path(), "modelsx/a"), repo.path().join("modelsx").join("a"));

    assert_eq!(super::folder_problem(repo.path()), None);
    fs::write(repo.path().join("models/ordner.json"), "{kaputt").unwrap();
    assert!(super::folder_problem(repo.path()).is_some_and(|m| m.contains("unlesbar")));
    fs::write(repo.path().join("models/ordner.json"), r#"{"dir":"relativ/ordner"}"#).unwrap();
    assert!(super::folder_problem(repo.path()).is_some_and(|m| m.contains("absolut")));
    assert_eq!(
        models_root(repo.path()),
        repo.path().join("models"),
        "relativ zählt nicht"
    );
}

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
