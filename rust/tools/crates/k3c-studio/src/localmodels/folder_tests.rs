// B-1309/AC-02 und AC-03: Modell-Ordner wechseln, alles verschieben und überschreiben, Ablehnungen, Weg zurück.

use std::fs;
use std::path::Path;
use std::time::Duration;

use k3c_assetkit::model_download::{Outcome, Progress};
use k3c_kit::llm;

use super::downloads::ListFile;
use super::{LIST_FILE, Models};

fn fake(_exe: &Path, _args: &[String], _timeout: Duration) -> Result<String, String> {
    Ok("blau.".to_string())
}

fn put(dir: &Path, rel: &str, body: &[u8]) {
    let path = dir.join(rel);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, body).unwrap();
}

fn repo() -> tempfile::TempDir {
    let dir = tempfile::tempdir().unwrap();
    for rel in [
        "models/vision/a-Q4_0.gguf",
        "models/vision/mmproj-a-f16.gguf",
        "runtimes/llama.cpp/b12776-vulkan-x64/llama-completion.exe",
        "models/text/t-Q4_0.gguf",
        "models/ggml-w.bin",
    ] {
        put(dir.path(), rel, b"alt");
    }
    put(
        dir.path(),
        "models/studio.json",
        br#"{"standard":"models/text/t-Q4_0.gguf"}"#,
    );
    dir
}

fn names(dir: &Path) -> Vec<String> {
    let mut out: Vec<String> = fs::read_dir(dir)
        .unwrap()
        .map(|e| e.unwrap().file_name().into_string().unwrap())
        .collect();
    out.sort();
    out
}

#[test]
fn verschiebt_ueberschreibt_und_kehrt_zurueck() {
    let (dir, other) = (repo(), tempfile::tempdir().unwrap());
    let target = other.path().join("modelle");
    put(&target, "vision/a-Q4_0.gguf", b"vorher da");
    put(&target, "eigenes.txt", b"bleibt");
    let m = Models::new(dir.path().to_path_buf(), llm::Env::default(), fake);

    let moved = m.set_folder(&format!("\"{}\"", target.display())).unwrap();
    assert_eq!(moved.files, 4, "die Laufzeit liegt unter runtimes/ und bleibt");
    assert_eq!(
        fs::read(target.join("vision/a-Q4_0.gguf")).unwrap(),
        b"alt",
        "überschrieben"
    );
    assert_eq!(fs::read(target.join("eigenes.txt")).unwrap(), b"bleibt");
    assert_eq!(names(&dir.path().join("models")), ["ordner.json", "studio.json"]);

    let status = m.status();
    assert_eq!(status.models_dir, target.display().to_string());
    assert!(status.runtime, "Laufzeit bleibt gefunden");
    let paths: Vec<&str> = status.installed.iter().map(|i| i.path.as_str()).collect();
    assert_eq!(
        paths,
        [
            "models/vision/a-Q4_0.gguf",
            "models/text/t-Q4_0.gguf",
            "models/ggml-w.bin"
        ]
    );
    assert!(status.installed[1].standard, "Wahl bleibt");
    assert_eq!(m.test().unwrap().model, "t-Q4_0.gguf");

    m.set_folder("").unwrap();
    assert!(!dir.path().join(llm::FOLDER_FILE).exists());
    assert!(dir.path().join("models/vision/a-Q4_0.gguf").is_file());
    assert!(dir.path().join("models/eigenes.txt").is_file(), "alles zieht zurück");
    assert_eq!(m.status().installed.len(), 3);
}

#[test]
fn fehlender_bisheriger_ordner_wird_gemeldet_und_nicht_umgestellt() {
    let (dir, other) = (repo(), tempfile::tempdir().unwrap());
    let gone = other.path().join("weg");
    let pointer = serde_json::json!({ "dir": gone }).to_string();
    put(dir.path(), llm::FOLDER_FILE, pointer.as_bytes());
    let m = Models::new(dir.path().to_path_buf(), llm::Env::default(), fake);
    assert!(m.status().models_dir_error.contains("nicht erreichbar"));
    let err = m
        .set_folder(&other.path().join("neu").display().to_string())
        .unwrap_err();
    assert!(err.contains("nicht erreichbar"), "{err}");
    assert_eq!(fs::read_to_string(dir.path().join(llm::FOLDER_FILE)).unwrap(), pointer);
}

fn hang(_file: &ListFile, _dest: &Path, progress: &Progress) -> Result<Outcome, String> {
    while !progress.stop.load(std::sync::atomic::Ordering::Relaxed) {
        std::thread::sleep(Duration::from_millis(5));
    }
    Ok(Outcome::Stopped)
}

#[test]
fn lehnt_ab_relativ_im_alten_ordner_im_repo_und_waehrend_downloads() {
    let dir = repo();
    let m = Models::new(dir.path().to_path_buf(), llm::Env::default(), fake).with_fetcher(hang);
    for (bad, why) in [
        ("relativ/ordner", "absoluter Pfad"),
        (&dir.path().join("models/unter").display().to_string(), "im bisherigen"),
        (&dir.path().join("anderswo").display().to_string(), "im Repo"),
        (&dir.path().parent().unwrap().display().to_string(), "enthält ihn"),
    ] {
        let err = m.set_folder(bad).unwrap_err();
        assert!(err.contains(why), "{bad}: {err}");
    }
    let list = dir.path().join(LIST_FILE);
    put(
        dir.path(),
        LIST_FILE,
        br#"[{"id":"n","name":"N","purpose":"T","license":"MIT","folder":"text",
        "files":[{"name":"n.gguf","url":"https://hf.co/n","size":3,"sha256":"00"}]}]"#,
    );
    assert!(list.is_file());
    m.download("n").unwrap();
    let other = tempfile::tempdir().unwrap();
    let err = m.set_folder(&other.path().display().to_string()).unwrap_err();
    assert!(err.contains("Downloads"), "{err}");
    m.pause("n");
    assert!(
        dir.path().join("models/vision/a-Q4_0.gguf").is_file(),
        "nichts verschoben"
    );
    assert!(!dir.path().join(llm::FOLDER_FILE).exists());
}
