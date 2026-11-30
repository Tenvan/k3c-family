//! B-1310: Ablage nach `local-ai.md` (Modelle und Laufzeiten je Wurzel: Einstellung, `LOCAL_AI_HOME`, Standard).

use std::fs;
use std::path::Path;

use super::{Env, Kind, Source, legacy, list, models_at, runtime, runtime_dir, runtimes_at};

fn env(home: &Path) -> Env {
    Env {
        home: Some(home.to_path_buf()),
        llama: String::new(),
    }
}

fn put(dir: &Path, rel: &str) {
    let path = dir.join(rel);
    fs::create_dir_all(path.parent().unwrap()).unwrap();
    fs::write(path, b"x").unwrap();
}

fn pointer(repo: &Path, json: &serde_json::Value) {
    fs::create_dir_all(repo.join("models")).unwrap();
    fs::write(repo.join("models/ordner.json"), json.to_string()).unwrap();
}

// AC-01: ohne Einstellung und Variable der Standard im Repo, mit Variable LOCAL_AI_HOME, mit Einstellung diese.
#[test]
fn drei_stufen_je_wurzel() {
    let (repo, home, own) = (
        tempfile::tempdir().unwrap(),
        tempfile::tempdir().unwrap(),
        tempfile::tempdir().unwrap(),
    );
    let (repo, home, own) = (repo.path(), home.path(), own.path());

    let standard = models_at(repo, &Env::default());
    assert_eq!((standard.dir, standard.source), (repo.join("models"), Source::Standard));
    let standard = runtimes_at(repo, &Env::default());
    assert_eq!(
        (standard.dir, standard.source),
        (repo.join("runtimes"), Source::Standard)
    );

    let models = models_at(repo, &env(home));
    assert_eq!((models.dir, models.source), (home.join("models"), Source::Home));
    let runtimes = runtimes_at(repo, &env(home));
    assert_eq!((runtimes.dir, runtimes.source), (home.join("runtimes"), Source::Home));

    // Gemischt: Modelle per Einstellung, Laufzeiten weiter aus der Variable.
    pointer(repo, &serde_json::json!({ "dir": own }));
    assert_eq!(models_at(repo, &env(home)).dir, own);
    assert_eq!(models_at(repo, &env(home)).source, Source::Setting);
    assert_eq!(runtimes_at(repo, &env(home)).source, Source::Home);

    // Laufzeiten per Einstellung; die Modelle ohne Feld `dir` wieder aus der Variable.
    pointer(repo, &serde_json::json!({ "runtimes": own }));
    assert_eq!(
        (runtimes_at(repo, &env(home)).dir, runtimes_at(repo, &env(home)).source),
        (own.to_path_buf(), Source::Setting)
    );
    assert_eq!(models_at(repo, &env(home)).source, Source::Home);
    assert_eq!(super::folder_problem(repo), None, "nur `runtimes` ist kein Fehler");
}

// Ohne Variable im Prozess gilt der Wert der Benutzer-Umgebung (Ausgabe von `reg query`).
#[test]
fn benutzer_umgebung_aus_reg_query() {
    let out = "\r\nHKEY_CURRENT_USER\\Environment\r\n    LOCAL_AI_HOME    REG_SZ    C:\\WORKSPACE\\AI\r\n\r\n";
    assert_eq!(
        super::place::parse_reg(out),
        Some(std::path::PathBuf::from(r"C:\WORKSPACE\AI"))
    );
    assert_eq!(super::place::parse_reg("    LOCAL_AI_HOMEX    REG_SZ    C:\\x"), None);
    assert_eq!(super::place::parse_reg("FEHLER: nicht gefunden"), None);
}

// Fehlerfall: LOCAL_AI_HOME zeigt auf einen fehlenden Ordner → Standard und eine Meldung mit dem Pfad.
#[test]
fn fehlende_variable_faellt_auf_den_standard() {
    let repo = tempfile::tempdir().unwrap();
    let missing = repo.path().join("gibt-es-nicht");
    let got = models_at(repo.path(), &env(&missing));
    assert_eq!((got.dir, got.source), (repo.path().join("models"), Source::Standard));
    let notes = legacy(repo.path(), &env(&missing));
    assert!(
        notes
            .iter()
            .any(|n| n.contains("LOCAL_AI_HOME") && n.contains("gibt-es-nicht")),
        "{notes:?}"
    );
}

