//! Lokale Modelle (llama.cpp) für Studio und Workbench (B-1297): wo die Laufzeit liegt und welche Modelldateien es
//! gibt. Die Ablage folgt `local-ai.md` (B-1310, [`place`]): Modelle unter `<models>\{text,vision}\<HF-Repo>\*.gguf`
//! und `<models>\whisper\ggml-*.bin`, Laufzeiten unter `<runtimes>\llama.cpp\<tag>-<variante>\`. Pfade wie
//! `models/vision/<repo>/x.gguf` sind logisch: sie liegen im Modell-Ordner, nicht unbedingt im Repo.

mod legacy;
mod place;

use std::path::{Path, PathBuf};
use std::sync::LazyLock;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use regex::Regex;
use tokio::io::{AsyncRead, AsyncReadExt};

use crate::proc::Cmd;

pub use legacy::legacy;
pub use place::{
    Env, FOLDER_FILE, HOME_ENV, LLAMA_DIR, LLAMA_TAG, LLAMA_VARIANTS, RUNTIMES_DIR, Root, Source, chosen_dir,
    chosen_runtimes, folder_problem, llama_dir, models_at, models_root, resolve, runtime, runtime_dir, runtimes_at,
};

#[cfg(test)]
mod place_tests;
#[cfg(test)]
mod tests;

/// Ordner, in dem die Programme von llama.cpp direkt liegen; überschreibt die Ablage.
pub const RUNTIME_ENV: &str = "K3C_LLAMA_DIR";
/// Ordner der Modelle unter der Repo-Wurzel (Standard) und Anfang der logischen Pfade.
pub const MODELS_DIR: &str = "models";

static QUANT: LazyLock<Option<Regex>> = LazyLock::new(|| Regex::new(r"(?i)-(q[0-9].*|f16|f32|bf16)\.gguf$").ok());

/// Wofür ein Modell taugt: `*.gguf` mit mmproj-Datei versteht Bilder, `ggml-*.bin` ist Spracherkennung.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Text,
    Vision,
    Speech,
}

/// Eine Modelldatei; `path` ist der logische Pfad `models/…` mit `/`.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Model {
    pub path: String,
    pub name: String,
    pub bytes: u64,
    pub kind: Kind,
    pub file: PathBuf,
    pub mmproj: Option<PathBuf>,
}

/// `<root>/a/b` aus `a/b`, mit den Trennern des Systems.
pub fn under(root: &Path, relative: &str) -> PathBuf {
    relative
        .split('/')
        .fold(root.to_path_buf(), |path, part| path.join(part))
}

fn names(dir: &Path, want_dir: bool) -> Vec<String> {
    let mut names: Vec<String> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter(|e| e.file_type().is_ok_and(|t| t.is_dir() == want_dir))
        .filter_map(|e| e.file_name().into_string().ok())
        .collect();
    names.sort();
    names
}

/// Dateinamen eines Ordners, sortiert; ohne Ordner leer.
fn file_names(dir: &Path) -> Vec<String> {
    names(dir, false)
}

/// Unterordner eines Ordners, sortiert; ohne Ordner leer.
fn dir_names(dir: &Path) -> Vec<String> {
    names(dir, true)
}

fn model(dir: &Path, rel_dir: &str, name: &str, kind: Kind, mmproj: Option<PathBuf>) -> Option<Model> {
    let file = dir.join(name);
    let meta = std::fs::metadata(&file).ok().filter(std::fs::Metadata::is_file)?;
    Some(Model {
        path: format!("{rel_dir}/{name}"),
        name: name.to_string(),
        bytes: meta.len(),
        kind,
        file,
        mmproj,
    })
}

/// Gehört die Datei `mmproj-…` zum Modell `model`? Gleicher Name ohne Quantisierung.
pub fn projects(projector: &str, model: &str) -> bool {
    let base = QUANT
        .as_ref()
        .map_or_else(|| model.into(), |re| re.replace_all(model, ""));
    let prefix = format!("mmproj-{base}");
    projector
        .strip_prefix(&prefix)
        .is_some_and(|rest| rest.ends_with(".gguf"))
}

