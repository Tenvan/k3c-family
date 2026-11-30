// B-1310/AC-04 und AC-05: Downloads des Studios landen in der gemeinsamen Ablage, die alte Ablage wird gemeldet, der
// Ordnerwechsel verschiebt nie aus `%LOCAL_AI_HOME%\models` heraus.

use std::fs;
use std::path::Path;
use std::time::Duration;

use k3c_assetkit::model_download::{Outcome, Progress};
use k3c_kit::llm::{self, Env};

use super::downloads::ListFile;
use super::{LIST_FILE, Models};

fn fake(_exe: &Path, _args: &[String], _timeout: Duration) -> Result<String, String> {
    Ok(String::new())
}

fn load(_file: &ListFile, dest: &Path, _progress: &Progress) -> Result<Outcome, String> {
    fs::write(dest, b"abc").unwrap();
    Ok(Outcome::Done)
}

fn put(dir: &Path, rel: &str) {
    let path = dir.join(rel);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, b"x").unwrap();
}

fn home(dir: &Path) -> Env {
    Env {
        home: Some(dir.to_path_buf()),
        llama: String::new(),
    }
}

fn wait_done(m: &Models, id: &str) {
    for _ in 0..400 {
        if m.status().available.iter().any(|a| a.id == id && a.state == "done") {
            return;
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    panic!("{:?}", m.status().available);
}

const HF: &str = "https://huggingface.co/ggml-org/x-it-GGUF/resolve/main";

// AC-04: Modell und Projektor landen gemeinsam in `<Art>\<HF-Repo>\` der gemeinsamen Ablage, nie flach.
#[test]
fn katalog_laedt_in_den_repo_ordner() {
    let (repo, ai) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
    let file = |name: &str| format!(r#"{{"name":"{name}","url":"{HF}/{name}","size":3,"sha256":"00"}}"#);
    let entry = format!(
        r#"[{{"id":"x","name":"X","purpose":"Bild","license":"MIT","folder":"vision","files":[{},{}]}}]"#,
        file("x-it-Q4_K_M.gguf"),
        file("mmproj-model-f16.gguf")
    );
    put(repo.path(), LIST_FILE);
    fs::write(repo.path().join(LIST_FILE), entry).unwrap();
    let m = Models::new(repo.path().to_path_buf(), home(ai.path()), fake).with_fetcher(load);
    m.download("x").unwrap();
    wait_done(&m, "x");

    let folder = ai.path().join("models/vision/x-it-GGUF");
    assert!(folder.join("x-it-Q4_K_M.gguf").is_file() && folder.join("mmproj-model-f16.gguf").is_file());
    let installed = m.status().installed;
    assert_eq!(installed.len(), 1, "{installed:?}");
    assert_eq!(installed[0].path, "models/vision/x-it-GGUF/x-it-Q4_K_M.gguf");
    assert!(installed[0].mmproj);
    assert!(!repo.path().join("models/vision").exists(), "nichts im Repo");
}

// Ein Eintrag, dessen Dateien aus zwei Repos kommen, ist ungültig: der Projektor gehört in den Ordner seines Modells.
#[test]
fn ein_eintrag_ein_repo() {
    let repo = tempfile::tempdir().unwrap();
    let entry = format!(
        r#"[{{"id":"x","name":"X","purpose":"Bild","license":"MIT","folder":"vision","files":[
        {{"name":"a.gguf","url":"{HF}/a.gguf","size":3,"sha256":"00"}},
        {{"name":"b.gguf","url":"https://huggingface.co/ggml-org/anders-GGUF/resolve/main/b.gguf","size":3,"sha256":"00"}}]}}]"#
    );
    put(repo.path(), LIST_FILE);
    fs::write(repo.path().join(LIST_FILE), entry).unwrap();
    let status = Models::new(repo.path().to_path_buf(), Env::default(), fake).status();
    assert!(
        status.available.is_empty() && status.message.contains("Repo"),
        "{}",
        status.message
    );
}

