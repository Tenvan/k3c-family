//! Der Modelllauf: lokal `llama-completion` oder der Claude CLI (B-1313), beide als Argumentliste ohne Shell, mit
//! Zeitlimit und Abbruch.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::AtomicBool;
use std::time::Duration;

use k3c_kit::llm;

use super::change::SYSTEM;
use crate::localmodels::Models;

const EXE: &str = "llama-completion.exe";
/// Großzügig: ganze Specs dauern lokal viele Minuten (🧑 2026-11-30).
const TIMEOUT: Duration = Duration::from_secs(900);
/// Ganze Specs mit Claude dauern länger.
const TIMEOUT_CLAUDE: Duration = Duration::from_secs(900);
/// Wert von [`super::Anfrage::modell`] für den Claude CLI.
pub const CLAUDE: &str = "claude";

/// Womit gerechnet wird.
#[derive(Debug, Clone)]
pub struct ModellLauf {
    pub name: String,
    pub exe: PathBuf,
    /// Modelldatei; beim Claude CLI leer.
    pub datei: PathBuf,
    /// Systemprompt und Antwortlänge; Variationen brauchen andere.
    pub system: &'static str,
    pub tokens: u32,
    /// Kontext von llama.cpp in Tokens.
    pub kontext: u32,
    pub claude: bool,
}

/// Fragt das Modell; in Tests eine Attrappe. `ordner` nimmt die Eingabedateien auf.
pub type Modell =
    fn(lauf: &ModellLauf, ordner: &Path, prompt: &str, schema: &str, stop: &AtomicBool) -> Result<String, String>;

/// `claude.exe` im PATH (eine npm-Installation mit nur `claude.cmd` bräuchte eine Shell und zählt nicht).
fn claude_exe() -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    std::env::split_paths(&path)
        .map(|d| d.join(if cfg!(windows) { "claude.exe" } else { "claude" }))
        .find(|p| p.is_file())
}

/// Laufzeit und Standardmodell bzw. der Claude CLI, sonst die Anleitung.
pub(super) fn bereit(models: &Models, modell: &str) -> Result<ModellLauf, String> {
    if modell == CLAUDE {
        let exe = claude_exe().ok_or("Claude CLI fehlt: `claude` ist nicht im PATH")?;
        return Ok(ModellLauf {
            name: "Claude CLI".to_string(),
            exe,
            datei: PathBuf::new(),
            system: SYSTEM,
            tokens: 700,
            kontext: 0,
            claude: true,
        });
    }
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
        kontext: 8192,
        claude: false,
    })
}

fn schreibe(ordner: &Path, name: &str, text: &str) -> Result<String, String> {
    let pfad = ordner.join(name);
    fs::write(&pfad, text).map_err(|e| e.to_string())?;
    Ok(pfad.display().to_string())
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
    let system = schreibe(ordner, "system.txt", lauf.system)?;
    let prompt = schreibe(ordner, "prompt.txt", prompt)?;
    let schema = schreibe(ordner, "schema.json", schema)?;
    if lauf.claude {
        let args = claude_args(&system, &prompt, &schema, ordner);
        return llm::run_stoppbar_in(&lauf.exe, &args, TIMEOUT_CLAUDE, stop, Some(ordner));
    }
    let (tokens, kontext) = (lauf.tokens.to_string(), lauf.kontext.to_string());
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
        &kontext,
        "-ngl",
        "99",
        "--temp",
        "0.2",
        "--no-display-prompt",
    ];
    let args: Vec<String> = args.iter().map(|a| (*a).to_string()).collect();
    llm::run_stoppbar(&lauf.exe, &args, TIMEOUT, stop)
}

/// Der Prompt ist für die Kommandozeile zu lang: Claude liest die drei Dateien selbst. Nur das Tool `Read` existiert
/// (`--tools`), alles andere lehnt `dontAsk` ab, ohne MCP-Server und ohne Nutzer-Einstellungen (sonst färbt die
/// globale CLAUDE.md die Antwort); Arbeitsverzeichnis ist `ordner` (`run_stoppbar_in`).
pub(super) fn claude_args(system: &str, prompt: &str, schema: &str, ordner: &Path) -> Vec<String> {
    let auftrag = format!(
        "Lies die Dateien {system} (Rolle), {prompt} (Auftrag) und {schema} (JSON-Schema der Antwort). Antworte \
         danach ausschließlich mit dem JSON-Objekt nach dem Schema, ohne Erklärung und ohne Codeblock."
    );
    [
        "-p",
        &auftrag,
        "--output-format",
        "text",
        "--tools",
        "Read",
        "--permission-mode",
        "dontAsk",
        "--strict-mcp-config",
        "--setting-sources",
        "",
        "--max-turns",
        "10",
        "--add-dir",
        &ordner.display().to_string(),
    ]
    .iter()
    .map(|a| (*a).to_string())
    .collect()
}