/// `*.gguf` eines Ordners ohne `mmproj-*`, mit der passenden mmproj-Datei. Im Repo-Ordner (`own`) gehört ein
/// Projektor ohne passenden Namen zu jedem Modell des Ordners (`mmproj-model-f16.gguf`); flach nur über den Namen.
fn gguf(dir: &Path, rel_dir: &str, own: bool) -> Vec<Model> {
    let names = file_names(dir);
    let gguf: Vec<&String> = names.iter().filter(|n| n.ends_with(".gguf")).collect();
    let any = gguf.iter().find(|n| n.starts_with("mmproj")).filter(|_| own);
    let projector = |name: &str| gguf.iter().find(|n| projects(n, name)).or(any).map(|n| dir.join(n));
    gguf.iter()
        .filter(|n| !n.starts_with("mmproj"))
        .filter_map(|name| {
            let mmproj = projector(name);
            let kind = if mmproj.is_some() { Kind::Vision } else { Kind::Text };
            model(dir, rel_dir, name, kind, mmproj)
        })
        .collect()
}

/// Alle Modelle: je Art (`vision`, `text`) die flachen Dateien der alten Ablage und die Repo-Ordner, dann
/// Spracherkennung aus `whisper/` und (alt) direkt aus dem Modell-Ordner.
pub fn list(root: &Path, env: &Env) -> Vec<Model> {
    let models = models_root(root, env);
    let mut out = Vec::new();
    for art in ["vision", "text"] {
        let (dir, rel) = (models.join(art), format!("{MODELS_DIR}/{art}"));
        out.extend(gguf(&dir, &rel, false));
        for repo in dir_names(&dir).iter().filter(|r| r.as_str() != "llama") {
            out.extend(gguf(&dir.join(repo), &format!("{rel}/{repo}"), true));
        }
    }
    let whisper = models.join("whisper");
    for (dir, rel) in [(whisper.as_path(), "models/whisper"), (models.as_path(), MODELS_DIR)] {
        out.extend(
            file_names(dir)
                .iter()
                .filter(|n| legacy::is_whisper(n))
                .filter_map(|name| model(dir, rel, name, Kind::Speech, None)),
        );
    }
    out
}

async fn read_all(pipe: Option<impl AsyncRead + Unpin>) -> String {
    let mut out = Vec::new();
    if let Some(mut pipe) = pipe {
        let _ = pipe.read_to_end(&mut out).await;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Ein Lauf eines Programms der Laufzeit ohne Shell und ohne Fenster: höchstens `timeout`, im Job-Objekt (endet auch
/// mit dem Werkzeug). Liefert die Standardausgabe, bei Fehlern die letzten Zeilen der Fehlerausgabe.
pub fn run(exe: &Path, args: &[String], timeout: Duration) -> Result<String, String> {
    run_stoppbar(exe, args, timeout, &AtomicBool::new(false))
}

/// Wartet, bis `stop` gesetzt ist.
async fn gestoppt(stop: &AtomicBool) {
    while !stop.load(Ordering::Relaxed) {
        tokio::time::sleep(Duration::from_millis(100)).await;
    }
}

/// [`run`], das sich über `stop` abbrechen lässt; der Prozess endet dann.
pub fn run_stoppbar(exe: &Path, args: &[String], timeout: Duration, stop: &AtomicBool) -> Result<String, String> {
    run_stoppbar_in(exe, args, timeout, stop, None)
}

/// [`run_stoppbar`] mit Arbeitsverzeichnis `cwd` (sonst das des Aufrufers).
pub fn run_stoppbar_in(
    exe: &Path,
    args: &[String],
    timeout: Duration,
    stop: &AtomicBool,
    cwd: Option<&Path>,
) -> Result<String, String> {
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|e| e.to_string())?;
    runtime.block_on(async {
        let mut all = vec![exe.as_os_str().to_owned()];
        all.extend(args.iter().map(Into::into));
        let mut cmd = Cmd::new(&all);
        cmd.command_mut()
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::piped());
        if let Some(dir) = cwd {
            cmd.command_mut().current_dir(dir);
        }
        let mut child = cmd.start().map_err(|e| format!("Start fehlgeschlagen: {e}"))?;
        let stdout = child.child_mut().stdout.take();
        let stderr = child.child_mut().stderr.take();
        let kill = child.kill_handle();
        let all = async { tokio::join!(child.wait(), read_all(stdout), read_all(stderr)) };
        let ergebnis = tokio::select! {
            ergebnis = tokio::time::timeout(timeout, all) => ergebnis,
            () = gestoppt(stop) => {
                let _ = kill.kill();
                return Err("abgebrochen".to_string());
            }
        };
        let Ok((status, out, err)) = ergebnis else {
            let _ = kill.kill();
            return Err(format!("keine Antwort nach {} s", timeout.as_secs()));
        };
        if status.map_err(|e| e.to_string())?.success() {
            return Ok(out);
        }
        let last: Vec<&str> = err.lines().rev().take(3).collect();
        Err(last.into_iter().rev().collect::<Vec<_>>().join(" · "))
    })
}
