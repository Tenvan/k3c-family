//! Downloads aus der eingecheckten Liste `local-models.json` (B-1297) und der Laufzeit llama.cpp (B-1308, Ids aus
//! [`runtime::VARIANTS`]): je Eintrag ein Hintergrund-Lauf mit Fortschritt, Anhalten, Fortsetzen und Abbrechen. Ein
//! Download startet nur auf Klick.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

use k3c_assetkit::model_download::{ModelSource, Outcome, Progress, download_model, part_path};
use k3c_assetkit::net;
use k3c_kit::llm;
use serde::{Deserialize, Serialize};

use super::{EXE, Models, run, runtime};

/// Die geprüfte Liste unter der Repo-Wurzel.
pub const LIST_FILE: &str = "rust/tools/crates/k3c-studio/local-models.json";

#[derive(Clone, Debug, Deserialize)]
pub struct ListFile {
    pub name: String,
    pub url: String,
    pub size: u64,
    pub sha256: String,
}

#[derive(Clone, Debug, Deserialize)]
pub struct ListEntry {
    pub id: String,
    pub name: String,
    /// Wofür das Modell taugt, als Text der Seite.
    pub purpose: String,
    pub license: String,
    /// `text` oder `vision`.
    pub folder: String,
    pub files: Vec<ListFile>,
}

#[derive(Clone, Debug, Default, Serialize)]
pub struct Available {
    pub id: String,
    pub name: String,
    pub purpose: String,
    pub license: String,
    #[serde(rename = "sizeMb")]
    pub size_mb: u64,
    /// `idle`, `running`, `paused`, `done` oder `error`.
    pub state: &'static str,
    #[serde(rename = "doneMb")]
    pub done_mb: u64,
    pub error: String,
}

/// Ein Download; `state` und `error` setzt sein Thread am Ende.
pub(super) struct Job {
    progress: Arc<Progress>,
    cancel: Arc<AtomicBool>,
    state: &'static str,
    error: String,
}

/// Lädt eine Datei nach `dest` (fortsetzbar); in Tests eine Attrappe.
pub(super) type Fetcher = fn(file: &ListFile, dest: &Path, progress: &Progress) -> Result<Outcome, String>;

/// Fertig geladene Dateien warten als `<name>.neu`, bis alle Dateien des Eintrags geprüft sind. So zeigt die Seite nie
/// ein halbes Modell, und Abbrechen verwirft nur, was dieser Download angelegt hat.
fn staged(dest: &Path) -> PathBuf {
    let mut name = dest.as_os_str().to_owned();
    name.push(".neu");
    PathBuf::from(name)
}

fn discard(files: &[(PathBuf, ListFile)]) {
    for (dest, _) in files {
        let _ = fs::remove_file(part_path(&staged(dest)));
        let _ = fs::remove_file(staged(dest));
    }
}

/// Bytes, die von einer Datei schon da sind.
fn on_disk(dest: &Path) -> u64 {
    [dest.to_path_buf(), staged(dest), part_path(&staged(dest))]
        .iter()
        .find_map(|p| fs::metadata(p).ok())
        .map_or(0, |m| m.len())
}

/// Dateinamen ohne Ordner, damit nichts außerhalb von `models/` entsteht.
fn plain(name: &str) -> bool {
    !name.is_empty() && !name.contains(['/', '\\', ':']) && !name.starts_with('.')
}

/// Das Hugging-Face-Repo einer Adresse `https://huggingface.co/<org>/<repo>/resolve/…`, sonst `None`.
fn hf_repo(url: &str) -> Option<&str> {
    let rest = url.strip_prefix("https://huggingface.co/")?;
    let mut parts = rest.split('/');
    let (_org, repo) = (parts.next()?, parts.next()?);
    (parts.next() == Some("resolve") && plain(repo)).then_some(repo)
}

/// Ordner des Eintrags unter `<Art>\` (B-1310): das Hugging-Face-Repo seiner Dateien, ohne eines die Id.
fn repo_dir(entry: &ListEntry) -> &str {
    entry.files.first().and_then(|f| hf_repo(&f.url)).unwrap_or(&entry.id)
}

fn check(entry: &ListEntry) -> Result<(), String> {
    let folder = matches!(entry.folder.as_str(), "text" | "vision") && plain(repo_dir(entry));
    let files = !entry.files.is_empty() && entry.files.iter().all(|f| plain(&f.name) && f.name.ends_with(".gguf"));
    if !(folder && files) {
        return Err(format!("Eintrag {}: Ordner oder Dateiname ungültig", entry.id));
    }
    let first = hf_repo(&entry.files[0].url);
    if entry.files.iter().any(|f| hf_repo(&f.url) != first) {
        return Err(format!(
            "Eintrag {}: alle Dateien müssen aus einem Hugging-Face-Repo kommen",
            entry.id
        ));
    }
    Ok(())
}

