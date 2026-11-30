//! Hinweise auf die alte, app-eigene Ablage (B-1310/AC-05): erkennen und melden, nie löschen oder verschieben.

use std::path::Path;

use super::place::{Env, HOME_ENV, LLAMA_DIR, LLAMA_TAG, LLAMA_VARIANTS, models_root, runtimes_at};
use super::{dir_names, file_names};

/// Alles, was nicht zur Ablage nach `local-ai.md` passt, als Sätze für die Oberfläche; leer, wenn alles stimmt.
pub fn legacy(root: &Path, env: &Env) -> Vec<String> {
    let mut notes = Vec::new();
    if let Some(home) = env.home.as_deref().filter(|h| !h.is_dir()) {
        notes.push(format!(
            "{HOME_ENV} nicht erreichbar: {}; es gilt der Standard im Repo",
            home.display()
        ));
    }
    let models = models_root(root, env);
    let old_runtime = models.join("vision").join("llama");
    // Zeigt K3C_LLAMA_DIR bewusst dorthin, wird sie genutzt: kein Hinweis.
    let used = Path::new(env.llama.trim()) == old_runtime;
    if old_runtime.is_dir() && !used {
        notes.push(format!(
            "Alte Laufzeit-Ablage {} wird nicht mehr genutzt; llama.cpp gehört nach runtimes\\{LLAMA_DIR}\\{LLAMA_TAG}-<variante>",
            old_runtime.display()
        ));
    }
    let flat: usize = ["vision", "text"]
        .iter()
        .map(|art| {
            file_names(&models.join(art))
                .iter()
                .filter(|n| n.ends_with(".gguf"))
                .count()
        })
        .sum();
    if flat > 0 {
        notes.push(format!(
            "{flat} Modelldatei(en) liegen flach unter text\\ oder vision\\ in {}; neue Ablage: <Art>\\<HF-Repo>\\",
            models.display()
        ));
    }
    let whisper = file_names(&models).iter().filter(|n| is_whisper(n)).count();
    if whisper > 0 {
        notes.push(format!(
            "{whisper} Whisper-Modell(e) liegen direkt in {}; neue Ablage: whisper\\",
            models.display()
        ));
    }
    notes.extend(other_versions(root, env));
    notes
}

pub(super) fn is_whisper(name: &str) -> bool {
    name.starts_with("ggml-") && name.ends_with(".bin")
}

/// Fehlt die gepinnte Version, aber eine andere liegt da: melden statt still nehmen.
fn other_versions(root: &Path, env: &Env) -> Option<String> {
    if !env.llama.trim().is_empty() {
        return None;
    }
    let llama = runtimes_at(root, env).dir.join(LLAMA_DIR);
    let pinned = LLAMA_VARIANTS.map(|v| format!("{LLAMA_TAG}-{v}"));
    let names = dir_names(&llama);
    if names.iter().any(|n| pinned.contains(n)) {
        return None;
    }
    let others: Vec<&String> = names
        .iter()
        .filter(|n| !n.ends_with(".neu") && !n.ends_with(".alt"))
        .collect();
    (!others.is_empty()).then(|| {
        let others: Vec<&str> = others.iter().map(|s| s.as_str()).collect();
        format!(
            "llama.cpp {} gefunden, erwartet {LLAMA_TAG} ({}); bitte die erwartete Version laden",
            others.join(", "),
            LLAMA_VARIANTS.join(" oder ")
        )
    })
}