// AC-02: Projektor aus dem eigenen Repo-Ordner, auch wenn er überall gleich heißt; Text und Whisper nach Art.
#[test]
fn modelle_nach_repo_ordnern() {
    let (repo, home) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
    let models = home.path().join("models");
    for file in [
        "vision/gemma-3-12b-it-GGUF/gemma-3-12b-it-Q4_K_M.gguf",
        "vision/gemma-3-12b-it-GGUF/mmproj-model-f16.gguf",
        "vision/gemma-3-4b-it-GGUF/gemma-3-4b-it-Q4_K_M.gguf",
        "vision/gemma-3-4b-it-GGUF/mmproj-model-f16.gguf",
        "vision/nur-projektor/mmproj-model-f16.gguf",
        "text/gemma-3-1b-it-GGUF/gemma-3-1b-it-Q4_K_M.gguf",
        "whisper/ggml-large-v3.bin",
        "whisper/notiz.txt",
    ] {
        put(&models, file);
    }
    let got = list(repo.path(), &env(home.path()));
    let short: Vec<(&str, Kind)> = got.iter().map(|m| (m.path.as_str(), m.kind)).collect();
    assert_eq!(
        short,
        [
            (
                "models/vision/gemma-3-12b-it-GGUF/gemma-3-12b-it-Q4_K_M.gguf",
                Kind::Vision
            ),
            (
                "models/vision/gemma-3-4b-it-GGUF/gemma-3-4b-it-Q4_K_M.gguf",
                Kind::Vision
            ),
            ("models/text/gemma-3-1b-it-GGUF/gemma-3-1b-it-Q4_K_M.gguf", Kind::Text),
            ("models/whisper/ggml-large-v3.bin", Kind::Speech),
        ]
    );
    let projector = |i: usize| got[i].mmproj.clone().unwrap();
    assert_eq!(
        projector(0),
        models.join("vision/gemma-3-12b-it-GGUF/mmproj-model-f16.gguf")
    );
    assert_eq!(
        projector(1),
        models.join("vision/gemma-3-4b-it-GGUF/mmproj-model-f16.gguf")
    );
    assert_eq!(
        got[0].file,
        models.join("vision/gemma-3-12b-it-GGUF/gemma-3-12b-it-Q4_K_M.gguf")
    );
    assert!(
        legacy(repo.path(), &env(home.path())).is_empty(),
        "neue Ablage meldet nichts"
    );
}

// AC-03: Laufzeit der gepinnten Version, Vulkan vor CPU; K3C_LLAMA_DIR zeigt direkt auf die Programme.
#[test]
fn laufzeit_versioniert_vulkan_vor_cpu() {
    let (repo, home) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
    let llama = home.path().join("runtimes").join("llama.cpp");
    let tag = super::LLAMA_TAG;
    assert_eq!(runtime(repo.path(), &env(home.path()), "llama-mtmd-cli.exe"), None);

    put(&llama, &format!("{tag}-cpu-x64/llama-mtmd-cli.exe"));
    let cpu = llama.join(format!("{tag}-cpu-x64"));
    assert_eq!(
        runtime(repo.path(), &env(home.path()), "llama-mtmd-cli.exe"),
        Some(cpu.join("llama-mtmd-cli.exe"))
    );
    assert_eq!(runtime_dir(repo.path(), &env(home.path())), cpu);

    put(&llama, &format!("{tag}-vulkan-x64/llama-mtmd-cli.exe"));
    let vulkan = llama.join(format!("{tag}-vulkan-x64"));
    assert_eq!(
        runtime(repo.path(), &env(home.path()), "llama-mtmd-cli.exe"),
        Some(vulkan.join("llama-mtmd-cli.exe"))
    );
    assert_eq!(runtime_dir(repo.path(), &env(home.path())), vulkan);

    let own = tempfile::tempdir().unwrap();
    put(own.path(), "llama-mtmd-cli.exe");
    let direct = Env {
        llama: format!(" {} ", own.path().display()),
        ..env(home.path())
    };
    assert_eq!(
        runtime(repo.path(), &direct, "llama-mtmd-cli.exe"),
        Some(own.path().join("llama-mtmd-cli.exe"))
    );
}

// Fehlerfall: nur eine andere Version da → nicht still nehmen, sondern melden.
#[test]
fn andere_version_wird_gemeldet() {
    let (repo, home) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
    put(
        &home.path().join("runtimes/llama.cpp"),
        "b1-vulkan-x64/llama-completion.exe",
    );
    assert_eq!(runtime(repo.path(), &env(home.path()), "llama-completion.exe"), None);
    let notes = legacy(repo.path(), &env(home.path()));
    assert!(
        notes
            .iter()
            .any(|n| n.contains("b1-vulkan-x64") && n.contains(super::LLAMA_TAG)),
        "{notes:?}"
    );
}

// AC-05: alte flache Ablage wird gemeldet (und weiter gelistet), nichts verschwindet.
#[test]
fn alte_ablage_wird_gemeldet() {
    let repo = tempfile::tempdir().unwrap();
    let models = repo.path().join("models");
    for file in [
        "vision/llama/llama-completion.exe",
        "vision/a-Q4_0.gguf",
        "text/b-Q4_0.gguf",
        "ggml-base.bin",
    ] {
        put(&models, file);
    }
    let notes = legacy(repo.path(), &Env::default());
    assert_eq!(notes.len(), 3, "{notes:?}");
    assert!(notes[0].contains("llama"), "{notes:?}");
    assert_eq!(list(repo.path(), &Env::default()).len(), 3);
    assert!(models.join("vision/llama/llama-completion.exe").is_file());
}
