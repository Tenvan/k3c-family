//! Anderer Modell-Ordner (B-1309): alles aus dem bisherigen Ordner in den neuen verschieben, gleichnamige Dateien dort
//! überschreiben, erst danach `models/ordner.json` umstellen. Die Einstellungsdateien bleiben unter `models/` im Repo.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::Ordering;

use k3c_kit::llm;
use serde::Serialize;

use super::Models;

/// Bleiben unter `models/` im Repo, auch wenn der Ordner wechselt.
const STAYS: [&str; 2] = ["ordner.json", "studio.json"];

#[derive(Clone, Debug, Serialize)]
pub struct Moved {
    pub dir: String,
    pub files: usize,
    #[serde(rename = "sizeMb")]
    pub size_mb: u64,
}

/// Bereinigter Pfad, ohne etwas anzulegen: der vorhandene Teil über `canonicalize`, der Rest angehängt.
fn canonical(dir: &Path) -> Result<PathBuf, String> {
    if let Ok(found) = fs::canonicalize(dir) {
        return Ok(found);
    }
    match (dir.parent(), dir.file_name()) {
        (Some(parent), Some(name)) => Ok(canonical(parent)?.join(name)),
        _ => Err(format!("Ordner nicht erreichbar: {}", dir.display())),
    }
}

/// Bisheriger, neuer und Standard-Ordner, bereinigt.
struct Plan {
    from: PathBuf,
    target: PathBuf,
    same: bool,
    /// Ziel ist der Standard (ohne Einstellung): der Zeiger verliert `dir`.
    standard: bool,
    /// Der bisherige Ordner ist die gemeinsame Ablage `%LOCAL_AI_HOME%\models`: nichts wird herausgeschoben.
    shared: bool,
}

impl Models {
    /// Wechselt den Modell-Ordner und verschiebt alles dorthin; leer heißt zurück zum Standard (`LOCAL_AI_HOME`,
    /// sonst `models/` im Repo). Aus der gemeinsamen Ablage wird nie verschoben (B-1310), nur der Zeiger umgestellt.
    /// Downloads und ein zweiter Wechsel sind währenddessen gesperrt.
    pub fn set_folder(&self, dir: &str) -> Result<Moved, String> {
        if self.moving.swap(true, Ordering::SeqCst) {
            return Err("der Modell-Ordner wird schon gewechselt".to_string());
        }
        let result = self.plan(dir).and_then(|plan| self.switch(&plan));
        self.moving.store(false, Ordering::SeqCst);
        result
    }

    /// Der Modell-Ordner ohne Einstellung und die gemeinsame Ablage, falls es sie gibt.
    fn standard_dir(&self) -> (PathBuf, Option<PathBuf>) {
        let shared = self
            .env
            .home
            .as_deref()
            .filter(|h| h.is_dir())
            .map(|h| h.join("models"));
        let repo = llm::under(&self.root, llm::MODELS_DIR);
        (shared.clone().unwrap_or(repo), shared)
    }

    fn plan(&self, dir: &str) -> Result<Plan, String> {
        let (standard, shared) = self.standard_dir();
        let repo_models = llm::under(&self.root, llm::MODELS_DIR);
        let dir = dir.trim().trim_matches('"');
        let target = if dir.is_empty() {
            standard.clone()
        } else {
            PathBuf::from(dir)
        };
        if !target.is_absolute() {
            return Err("nur ein absoluter Pfad, z. B. D:\\k3c-models".to_string());
        }
        if self.busy() {
            return Err("erst die laufenden Downloads anhalten".to_string());
        }
        let from = llm::models_root(&self.root, &self.env);
        if from != standard && !from.is_dir() {
            return Err(format!("bisheriger Ordner nicht erreichbar: {}", from.display()));
        }
        let (from_c, target_c) = (canonical(&from)?, canonical(&target)?);
        let (standard_c, repo_models_c) = (canonical(&standard)?, canonical(&repo_models)?);
        let repo = fs::canonicalize(&self.root).map_err(|e| e.to_string())?;
        let same = target_c == from_c;
        if !same && (target_c.starts_with(&from_c) || from_c.starts_with(&target_c)) {
            return Err("der neue Ordner liegt im bisherigen oder enthält ihn".to_string());
        }
        if target_c != repo_models_c && (target_c.starts_with(&repo) || repo.starts_with(&target_c)) {
            return Err("im Repo nur models/, kein Ordner über dem Repo".to_string());
        }
        let shared = shared.map(|s| canonical(&s)).transpose()?.is_some_and(|s| s == from_c);
        Ok(Plan {
            from,
            target,
            same,
            standard: target_c == standard_c,
            shared,
        })
    }

