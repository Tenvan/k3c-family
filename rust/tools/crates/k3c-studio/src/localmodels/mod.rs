//! Lokale Modelle der Einstellungsseite (B-1297): installierte Modelle, Standard für Assets, Löschen, Hinzufügen,
//! Ordner öffnen und Testlauf. Alles unter `models/` (nicht eingecheckt); Downloads in [`downloads`], die Laufzeit
//! llama.cpp in [`runtime`] (B-1308).

mod downloads;
mod folder;
mod run;
mod runtime;

use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::AtomicBool;
use std::sync::{Arc, Mutex, OnceLock, PoisonError};
use std::time::Instant;

use k3c_kit::llm::{self, Kind, Model};
use serde::{Deserialize, Serialize};

pub use downloads::{Available, LIST_FILE, ListEntry};
pub use folder::Moved;
pub use run::{Runner, real_runner};

#[cfg(test)]
mod ablage_tests;
#[cfg(test)]
mod folder_tests;
#[cfg(test)]
mod runtime_tests;
#[cfg(test)]
mod tests;

const SETTINGS: &str = "models/studio.json";
const EXE: &str = "llama-completion.exe";
const NO_RUNTIME: &str = "llama.cpp fehlt: unter Einstellungen › Lokale Modelle laden oder K3C_LLAMA_DIR setzen";

/// Ein installiertes Modell, wie es die Seite zeigt.
#[derive(Clone, Debug, Serialize)]
pub struct Installed {
    pub path: String,
    pub name: String,
    /// `text`, `vision` oder `speech`.
    pub purpose: &'static str,
    #[serde(rename = "sizeMb")]
    pub size_mb: u64,
    pub mmproj: bool,
    pub standard: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct Status {
    /// Der Modell-Ordner (B-1309): gewählt oder `models/` im Repo.
    #[serde(rename = "modelsDir")]
    pub models_dir: String,
    /// Warum `models/ordner.json` nicht gilt, sonst leer.
    #[serde(rename = "modelsDirError")]
    pub models_dir_error: String,
    /// Woher der Modell-Ordner kommt (B-1310): Einstellung, `LOCAL_AI_HOME` oder Standard im Repo.
    #[serde(rename = "modelsFrom")]
    pub models_from: &'static str,
    /// Der Modell-Ordner ist die gemeinsame Ablage `%LOCAL_AI_HOME%\models` (auch per Einstellung): ein Wechsel stellt
    /// dann nur um und verschiebt nichts.
    #[serde(rename = "modelsShared")]
    pub models_shared: bool,
    pub runtime: bool,
    #[serde(rename = "runtimeDir")]
    pub runtime_dir: String,
    /// Woher der Laufzeit-Ordner kommt: Einstellung, `K3C_LLAMA_DIR`, `LOCAL_AI_HOME` oder Standard im Repo.
    #[serde(rename = "runtimeFrom")]
    pub runtime_from: &'static str,
    /// Hinweise auf die alte Ablage und fremde Versionen (B-1310/AC-05), sonst leer.
    pub notes: Vec<String>,
    pub gpu: String,
    #[serde(rename = "freeMb")]
    pub free_mb: u64,
    pub installed: Vec<Installed>,
    pub available: Vec<Available>,
    /// Varianten von llama.cpp zum Laden (B-1308).
    pub runtimes: Vec<Available>,
    /// Fehler der Download-Liste, sonst leer.
    pub message: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct TestRun {
    pub model: String,
    pub text: String,
    pub seconds: f64,
}

#[derive(Default, Serialize, Deserialize)]
struct Settings {
    standard: String,
}

/// Zustand der Seite: Repo-Wurzel, laufende Downloads und die Programm-Aufrufe (in Tests eine Attrappe).
pub struct Models {
    root: PathBuf,
    env: llm::Env,
    runner: Runner,
    fetcher: downloads::Fetcher,
    gpu: OnceLock<String>,
    jobs: Arc<Mutex<BTreeMap<String, downloads::Job>>>,
    /// Ein Ordnerwechsel läuft (B-1309): sperrt Downloads und einen zweiten Wechsel.
    moving: AtomicBool,
}

fn purpose(kind: Kind) -> &'static str {
    match kind {
        Kind::Text => "text",
        Kind::Vision => "vision",
        Kind::Speech => "speech",
    }
}

impl Models {
    /// `env` ist die Ablage (`LOCAL_AI_HOME`, `K3C_LLAMA_DIR`), in Tests ohne Prozess-Umgebung.
    pub fn new(root: PathBuf, env: llm::Env, runner: Runner) -> Models {
        Models {
            root,
            env,
            runner,
            fetcher: downloads::real_fetcher,
            gpu: OnceLock::new(),
            jobs: Arc::default(),
            moving: AtomicBool::new(false),
        }
    }