impl Models {
    fn entries(&self) -> Result<Vec<ListEntry>, String> {
        let path = llm::under(&self.root, LIST_FILE);
        let Ok(text) = fs::read_to_string(path) else {
            return Ok(Vec::new());
        };
        let entries: Vec<ListEntry> = serde_json::from_str(&text).map_err(|e| format!("{LIST_FILE}: {e}"))?;
        entries.iter().try_for_each(check)?;
        Ok(entries)
    }

    /// `<models>\<Art>\<HF-Repo>\<Datei>` (B-1310): Projektor und Modell liegen im selben Ordner.
    fn dest(&self, entry: &ListEntry, file: &ListFile) -> PathBuf {
        llm::models_root(&self.root, &self.env)
            .join(&entry.folder)
            .join(repo_dir(entry))
            .join(&file.name)
    }

    pub(super) fn available(&self) -> (Vec<Available>, String) {
        let entries = match self.entries() {
            Ok(entries) => entries,
            Err(message) => return (Vec::new(), message),
        };
        let jobs = self.jobs();
        let list = entries
            .iter()
            .map(|entry| {
                let size: u64 = entry.files.iter().map(|f| f.size).sum();
                let loaded: u64 = entry.files.iter().map(|f| on_disk(&self.dest(entry, f))).sum();
                let complete = entry.files.iter().all(|f| self.dest(entry, f).is_file());
                let job = jobs.get(&entry.id);
                let state = match job.map(|j| j.state) {
                    _ if complete => "done",
                    Some(state) => state,
                    None if loaded > 0 => "paused",
                    None => "idle",
                };
                Available {
                    id: entry.id.clone(),
                    name: entry.name.clone(),
                    purpose: entry.purpose.clone(),
                    license: entry.license.clone(),
                    size_mb: size >> 20,
                    state,
                    done_mb: loaded >> 20,
                    error: job.map(|j| j.error.clone()).unwrap_or_default(),
                }
            })
            .collect();
        (list, String::new())
    }

    /// Die Varianten von llama.cpp; „done“, solange ihr Ordner das Programm hat (mit `K3C_LLAMA_DIR`: solange es dort
    /// liegt) und kein Download läuft.
    pub(super) fn runtimes(&self) -> Vec<Available> {
        let own = !self.env.llama.trim().is_empty() && llm::runtime(&self.root, &self.env, EXE).is_some();
        let jobs = self.jobs();
        runtime::VARIANTS
            .iter()
            .map(|v| {
                let job = jobs.get(v.id);
                let loaded = on_disk(&self.runtime_zip(v));
                let installed = own || llm::llama_dir(&self.root, &self.env, v.dir).join(EXE).is_file();
                let state = match job.map(|j| j.state) {
                    None if installed => "done",
                    Some(state) => state,
                    None if loaded > 0 => "paused",
                    None => "idle",
                };
                Available {
                    id: v.id.to_string(),
                    name: v.name(),
                    purpose: v.label.to_string(),
                    license: "MIT".to_string(),
                    size_mb: v.size >> 20,
                    state,
                    done_mb: loaded >> 20,
                    error: job.map(|j| j.error.clone()).unwrap_or_default(),
                }
            })
            .collect()
    }

    /// Läuft gerade ein Download?
    pub(super) fn busy(&self) -> bool {
        self.jobs().values().any(|j| j.state == "running")
    }

    /// Das Archiv wartet neben den Versionen unter `runtimes\llama.cpp\`, bis es entpackt ist.
    fn runtime_zip(&self, variant: &runtime::Variant) -> PathBuf {
        llm::runtimes_at(&self.root, &self.env)
            .dir
            .join(llm::LLAMA_DIR)
            .join(variant.file)
    }

    /// Zielordner einer Variante (`runtimes\llama.cpp\<tag>-<variante>`); mit eigenem `K3C_LLAMA_DIR` installiert das
    /// Studio nichts.
    fn runtime_target(&self, variant: &runtime::Variant) -> Result<PathBuf, String> {
        if self.env.llama.trim().is_empty() {
            Ok(llm::llama_dir(&self.root, &self.env, variant.dir))
        } else {
            Err(format!(
                "{} ist gesetzt: llama.cpp dort selbst entpacken",
                llm::RUNTIME_ENV
            ))
        }
    }

    fn entry(&self, id: &str) -> Result<ListEntry, String> {
        self.entries()?
            .into_iter()
            .find(|e| e.id == id)
            .ok_or_else(|| format!("nicht in der Liste: {id}"))
    }

    fn files(&self, id: &str) -> Result<Vec<(PathBuf, ListFile)>, String> {
        if let Some(variant) = runtime::variant(id) {
            return Ok(vec![(self.runtime_zip(variant), variant.list_file())]);
        }
        let entry = self.entry(id)?;
        Ok(entry.files.iter().map(|f| (self.dest(&entry, f), f.clone())).collect())
    }

