//! Lokale Modelle (llama.cpp) für Studio und Workbench (B-1297): wo die Laufzeit liegt und welche Modelldateien es
//! unter `models/` gibt. `models/` ist nicht eingecheckt. Pfade wie `models/vision/x.gguf` sind logisch: sie liegen im
//! Modell-Ordner, den `models/ordner.json` nennen kann (B-1309), sonst unter `models/` im Repo.

use std::path::{Path, PathBuf};
use std::sync::LazyLock;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use regex::Regex;
use tokio::io::{AsyncRead, AsyncReadExt};

use crate::proc::Cmd;

#[cfg(test)]
mod tests;

/// Ordner mit den Programmen von llama.cpp; sonst `models/vision/llama`.
pub const RUNTIME_ENV: &str = "K3C_LLAMA_DIR";
/// Ordner der Modelle unter der Repo-Wurzel.
pub const MODELS_DIR: &str = "models";
/// Zeigt auf einen anderen Modell-Ordner (`{"dir": "D:/k3c-models"}`); liegt immer im Repo unter `models/`.
pub const FOLDER_FILE: &str = "models/ordner.json";

#[derive(serde::Deserialize)]
struct Folder {
    dir: String,
}

/// Der gewählte Modell-Ordner aus [`FOLDER_FILE`], wenn er gesetzt und absolut ist.
pub fn chosen_dir(root: &Path) -> Option<PathBuf> {
    let text = std::fs::read_to_string(under(root, FOLDER_FILE)).ok()?;
    let folder: Folder = serde_json::from_str(&text).ok()?;
    let dir = PathBuf::from(folder.dir.trim());
    dir.is_absolute().then_some(dir)
}

/// Warum [`FOLDER_FILE`] nicht gilt (unlesbar, relativ, Ordner fehlt); `None`, wenn es sie nicht gibt oder sie gilt.
pub fn folder_problem(root: &Path) -> Option<String> {
    let text = std::fs::read_to_string(under(root, FOLDER_FILE)).ok()?;
    let Ok(folder) = serde_json::from_str::<Folder>(&text) else {
        return Some(format!("{FOLDER_FILE} unlesbar, es gilt models/ im Repo"));
    };
    let dir = PathBuf::from(folder.dir.trim());
    if !dir.is_absolute() {
        return Some(format!("{FOLDER_FILE}: kein absoluter Pfad, es gilt models/ im Repo"));
    }
    (!dir.is_dir()).then(|| format!("Modell-Ordner nicht erreichbar: {}", dir.display()))
}

/// Der Modell-Ordner: gewählt oder `models/` im Repo.
pub fn models_root(root: &Path) -> PathBuf {
    chosen_dir(root).unwrap_or_else(|| under(root, MODELS_DIR))
}

/// Echter Ort eines logischen Pfads `models/…`; andere Pfade relativ zur Repo-Wurzel.
pub fn resolve(root: &Path, logical: &str) -> PathBuf {
    match logical.strip_prefix(MODELS_DIR) {
        Some("") => models_root(root),
        Some(rest) if rest.starts_with('/') => under(&models_root(root), &rest[1..]),
        _ => under(root, logical),
    }
}

static QUANT: LazyLock<Option<Regex>> = LazyLock::new(|| Regex::new(r"(?i)-(q[0-9].*|f16|f32|bf16)\.gguf$").ok());

/// Wofür ein Modell taugt: `*.gguf` mit mmproj-Datei versteht Bilder, `ggml-*.bin` ist Spracherkennung.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Text,
    Vision,
    Speech,
}

/// Eine Modelldatei; `path` ist der Pfad relativ zur Repo-Wurzel mit `/`.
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

/// Ordner der Laufzeit: Wert von [`RUNTIME_ENV`] oder `vision/llama` im Modell-Ordner.
pub fn runtime_dir(root: &Path, env: &str) -> PathBuf {
    match env.trim() {
        "" => models_root(root).join("vision").join("llama"),
        dir => PathBuf::from(dir),
    }
}

/// Programm der Laufzeit, `None`, wenn es fehlt.
pub fn runtime(root: &Path, env: &str, exe: &str) -> Option<PathBuf> {
    let path = runtime_dir(root, env).join(exe);
    path.is_file().then_some(path)
}

/// Dateinamen eines Ordners, sortiert; ohne Ordner leer.
fn file_names(dir: &Path) -> Vec<String> {
    let mut names: Vec<String> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|e| e.file_name().into_string().ok())
        .collect();
    names.sort();
    names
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

/// `*.gguf` eines Ordners ohne `mmproj-*`, mit der passenden mmproj-Datei.
fn gguf(root: &Path, rel_dir: &str) -> Vec<Model> {
    let dir = resolve(root, rel_dir);
    let names = file_names(&dir);
    let gguf: Vec<&String> = names.iter().filter(|n| n.ends_with(".gguf")).collect();
    let projector = |name: &str| gguf.iter().find(|n| projects(n, name)).map(|n| dir.join(n));
    gguf.iter()
        .filter(|n| !n.starts_with("mmproj"))
        .filter_map(|name| {
            let mmproj = projector(name);
            let kind = if mmproj.is_some() { Kind::Vision } else { Kind::Text };
            model(&dir, rel_dir, name, kind, mmproj)
        })
        .collect()
}

/// Alle Modelle: `models/vision/` und `models/text/` (`*.gguf`) und `models/ggml-*.bin` (Spracherkennung).
pub fn list(root: &Path) -> Vec<Model> {
    let mut out = gguf(root, "models/vision");
    out.extend(gguf(root, "models/text"));
    let dir = models_root(root);
    out.extend(
        file_names(&dir)
            .iter()
            .filter(|n| n.starts_with("ggml-") && n.ends_with(".bin"))
            .filter_map(|name| model(&dir, MODELS_DIR, name, Kind::Speech, None)),
    );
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
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|e| e.to_string())?;
    runtime.block_on(async {
        let mut all = vec![exe.as_os_str().to_owned()];
        all.extend(args.iter().map(Into::into));
        let mut cmd = Cmd::new(&all);
        cmd.command_mut()
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::piped());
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