    fn switch(&self, plan: &Plan) -> Result<Moved, String> {
        let target = &plan.target;
        fs::create_dir_all(target).map_err(|e| format!("Ordner nicht angelegt ({}): {e}", target.display()))?;
        let mut sum = (0, 0);
        if !plan.same && !plan.shared && plan.from.is_dir() {
            move_tree(&plan.from, target, true, &mut sum).map_err(|e| {
                format!(
                    "{e}. Teilweise verschoben, der Ordner bleibt {}; erneut wechseln setzt fort",
                    plan.from.display()
                )
            })?;
        }
        let pointer = llm::under(&self.root, llm::FOLDER_FILE);
        let fail = |e: std::io::Error| format!("{}: {e}", llm::FOLDER_FILE);
        // Das Feld `runtimes` (B-1310) bleibt, wie es ist.
        let mut fields = serde_json::Map::new();
        if !plan.standard {
            fields.insert("dir".into(), target.display().to_string().into());
        }
        // Roh übernehmen: auch ein ungültiger Eintrag verschwindet nicht still (folder_problem meldet ihn).
        let old: Option<serde_json::Value> = fs::read_to_string(&pointer)
            .ok()
            .and_then(|t| serde_json::from_str(&t).ok());
        if let Some(runtimes) = old.as_ref().and_then(|v| v.get("runtimes")).filter(|r| !r.is_null()) {
            fields.insert("runtimes".into(), runtimes.clone());
        }
        if fields.is_empty() {
            if pointer.exists() {
                fs::remove_file(&pointer).map_err(fail)?;
            }
        } else {
            // Erst ganz schreiben, dann ersetzen: nie ein halber Zeiger.
            let text = serde_json::Value::Object(fields).to_string();
            let part = pointer.with_extension("json.neu");
            // Mit `LOCAL_AI_HOME` fehlt `models/` im Repo womöglich ganz.
            pointer.parent().map(fs::create_dir_all).transpose().map_err(fail)?;
            fs::write(&part, text)
                .and_then(|()| fs::rename(&part, &pointer))
                .map_err(fail)?;
        }
        Ok(Moved {
            dir: target.display().to_string(),
            files: sum.0,
            size_mb: sum.1 >> 20,
        })
    }
}

/// Verschiebt den Inhalt von `from` nach `to`; leere Ordner in `from` verschwinden. Zählt Dateien und Bytes.
fn move_tree(from: &Path, to: &Path, top: bool, sum: &mut (usize, u64)) -> Result<(), String> {
    let entries = fs::read_dir(from).map_err(|e| format!("{}: {e}", from.display()))?;
    for entry in entries.flatten() {
        let name = entry.file_name();
        if top && STAYS.iter().any(|s| name == *s) {
            continue;
        }
        let (src, dst) = (entry.path(), to.join(&name));
        if entry.file_type().is_ok_and(|t| t.is_dir()) {
            fs::create_dir_all(&dst).map_err(|e| format!("{}: {e}", dst.display()))?;
            move_tree(&src, &dst, false, sum)?;
            let _ = fs::remove_dir(&src);
        } else {
            sum.1 += move_file(&src, &dst)?;
            sum.0 += 1;
        }
    }
    Ok(())
}

/// Erst umbenennen (ersetzt unter Windows eine vorhandene Datei); auf ein anderes Laufwerk über `<ziel>.copy` kopieren,
/// dann ersetzen und die Quelle löschen.
fn move_file(src: &Path, dst: &Path) -> Result<u64, String> {
    let size = fs::metadata(src).map_or(0, |m| m.len());
    let fail = |e: std::io::Error| format!("{} nicht verschoben: {e}", src.display());
    if dst.is_dir() {
        return Err(format!("{} ist ein Ordner", dst.display()));
    }
    if fs::rename(src, dst).is_ok() {
        return Ok(size);
    }
    let mut name = dst.as_os_str().to_owned();
    name.push(".copy");
    let part = PathBuf::from(name);
    if let Err(e) = fs::copy(src, &part).and_then(|_| fs::rename(&part, dst)) {
        let _ = fs::remove_file(&part);
        return Err(fail(e));
    }
    fs::remove_file(src).map_err(fail)?;
    Ok(size)
}