    /// Anderer Download (Tests).
    #[cfg(test)]
    fn with_fetcher(mut self, fetcher: downloads::Fetcher) -> Models {
        self.fetcher = fetcher;
        self
    }

    /// Programm der Laufzeit, `None`, wenn es fehlt.
    pub fn runtime(&self, exe: &str) -> Option<PathBuf> {
        llm::runtime(&self.root, &self.env, exe)
    }

    pub fn status(&self) -> Status {
        let runtime = llm::runtime(&self.root, &self.env, EXE);
        let standard = self.standard().map(|m| m.path);
        let installed = llm::list(&self.root, &self.env)
            .into_iter()
            .map(|m| Installed {
                standard: standard.as_deref() == Some(m.path.as_str()),
                purpose: purpose(m.kind),
                size_mb: m.bytes >> 20,
                mmproj: m.mmproj.is_some(),
                path: m.path,
                name: m.name,
            })
            .collect();
        let (available, message) = self.available();
        let gpu = runtime.as_deref().map_or_else(String::new, |exe| {
            self.gpu.get_or_init(|| run::gpu(self.runner, exe)).clone()
        });
        let models = llm::models_at(&self.root, &self.env);
        let runtime_from = if self.env.llama.trim().is_empty() {
            llm::runtimes_at(&self.root, &self.env).source
        } else {
            llm::Source::Variable
        };
        Status {
            models_dir: models.dir.display().to_string(),
            models_dir_error: llm::folder_problem(&self.root).unwrap_or_default(),
            models_from: models.source.label(),
            models_shared: self.shared(&models.dir),
            runtime: runtime.is_some(),
            runtime_dir: llm::runtime_dir(&self.root, &self.env).display().to_string(),
            runtime_from: runtime_from.label(),
            notes: llm::legacy(&self.root, &self.env),
            gpu,
            free_mb: run::free_bytes(&self.root) >> 20,
            installed,
            available,
            runtimes: self.runtimes(),
            message,
        }
    }

    /// Ist `dir` die gemeinsame Ablage `%LOCAL_AI_HOME%\models`?
    fn shared(&self, dir: &Path) -> bool {
        let same = |a: &Path, b: &Path| {
            fs::canonicalize(a)
                .ok()
                .zip(fs::canonicalize(b).ok())
                .is_some_and(|(a, b)| a == b)
        };
        self.env.home.as_deref().is_some_and(|h| same(&h.join("models"), dir))
    }

    /// Das gewählte Modell für Assets; ohne (gültige) Wahl das erste, das Text schreiben kann.
    pub fn standard(&self) -> Option<Model> {
        let chosen = fs::read_to_string(llm::under(&self.root, SETTINGS))
            .ok()
            .and_then(|text| serde_json::from_str::<Settings>(&text).ok())
            .unwrap_or_default()
            .standard;
        let mut all: Vec<Model> = llm::list(&self.root, &self.env)
            .into_iter()
            .filter(|m| m.kind != Kind::Speech)
            .collect();
        let at = all.iter().position(|m| m.path == chosen).unwrap_or(0);
        (at < all.len()).then(|| all.swap_remove(at))
    }

    /// Nur ein gelistetes Modell: so bleiben Wahl und Löschen unter `models/`.
    fn find(&self, path: &str) -> Result<Model, String> {
        llm::list(&self.root, &self.env)
            .into_iter()
            .find(|m| m.path == path)
            .ok_or_else(|| format!("kein Modell unter models/: {path}"))
    }

    pub fn set_standard(&self, path: &str) -> Result<(), String> {
        if self.find(path)?.kind == Kind::Speech {
            return Err("Spracherkennung kann keine Assets ändern".to_string());
        }
        let settings = Settings {
            standard: path.to_string(),
        };
        let text = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
        fs::write(llm::under(&self.root, SETTINGS), text).map_err(|e| format!("Wahl nicht gespeichert: {e}"))
    }

    /// Löscht das Modell und seine mmproj-Datei, wenn kein anderes Modell sie nutzt.
    pub fn delete(&self, path: &str, confirm: bool) -> Result<(), String> {
        let model = self.find(path)?;
        if !confirm {
            return Err("Löschen nicht bestätigt".to_string());
        }
        fs::remove_file(&model.file).map_err(|e| format!("nicht gelöscht: {e}"))?;
        if let Some(mmproj) = model.mmproj
            && !llm::list(&self.root, &self.env)
                .iter()
                .any(|m| m.mmproj.as_ref() == Some(&mmproj))
        {
            fs::remove_file(&mmproj).map_err(|e| format!("mmproj nicht gelöscht: {e}"))?;
        }
        Ok(())
    }

