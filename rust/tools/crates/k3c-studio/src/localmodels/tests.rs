// B-1297/AC-01, AC-03, AC-04 und der Anschluss der Liste an AC-02 (der Download selbst: k3c-assetkit).

use std::fs;
use std::path::Path;
use std::sync::atomic::Ordering;
use std::time::Duration;

use k3c_assetkit::model_download::{Outcome, Progress, part_path};

use super::downloads::ListFile;
use super::{LIST_FILE, Models};

fn fake(exe: &Path, args: &[String], _timeout: Duration) -> Result<String, String> {
    let name = exe.file_name().and_then(|n| n.to_str()).unwrap_or_default();
    match (name, args.first().map(String::as_str)) {
        ("explorer.exe", Some(dir)) if dir.ends_with("models") => Ok(String::new()),
        (_, Some("--list-devices")) => Ok("Available devices:\n  Vulkan0: Testkarte 9000 (12 GB)\n".to_string()),
        (_, Some("-m")) => Ok(" blau.\n".to_string()),
        _ => Err("unerwartet".to_string()),
    }
}

fn repo() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    let models = dir.path().join("models");
    fs::create_dir_all(models.join("vision")).unwrap();
    fs::create_dir_all(dir.path().join(RUNTIME)).unwrap();
    for file in [
        "vision/a-Q4_0.gguf",
        "vision/mmproj-a-Q8_0.gguf",
        "vision/b-Q4_0.gguf",
        "ggml-w.bin",
    ] {
        fs::write(models.join(file), b"x").unwrap();
    }
    fs::write(dir.path().join(RUNTIME).join("llama-completion.exe"), b"x").unwrap();
    dir
}

/// Die Laufzeit der Ablage (B-1310) unter `runtimes/` im Repo.
const RUNTIME: &str = "runtimes/llama.cpp/b12776-vulkan-x64";

fn models(dir: &Path) -> Models {
    Models::new(dir.to_path_buf(), k3c_kit::llm::Env::default(), fake)
}

#[test]
fn status_und_standard_ueberleben_neustart() {
    let dir = repo();
    let status = models(dir.path()).status();
    assert!(status.runtime && status.free_mb > 0);
    assert_eq!(status.gpu, "Testkarte 9000");
    let purposes: Vec<&str> = status.installed.iter().map(|m| m.purpose).collect();
    assert_eq!(purposes, ["vision", "text", "speech"]);
    assert!(status.installed[0].standard, "ohne Wahl das erste Modell");

    models(dir.path()).set_standard("models/vision/b-Q4_0.gguf").unwrap();
    let again = models(dir.path()).status();
    assert!(again.installed[1].standard && !again.installed[0].standard);
    assert!(models(dir.path()).set_standard("models/ggml-w.bin").is_err());
}

#[test]
fn loeschen_nur_bestaetigt_und_nur_unter_models() {
    let dir = repo();
    let outside = dir.path().join("wichtig.gguf");
    fs::write(&outside, b"x").unwrap();
    let m = models(dir.path());
    for path in ["wichtig.gguf", "models/../wichtig.gguf", &outside.display().to_string()] {
        assert!(m.delete(path, true).is_err(), "{path}");
    }
    assert!(outside.is_file());
    assert!(m.delete("models/vision/a-Q4_0.gguf", false).is_err());
    assert!(dir.path().join("models/vision/a-Q4_0.gguf").is_file());
    m.delete("models/vision/a-Q4_0.gguf", true).unwrap();
    assert!(!dir.path().join("models/vision/a-Q4_0.gguf").exists());
    assert!(!dir.path().join("models/vision/mmproj-a-Q8_0.gguf").exists());
}

#[test]
fn hinzufuegen_ordner_und_testlauf() {
    let dir = repo();
    let source = dir.path().join("eigen-Q4_0.gguf");
    fs::write(&source, b"neu").unwrap();
    let m = models(dir.path());
    let path = m.add(&format!("\"{}\"", source.display())).unwrap();
    assert_eq!(path, "models/text/eigen/eigen-Q4_0.gguf");
    assert!(m.add(&source.display().to_string()).unwrap_err().contains("schon"));
    assert!(m.add("C:/gibt/es/nicht.gguf").is_err());
    assert!(
        m.add(&dir.path().join("models/ggml-w.bin").display().to_string())
            .is_err()
    );
    m.open_folder().unwrap();
    assert_eq!(m.test().unwrap().text, "blau.");

    fs::remove_file(dir.path().join(RUNTIME).join("llama-completion.exe")).unwrap();
    assert!(models(dir.path()).test().unwrap_err().contains("llama.cpp fehlt"));
}