    /// Startet oder setzt den Download fort; bei llama.cpp entpackt der Lauf danach in den Laufzeit-Ordner.
    pub fn download(&self, id: &str) -> Result<(), String> {
        if self.moving.load(Ordering::SeqCst) {
            return Err("der Modell-Ordner wird gerade gewechselt".to_string());
        }
        let files = self.files(id)?;
        let target = runtime::variant(id).map(|v| self.runtime_target(v)).transpose()?;
        let missing: u64 = files.iter().map(|(dest, f)| f.size.saturating_sub(on_disk(dest))).sum();
        // Platz auf dem Laufwerk des Ziels (die Ablage liegt oft nicht beim Repo, B-1310).
        let at = files
            .first()
            .and_then(|(dest, _)| dest.ancestors().find(|a| a.is_dir()));
        if missing > run::free_bytes(at.unwrap_or(&self.root)) {
            return Err("zu wenig freier Platz".to_string());
        }
        let (progress, cancel) = (Arc::new(Progress::default()), Arc::new(AtomicBool::new(false)));
        {
            let mut jobs = self.jobs();
            if jobs.get(id).is_some_and(|j| j.state == "running") {
                return Ok(());
            }
            // Jede Variante entpackt in ihren eigenen Ordner (B-1310): beide dürfen zugleich laden.
            let job = Job {
                progress: Arc::clone(&progress),
                cancel: Arc::clone(&cancel),
                state: "running",
                error: String::new(),
            };
            jobs.insert(id.to_string(), job);
        }
        let (jobs, fetcher, runner) = (Arc::clone(&self.jobs), self.fetcher, self.runner);
        let id = id.to_string();
        std::thread::spawn(move || {
            let mut result = fetch_all(fetcher, &files, &progress);
            let mut rest = files.as_slice();
            if let (Some(dir), Ok(Outcome::Done), [(zip, _)]) = (&target, &result, files.as_slice())
                && !cancel.load(Ordering::Relaxed)
            {
                // Das ZIP ist danach weg (entpackt oder verworfen): nichts mehr umzubenennen.
                result = runtime::install(runner, &staged(zip), dir).map(|()| Outcome::Done);
                rest = &[];
            }
            // Abbrechen, Umbenennen und Aufräumen unter einem Schloss: kein Abbruch geht zwischen ihnen verloren.
            let mut jobs = jobs.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
            finish(&mut jobs, &id, rest, cancel.load(Ordering::Relaxed), result);
        });
        Ok(())
    }

    pub fn pause(&self, id: &str) {
        if let Some(job) = self.jobs().get(id) {
            job.progress.stop.store(true, Ordering::Relaxed);
        }
    }

    /// Bricht ab und verwirft alles, was der Download angelegt hat.
    pub fn cancel(&self, id: &str) -> Result<(), String> {
        let files = self.files(id)?;
        let mut jobs = self.jobs();
        if let Some(job) = jobs.get(id).filter(|j| j.state == "running") {
            job.cancel.store(true, Ordering::Relaxed);
            job.progress.stop.store(true, Ordering::Relaxed);
        } else {
            jobs.remove(id);
            discard(&files);
        }
        Ok(())
    }
}

/// Ende eines Laufs: abgebrochen verwerfen, fertig installieren, sonst Stand merken. Ein fertiger Job verschwindet,
/// „done“ ergibt sich aus den Dateien (nach dem Löschen ist der Eintrag wieder frei).
fn finish(
    jobs: &mut std::collections::BTreeMap<String, Job>,
    id: &str,
    files: &[(PathBuf, ListFile)],
    cancelled: bool,
    result: Result<Outcome, String>,
) {
    if cancelled {
        discard(files);
        jobs.remove(id);
        return;
    }
    let result = result.and_then(|outcome| {
        if outcome == Outcome::Done {
            for (dest, _) in files.iter().filter(|(dest, _)| !dest.is_file()) {
                fs::rename(staged(dest), dest).map_err(|e| format!("nicht installiert: {e}"))?;
            }
        }
        Ok(outcome)
    });
    let Some(job) = jobs.get_mut(id) else { return };
    match result {
        Ok(Outcome::Done) => {
            jobs.remove(id);
        }
        Ok(Outcome::Stopped) => job.state = "paused",
        Err(error) => (job.state, job.error) = ("error", error),
    }
}

fn fetch_all(fetcher: Fetcher, files: &[(PathBuf, ListFile)], progress: &Progress) -> Result<Outcome, String> {
    for (dest, file) in files {
        if dest.is_file() || staged(dest).is_file() {
            continue;
        }
        if let Some(dir) = dest.parent() {
            fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        }
        if fetcher(file, &staged(dest), progress)? == Outcome::Stopped {
            return Ok(Outcome::Stopped);
        }
    }
    Ok(Outcome::Done)
}

pub(super) fn real_fetcher(file: &ListFile, dest: &Path, progress: &Progress) -> Result<Outcome, String> {
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|e| e.to_string())?;
    let client = net::client().map_err(|e| e.to_string())?;
    let source = ModelSource {
        url: &file.url,
        size: file.size,
        sha256: &file.sha256,
    };
    let free = dest.parent().map_or(u64::MAX, run::free_bytes);
    runtime
        .block_on(download_model(&client, &source, dest, free, progress))
        .map_err(|e| e.to_string())
}
