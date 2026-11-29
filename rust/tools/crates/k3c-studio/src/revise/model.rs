//! Der Lauf des lokalen Textmodells: `llama-completion` als Argumentliste ohne Shell, mit Zeitlimit und Abbruch.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::AtomicBool;
use std::time::Duration;

use k3c_kit::llm;

use super::change::SYSTEM;
use crate::localmodels::Models;

const EXE: &str = "llama-completion.exe";
const TIMEOUT: Duration = Duration::from_secs(180);

/// Womit gerechnet wird.
#[derive(Debug, Clone)]
pub struct ModellLauf {
    pub name: String,
    pub exe: PathBuf,
    pub datei: PathBuf,
    /// Systemprompt und Antwortlänge; Variationen brauchen andere.
    pub system: &'static str,
    pub tokens: u32,
}

/// Fragt das Modell; in Tests eine Attrappe. `ordner` nimmt die Eingabedateien auf.
pub type Modell =
    fn(lauf: &ModellLauf, ordner: &Path, prompt: &str, schema: &str, stop: &AtomicBool) -> Result<String, String>;

/// Laufzeit und Standardmodell, sonst die Anleitung.
pub(super) fn bereit(models: &Models) -> Result<ModellLauf, String> {
    let exe = models
        .runtime(EXE)
        .ok_or("llama.cpp fehlt: siehe Einstellungen › Lokale Modelle")?;
    let model = models
        .standard()
        .ok_or("kein Textmodell installiert: siehe Einstellungen › Lokale Modelle")?;
    Ok(ModellLauf {
        name: model.name,
        exe,
        datei: model.file,
        system: SYSTEM,
        tokens: 700,
    })
}

/// Aufruf wie in der Probe (docs/decisions/005/probe-lokale-modelle.md). `--jinja` bleibt weg: damit stürzt diese
/// llama.cpp-Version ab.
pub fn real_modell(
    lauf: &ModellLauf,
    ordner: &Path,
    prompt: &str,
    schema: &str,
    stop: &AtomicBool,
) -> Result<String, String> {
    fs::create_dir_all(ordner).map_err(|e| e.to_string())?;
    let schreibe = |name: &str, text: &str| -> Result<String, String> {
        let pfad = ordner.join(name);
        fs::write(&pfad, text).map_err(|e| e.to_string())?;
        Ok(pfad.display().to_string())
    };
    let system = schreibe("system.txt", lauf.system)?;
    let tokens = lauf.tokens.to_string();
    let prompt = schreibe("prompt.txt", prompt)?;
    let schema = schreibe("schema.json", schema)?;
    let datei = lauf.datei.display().to_string();
    let args = [
        "-m",
        &datei,
        "-sysf",
        &system,
        "-f",
        &prompt,
        "-jf",
        &schema,
        "-cnv",
        "-st",
        "-n",
        &tokens,
        "-c",
        "8192",
        "-ngl",
        "99",
        "--temp",
        "0.2",
        "--no-display-prompt",
    ];
    let args: Vec<String> = args.iter().map(|a| (*a).to_string()).collect();
    llm::run_stoppbar(&lauf.exe, &args, TIMEOUT, stop)
}
