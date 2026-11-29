use std::fs;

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