    /// Kopiert eine vorhandene `.gguf`-Datei in einen eigenen Ordner je Modell (B-1310), benannt nach dem Namen ohne
    /// Quantisierung: `text/<name>/`, mit mmproj-Datei `vision/<name>/` (die mmproj zieht ihr Modell aus `text/` mit).
    pub fn add(&self, source: &str) -> Result<String, String> {
        let source = Path::new(source.trim().trim_matches('"'));
        let name = source
            .file_name()
            .and_then(|n| n.to_str())
            .filter(|n| n.to_ascii_lowercase().ends_with(".gguf"))
            .ok_or("nur .gguf-Dateien")?;
        if !source.is_file() {
            return Err(format!("Datei nicht gefunden: {}", source.display()));
        }
        let base = base_name(name);
        if base.is_empty() || base.starts_with('.') {
            return Err(format!("kein Modellname in {name}"));
        }
        let models = llm::models_root(&self.root, &self.env);
        let (text, vision) = (models.join("text").join(base), models.join("vision").join(base));
        let projector = name.starts_with("mmproj");
        let art = if projector || has_projector(&vision) {
            "vision"
        } else {
            "text"
        };
        if text.join(name).exists() || vision.join(name).exists() {
            return Err(format!("{name} gibt es schon"));
        }
        let dir = if art == "vision" { &vision } else { &text };
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        copy_new(source, &dir.join(name))?;
        if projector {
            for model in gguf_names(&text).iter().filter(|n| !n.starts_with("mmproj")) {
                fs::rename(text.join(model), vision.join(model)).map_err(|e| e.to_string())?;
            }
            let _ = fs::remove_dir(&text);
        }
        Ok(format!("models/{art}/{base}/{name}"))
    }

    pub fn open_folder(&self) -> Result<(), String> {
        let dir = llm::models_root(&self.root, &self.env);
        fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        run::open_folder(self.runner, &dir)
    }

    /// Lässt das Standardmodell ein paar Wörter schreiben.
    pub fn test(&self) -> Result<TestRun, String> {
        let exe = llm::runtime(&self.root, &self.env, EXE).ok_or(NO_RUNTIME)?;
        let model = self.standard().ok_or("kein Textmodell installiert")?;
        let start = Instant::now();
        let text = run::complete(self.runner, &exe, &model.file)?;
        Ok(TestRun {
            model: model.name,
            text,
            seconds: start.elapsed().as_secs_f64(),
        })
    }

    fn jobs(&self) -> std::sync::MutexGuard<'_, BTreeMap<String, downloads::Job>> {
        self.jobs.lock().unwrap_or_else(PoisonError::into_inner)
    }
}

/// Name eines Modells ohne `mmproj-`, Quantisierung und Endung: `mmproj-c-Q8_0.gguf` und `c-Q4_0.gguf` → `c`.
fn base_name(name: &str) -> &str {
    let stem = &name[..name.len() - ".gguf".len()];
    let stem = stem.strip_prefix("mmproj-").unwrap_or(stem);
    let quant = |tail: &str| {
        let t = tail.to_ascii_lowercase();
        let mut chars = t.chars();
        matches!(t.as_str(), "f16" | "f32" | "bf16")
            || (chars.next() == Some('q') && chars.next().is_some_and(|c| c.is_ascii_digit()))
    };
    match stem.rsplit_once('-') {
        Some((head, tail)) if !head.is_empty() && quant(tail) => head,
        _ => stem,
    }
}

fn gguf_names(dir: &Path) -> Vec<String> {
    fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| e.file_name().into_string().ok())
        .filter(|n| n.ends_with(".gguf"))
        .collect()
}

fn has_projector(dir: &Path) -> bool {
    gguf_names(dir).iter().any(|n| n.starts_with("mmproj"))
}

/// Kopiert über `<ziel>.copy` (exklusiv angelegt: nie zwei Kopien in dieselbe Datei) und benennt dann um.
fn copy_new(source: &Path, dest: &Path) -> Result<(), String> {
    let mut name = dest.as_os_str().to_owned();
    name.push(".copy");
    let part = PathBuf::from(name);
    let mut to = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&part)
        .map_err(|e| format!("Kopie läuft schon oder ist liegen geblieben ({}): {e}", part.display()))?;
    let result = fs::File::open(source).and_then(|mut from| std::io::copy(&mut from, &mut to));
    drop(to);
    result.and_then(|_| fs::rename(&part, dest)).map_err(|e| {
        let _ = fs::remove_file(&part);
        format!("nicht kopiert: {e}")
    })
}