#[test]
fn liste_zeigt_stand_und_lehnt_pfade_ab() {
    let dir = repo();
    let file = dir.path().join(LIST_FILE);
    fs::create_dir_all(file.parent().unwrap()).unwrap();
    let entry = |name: &str| {
        format!(
            r#"[{{"id":"n","name":"Neu","purpose":"Text","license":"Apache-2.0","folder":"text",
            "files":[{{"name":"{name}","url":"https://example.invalid/n","size":3,"sha256":"00"}}]}}]"#
        )
    };
    fs::write(&file, entry("n.gguf")).unwrap();
    let m = models(dir.path());
    assert_eq!(m.status().available[0].state, "idle");
    // Fremder Host: der Lauf endet mit Fehler, ohne fertige Datei.
    m.download("n").unwrap();
    let mut state = m.status().available[0].clone();
    for _ in 0..200 {
        if state.state != "running" {
            break;
        }
        std::thread::sleep(Duration::from_millis(10));
        state = m.status().available[0].clone();
    }
    assert_eq!(state.state, "error");
    assert!(state.error.contains("Adresse abgelehnt"), "{}", state.error);
    assert!(!dir.path().join("models/text/n/n.gguf").exists());
    assert!(m.download("fehlt").is_err());

    fs::write(&file, entry("../n.gguf")).unwrap();
    let status = m.status();
    assert!(status.available.is_empty() && status.message.contains("ungültig"));
}

/// Attrappe: `halt…` lädt die Hälfte und wartet auf Anhalten, alles andere ist sofort fertig.
fn load(file: &ListFile, dest: &Path, progress: &Progress) -> Result<Outcome, String> {
    if file.name.starts_with("halt") && !dest.with_file_name("weiter").exists() {
        fs::write(part_path(dest), b"a").unwrap();
        while !progress.stop.load(Ordering::Relaxed) {
            std::thread::sleep(Duration::from_millis(5));
        }
        return Ok(Outcome::Stopped);
    }
    let _ = fs::remove_file(part_path(dest));
    fs::write(dest, b"abc").unwrap();
    Ok(Outcome::Done)
}

fn two_files(dir: &Path) -> Models {
    let file = dir.join(LIST_FILE);
    fs::create_dir_all(file.parent().unwrap()).unwrap();
    let part = |name: &str| format!(r#"{{"name":"{name}","url":"https://hf.co/x","size":3,"sha256":"00"}}"#);
    let entry = format!(
        r#"[{{"id":"n","name":"Neu","purpose":"Bild","license":"MIT","folder":"vision","files":[{},{}]}}]"#,
        part("n-Q4_0.gguf"),
        part("halt.gguf")
    );
    fs::write(&file, entry).unwrap();
    models(dir).with_fetcher(load)
}

fn wait_for(m: &Models, state: &str) {
    for _ in 0..400 {
        if m.status().available[0].state == state {
            return;
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    assert_eq!(m.status().available[0].state, state);
}

/// Wartet, bis die erste Datei fertig ist und die zweite hängt.
fn half(m: &Models, dir: &Path) {
    m.download("n").unwrap();
    let part = dir.join("models/vision/n/halt.gguf.neu.part");
    for _ in 0..400 {
        if part.exists() {
            return;
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    assert!(part.exists(), "zweite Datei startet nicht");
}

#[test]
fn anhalten_fortsetzen_laden_loeschen() {
    let dir = repo();
    let m = two_files(dir.path());
    half(&m, dir.path());
    m.pause("n");
    wait_for(&m, "paused");
    assert!(
        m.status().installed.iter().all(|i| i.name != "n-Q4_0.gguf"),
        "kein halbes Modell"
    );
    fs::write(dir.path().join("models/vision/n/weiter"), b"").unwrap();
    m.download("n").unwrap();
    wait_for(&m, "done");
    assert!(dir.path().join("models/vision/n/halt.gguf").is_file());
    m.delete("models/vision/n/n-Q4_0.gguf", true).unwrap();
    assert_eq!(m.status().available[0].state, "paused", "eine Datei fehlt wieder");
    m.delete("models/vision/n/halt.gguf", true).unwrap();
    assert_eq!(m.status().available[0].state, "idle");
}

#[test]
fn abbrechen_verwirft_alles_dieses_downloads() {
    for erst_anhalten in [false, true] {
        let dir = repo();
        let m = two_files(dir.path());
        half(&m, dir.path());
        if erst_anhalten {
            m.pause("n");
            wait_for(&m, "paused");
        }
        m.cancel("n").unwrap();
        wait_for(&m, "idle");
        let left: Vec<String> = fs::read_dir(dir.path().join("models/vision/n"))
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .filter(|n| n.starts_with("n-") || n.starts_with("halt"))
            .collect();
        assert!(left.is_empty(), "{left:?}");
    }
}

#[test]
fn eigenes_bildmodell_bleibt_gepaart() {
    let dir = repo();
    let m = models(dir.path());
    for name in ["c-Q4_0.gguf", "mmproj-c-Q8_0.gguf"] {
        let source = dir.path().join(name);
        fs::write(&source, b"x").unwrap();
        m.add(&source.display().to_string()).unwrap();
    }
    let c = m
        .status()
        .installed
        .into_iter()
        .find(|i| i.name == "c-Q4_0.gguf")
        .unwrap();
    assert_eq!((c.purpose, c.path.as_str()), ("vision", "models/vision/c/c-Q4_0.gguf"));
}