// AC-04: Was schon in der Ablage liegt, gilt als geladen (gleiche Namen wie in der eingecheckten Liste).
#[test]
fn vorhandene_modelle_der_ablage_gelten_als_geladen() {
    let (repo, ai) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
    let list = fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("local-models.json")).unwrap();
    put(repo.path(), LIST_FILE);
    fs::write(repo.path().join(LIST_FILE), list).unwrap();
    for rel in [
        "models/vision/gemma-3-4b-it-GGUF/gemma-3-4b-it-Q4_K_M.gguf",
        "models/vision/gemma-3-4b-it-GGUF/mmproj-model-f16.gguf",
    ] {
        put(ai.path(), rel);
    }
    let status = Models::new(repo.path().to_path_buf(), home(ai.path()), fake).status();
    let state = |id: &str| status.available.iter().find(|a| a.id == id).unwrap().state;
    assert_eq!((state("gemma-3-4b-it"), state("gemma-3-12b-it")), ("done", "idle"));
    assert_eq!(status.models_from, llm::Source::Home.label());
    assert_eq!(status.runtime_from, llm::Source::Home.label());
}

// AC-05: Die alte Ablage steht im Status, nichts wird gelöscht oder verschoben.
#[test]
fn alte_ablage_im_status() {
    let repo = tempfile::tempdir().unwrap();
    for rel in [
        "models/vision/llama/llama-completion.exe",
        "models/text/alt-Q4_0.gguf",
        "models/ggml-w.bin",
    ] {
        put(repo.path(), rel);
    }
    let status = Models::new(repo.path().to_path_buf(), Env::default(), fake).status();
    assert_eq!(status.notes.len(), 3, "{:?}", status.notes);
    assert!(status.notes.iter().any(|n| n.contains("flach")), "{:?}", status.notes);
    assert!(repo.path().join("models/vision/llama/llama-completion.exe").is_file());
    assert!(repo.path().join("models/text/alt-Q4_0.gguf").is_file());
}

// Der Wechsel weg von der gemeinsamen Ablage stellt nur den Zeiger um; das Feld `runtimes` bleibt erhalten.
#[test]
fn gemeinsame_ablage_wird_nicht_verschoben() {
    let (repo, ai, other) = (
        tempfile::tempdir().unwrap(),
        tempfile::tempdir().unwrap(),
        tempfile::tempdir().unwrap(),
    );
    put(ai.path(), "models/vision/r-GGUF/r-Q4_0.gguf");
    let runtimes = other.path().join("laufzeiten");
    let pointer = serde_json::json!({ "runtimes": runtimes }).to_string();
    put(repo.path(), llm::FOLDER_FILE);
    fs::write(repo.path().join(llm::FOLDER_FILE), pointer).unwrap();
    let m = Models::new(repo.path().to_path_buf(), home(ai.path()), fake);
    assert!(m.status().models_shared);

    let target = other.path().join("modelle");
    let moved = m.set_folder(&target.display().to_string()).unwrap();
    assert_eq!(moved.files, 0, "aus der gemeinsamen Ablage wird nichts verschoben");
    assert!(ai.path().join("models/vision/r-GGUF/r-Q4_0.gguf").is_file());
    assert_eq!(llm::chosen_dir(repo.path()), Some(target.clone()));
    assert_eq!(
        llm::chosen_runtimes(repo.path()),
        Some(runtimes.clone()),
        "runtimes bleibt"
    );

    // Leer heißt Standard: hier wieder die gemeinsame Ablage, der Zeiger behält nur `runtimes`.
    put(&target, "text/eigen/eigen-Q4_0.gguf");
    let back = m.set_folder("").unwrap();
    assert_eq!(back.dir, ai.path().join("models").display().to_string());
    assert!(
        ai.path().join("models/text/eigen/eigen-Q4_0.gguf").is_file(),
        "eigene Dateien ziehen mit"
    );
    assert_eq!(llm::chosen_dir(repo.path()), None);
    assert_eq!(llm::chosen_runtimes(repo.path()), Some(runtimes));
}
