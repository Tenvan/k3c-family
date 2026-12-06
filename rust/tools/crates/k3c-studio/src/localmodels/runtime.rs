//! llama.cpp als festes offizielles Release laden und installieren (B-1308, wie orgaCapture E-37): nur
//! `github.com/ggml-org/llama.cpp`, Version, Größe und SHA-256 stehen hier fest, kein „latest“. Entpackt wird mit
//! `tar.exe` von Windows, damit keine ZIP-Abhängigkeit nötig ist.

use std::ffi::OsString;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::Duration;

use k3c_kit::fslock;
use k3c_kit::logger::Logger;

use super::EXE;
use super::downloads::ListFile;
use super::run::Runner;

pub use k3c_kit::llm::LLAMA_TAG;
const UNPACK_TIMEOUT: Duration = Duration::from_secs(300);

/// Eine Variante des Releases; `id` ist zugleich die Download-Id der Seite.
pub(super) struct Variant {
    pub id: &'static str,
    pub short: &'static str,
    /// Ordner unter `llama.cpp\`, ohne Version (wie [`k3c_kit::llm::LLAMA_VARIANTS`]).
    pub dir: &'static str,
    pub label: &'static str,
    pub file: &'static str,
    pub size: u64,
    pub sha256: &'static str,
}

/// SHA-256 aus der GitHub-API (`digest`), übernommen aus orgaCapture (Abgleich dort 2026-11-26).
pub(super) const VARIANTS: [Variant; 2] = [
    Variant {
        id: "llama-vulkan-x64",
        short: "Vulkan",
        dir: "vulkan-x64",
        label: "Vulkan (Grafikkarte von Intel, AMD, NVIDIA), empfohlen",
        file: "llama-b12776-bin-win-vulkan-x64.zip",
        size: 39_159_731,
        sha256: "2202593e579709ed5a30d34604b4e75214cea4bef8d9449b64ef78848c3b52e5",
    },
    Variant {
        id: "llama-cpu-x64",
        short: "CPU",
        dir: "cpu-x64",
        label: "Nur CPU",
        file: "llama-b12776-bin-win-cpu-x64.zip",
        size: 25_287_912,
        sha256: "bba23437a597b7b346acb87dbac2e5452c7b188cec67ca6315bec513a067ace8",
    },
];

pub(super) fn variant(id: &str) -> Option<&'static Variant> {
    VARIANTS.iter().find(|v| v.id == id)
}

impl Variant {
    pub(super) fn list_file(&self) -> ListFile {
        ListFile {
            name: self.file.to_string(),
            url: format!(
                "https://github.com/ggml-org/llama.cpp/releases/download/{LLAMA_TAG}/{}",
                self.file
            ),
            size: self.size,
            sha256: self.sha256.to_string(),
        }
    }

    pub(super) fn name(&self) -> String {
        format!("llama.cpp {LLAMA_TAG} {}", self.short)
    }
}

/// `tar.exe` aus dem Systemordner von Windows (entpackt auch ZIP).
pub(super) fn tar() -> PathBuf {
    std::env::var_os("SystemRoot")
        .map_or_else(|| PathBuf::from(r"C:\Windows"), PathBuf::from)
        .join("System32")
        .join("tar.exe")
}

fn sibling(dir: &Path, suffix: &str) -> PathBuf {
    let mut name: OsString = dir.as_os_str().to_owned();
    name.push(suffix);
    PathBuf::from(name)
}

/// Entpackt `zip` nach `<dir>.neu` und ersetzt dann `dir`. Das ZIP ist danach immer weg, auch nach einem Fehler: der
/// nächste Klick lädt neu, statt am selben Archiv wieder zu scheitern. Scheitert etwas, bleibt `dir` unverändert.
pub(super) fn install(runner: Runner, zip: &Path, dir: &Path) -> Result<(), String> {
    let staging = sibling(dir, ".neu");
    let _ = fs::remove_dir_all(&staging);
    let result = fs::create_dir_all(&staging)
        .map_err(|e| format!("Ordner nicht angelegt: {e}"))
        .and_then(|()| unpack(runner, zip, &staging))
        .and_then(|()| found(&staging))
        .and_then(|from| replace(&from, dir));
    let _ = fs::remove_dir_all(&staging);
    let _ = fs::remove_file(zip);
    result
}

fn unpack(runner: Runner, zip: &Path, staging: &Path) -> Result<(), String> {
    let args = [
        "-xf".to_string(),
        zip.display().to_string(),
        "-C".to_string(),
        staging.display().to_string(),
    ];
    runner(&tar(), &args, UNPACK_TIMEOUT)
        .map(|_| ())
        .map_err(|e| format!("nicht entpackt: {e}"))
}

/// Ordner mit dem Programm der Laufzeit: oben im Archiv oder in genau einem Unterordner.
fn found(staging: &Path) -> Result<PathBuf, String> {
    if staging.join(EXE).is_file() {
        return Ok(staging.to_path_buf());
    }
    let dirs: Vec<PathBuf> = fs::read_dir(staging)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        .collect();
    match dirs.as_slice() {
        [one] if one.join(EXE).is_file() => Ok(one.clone()),
        _ => Err(format!("{EXE} fehlt im Archiv")),
    }
}

/// Ersetzt `dir` durch `from`; der alte Ordner wird erst gelöscht, wenn der neue liegt.
fn replace(from: &Path, dir: &Path) -> Result<(), String> {
    let old = sibling(dir, ".alt");
    let _ = fs::remove_dir_all(&old);
    let had = dir.exists();
    // Ein Virenscanner hält frisch entpackte Ordner kurz offen (B-1324): kurze Sperren werden wiederholt.
    let log = Logger::discard();
    let rename = |a: &Path, b: &Path| fslock::retry(&b.display().to_string(), &log, || fs::rename(a, b));
    if had {
        rename(dir, &old).map_err(|e| format!("alte Laufzeit nicht verschoben (läuft sie noch?): {e}"))?;
    }
    if let Err(e) = rename(from, dir) {
        if had {
            let _ = rename(&old, dir);
        }
        return Err(format!("nicht installiert: {e}"));
    }
    let _ = fs::remove_dir_all(&old);
    Ok(())
}
