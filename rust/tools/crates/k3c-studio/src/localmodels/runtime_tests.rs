// B-1308/AC-01 bis AC-03: llama.cpp laden und installieren (Attrappen für Download und `tar`), die geprüfte Liste.

use std::collections::BTreeSet;
use std::fs;
use std::path::Path;
use std::time::Duration;

use k3c_assetkit::model_download::{Outcome, Progress};
use k3c_kit::llm;

use super::downloads::{ListEntry, ListFile};
use super::{EXE, LIST_FILE, Models};

/// Attrappe für `tar`: legt das Programm in einen Unterordner wie im echten Archiv; liegt `kaputt` neben dem Archiv,
/// enthält es kein Programm.
fn fake(exe: &Path, args: &[String], _timeout: Duration) -> Result<String, String> {
    let name = exe.file_name().and_then(|n| n.to_str()).unwrap_or_default();
    match (name, args) {
        ("tar.exe", [x, zip, c, staging]) if x == "-xf" && c == "-C" => {
            assert!(Path::new(zip).is_file(), "ZIP fehlt: {zip}");
            let broken = Path::new(zip).with_file_name("kaputt").exists();
            let inner = Path::new(staging).join("llama-b12776-bin-win-vulkan-x64");
            fs::create_dir_all(&inner).unwrap();
            let file = if broken { "readme.txt" } else { EXE };
            fs::write(inner.join(file), b"neu").unwrap();
            Ok(String::new())
        }
        (_, [flag]) if flag == "--list-devices" => Ok("  Vulkan0: Testkarte 9000 (12 GB)\n".to_string()),
        _ => Err(format!("unerwartet: {name} {args:?}")),
    }
}

fn load(_file: &ListFile, dest: &Path, _progress: &Progress) -> Result<Outcome, String> {
    fs::write(dest, b"zip").unwrap();
    Ok(Outcome::Done)
}

fn models(dir: &Path, env: &str) -> Models {
    fs::create_dir_all(dir.join("models")).unwrap();
    let env = llm::Env {
        llama: env.to_string(),
        ..llm::Env::default()
    };
    Models::new(dir.to_path_buf(), env, fake).with_fetcher(load)
}

fn wait_for(m: &Models, id: &str, state: &str) -> String {
    let find = || m.status().runtimes.into_iter().find(|r| r.id == id).unwrap();
    for _ in 0..400 {
        if find().state == state {
            return find().error;
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    let last = find();
    assert_eq!(last.state, state, "{}", last.error);
    last.error
}

#[test]
fn ohne_laufzeit_laden_entpacken_zip_weg() {
    let dir = tempfile::tempdir().unwrap();
    let m = models(dir.path(), "");
    let status = m.status();
    assert!(!status.runtime);
    let ids: Vec<&str> = status.runtimes.iter().map(|r| r.id.as_str()).collect();
    assert_eq!(ids, ["llama-vulkan-x64", "llama-cpu-x64"]);
    assert!(status.runtimes.iter().all(|r| r.state == "idle" && r.size_mb > 20));

    m.download("llama-vulkan-x64").unwrap();
    wait_for(&m, "llama-vulkan-x64", "done");
    let status = m.status();
    assert!(status.runtime, "Laufzeit nach dem Laden gefunden");
    let cpu = status.runtimes.iter().find(|r| r.id == "llama-cpu-x64").unwrap();
    assert_eq!(cpu.state, "idle", "jede Variante hat ihren eigenen Ordner");
    assert_eq!(status.gpu, "Testkarte 9000");
    // B-1310/AC-04: versioniert unter runtimes\llama.cpp\<tag>-<variante>, nie mehr nach vision/llama.
    let llama = dir.path().join("runtimes").join("llama.cpp");
    assert!(llama.join("b12776-vulkan-x64").join(EXE).is_file());
    assert!(!dir.path().join("models/vision/llama").exists());
    let left: Vec<String> = [dir.path().join("models"), llama]
        .iter()
        .flat_map(|d| fs::read_dir(d).unwrap())
        .map(|e| e.unwrap().file_name().into_string().unwrap())
        .filter(|n| n.contains(".zip") || n.ends_with(".neu") || n.ends_with(".alt"))
        .collect();
    assert!(left.is_empty(), "{left:?}");
}

#[test]
fn archiv_ohne_programm_laesst_alte_laufzeit_stehen() {
    let dir = tempfile::tempdir().unwrap();
    let m = models(dir.path(), "");
    let old = dir.path().join("runtimes").join("llama.cpp").join("b12776-cpu-x64");
    fs::create_dir_all(&old).unwrap();
    fs::write(old.join(EXE), b"alt").unwrap();
    // Das Archiv liegt unter runtimes/llama.cpp/ (B-1310), die Markierung daneben.
    fs::write(dir.path().join("runtimes/llama.cpp/kaputt"), b"").unwrap();
    m.download("llama-cpu-x64").unwrap();
    let error = wait_for(&m, "llama-cpu-x64", "error");
    assert!(error.contains("fehlt im Archiv"), "{error}");
    assert_eq!(fs::read(old.join(EXE)).unwrap(), b"alt");
    assert!(!dir.path().join("runtimes/llama.cpp/b12776-cpu-x64.neu").exists());
}

#[test]
fn eigenes_llama_dir_lehnt_ab() {
    let dir = tempfile::tempdir().unwrap();
    let m = models(dir.path(), "D:/eigen/llama");
    let err = m.download("llama-vulkan-x64").unwrap_err();
    assert!(err.contains(llm::RUNTIME_ENV), "{err}");
    assert!(m.download("llama-gibt-es-nicht").is_err());
}

#[test]
fn liste_hat_gemma_mit_passender_mmproj() {
    let text = fs::read_to_string(Path::new(env!("CARGO_MANIFEST_DIR")).join("local-models.json")).unwrap();
    let entries: Vec<ListEntry> = serde_json::from_str(&text).unwrap();
    let ids: BTreeSet<&str> = entries.iter().map(|e| e.id.as_str()).collect();
    assert_eq!(
        ids,
        BTreeSet::from(["gemma-3-12b-it", "gemma-3-1b-it", "gemma-3-4b-it"])
    );
    for entry in &entries {
        for file in &entry.files {
            assert!(file.url.starts_with("https://huggingface.co/ggml-org/"), "{}", file.url);
            assert_eq!(file.sha256.len(), 64, "{}", file.name);
            assert!(file.size > 0);
        }
        // B-1310: Dateien heißen wie im Repo (die Zuordnung gilt je Repo-Ordner, nicht über den Namen).
        let (projectors, models): (Vec<&ListFile>, Vec<&ListFile>) =
            entry.files.iter().partition(|f| f.name.starts_with("mmproj"));
        assert_eq!(models.len(), 1, "{}", entry.id);
        assert_eq!(projectors.len(), usize::from(entry.folder == "vision"), "{}", entry.id);
        for file in &entry.files {
            assert!(file.url.ends_with(&format!("/{}", file.name)), "{}", file.url);
        }
    }
    // Die eingecheckte Liste ist die, die das Studio liest.
    let dir = tempfile::tempdir().unwrap();
    let file = dir.path().join(LIST_FILE);
    fs::create_dir_all(file.parent().unwrap()).unwrap();
    fs::write(&file, text).unwrap();
    let status = models(dir.path(), "").status();
    assert!(status.message.is_empty(), "{}", status.message);
    assert_eq!(status.available.len(), 3);
}
