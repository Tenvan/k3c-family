//! Wo Modelle und Laufzeiten liegen (B-1310, Konvention `corporated-ai-rules/docs/standards/local-ai.md`): je Wurzel
//! zuerst die eigene Einstellung (`models/ordner.json`, Felder `dir` und `runtimes`), dann `%LOCAL_AI_HOME%\models`
//! bzw. `%LOCAL_AI_HOME%\runtimes`, sonst der Standard `models/` bzw. `runtimes/` im Repo. Die Umgebung kommt als
//! [`Env`] herein: nur der Start der Apps liest sie, Tests sehen so nie die echte Variable.

use std::path::{Path, PathBuf};

use super::{MODELS_DIR, RUNTIME_ENV, under};

/// Benutzer-Umgebungsvariable der gemeinsamen Ablage (z. B. `C:\WORKSPACE\AI`).
pub const HOME_ENV: &str = "LOCAL_AI_HOME";
/// Standard-Ordner der Laufzeiten unter der Repo-Wurzel (ignoriert).
pub const RUNTIMES_DIR: &str = "runtimes";
/// Ordner der Laufzeit llama.cpp unter dem Laufzeit-Ordner.
pub const LLAMA_DIR: &str = "llama.cpp";
/// Die feste Version von llama.cpp (B-1308); sie liegt unter `llama.cpp\<tag>-<variante>\`.
pub const LLAMA_TAG: &str = "b12776";
/// Varianten in der Reihenfolge, in der sie gesucht werden: Grafikkarte vor CPU.
pub const LLAMA_VARIANTS: [&str; 2] = ["vulkan-x64", "cpu-x64"];
/// Zeigt auf einen anderen Modell-Ordner (`{"dir": "D:/ki/models", "runtimes": "D:/ki/runtimes"}`); liegt immer im
/// Repo unter `models/`.
pub const FOLDER_FILE: &str = "models/ordner.json";

/// Die Umgebung, aus der die Ablage folgt.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Env {
    /// Wert von [`HOME_ENV`], nur wenn absolut.
    pub home: Option<PathBuf>,
    /// Wert von [`RUNTIME_ENV`]: Ordner, in dem die Programme von llama.cpp direkt liegen.
    pub llama: String,
}

impl Env {
    /// Die Umgebung dieses Prozesses. Fehlt [`HOME_ENV`] dort (Prozess vor dem Setzen gestartet), gilt unter Windows
    /// der Wert der Benutzer-Umgebung aus der Registry.
    pub fn from_process() -> Env {
        let process = std::env::var_os(HOME_ENV).map(PathBuf::from);
        Env {
            home: process.or_else(|| user_home().clone()).filter(|p| p.is_absolute()),
            llama: std::env::var(RUNTIME_ENV).unwrap_or_default(),
        }
    }

    /// Die gemeinsame Ablage, wenn es sie gibt.
    fn home_dir(&self) -> Option<&Path> {
        self.home.as_deref().filter(|h| h.is_dir())
    }
}

/// [`HOME_ENV`] aus `HKCU\Environment`, einmal je Prozess gelesen (`reg.exe`, ohne Fenster); sonst `None`.
fn user_home() -> &'static Option<PathBuf> {
    static HOME: std::sync::OnceLock<Option<PathBuf>> = std::sync::OnceLock::new();
    HOME.get_or_init(|| {
        let mut cmd = std::process::Command::new("reg.exe");
        cmd.args(["query", r"HKCU\Environment", "/v", HOME_ENV]);
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
        }
        let out = cmd.output().ok().filter(|o| o.status.success())?;
        parse_reg(&String::from_utf8_lossy(&out.stdout))
    })
}

/// Der Wert aus einer Zeile `    LOCAL_AI_HOME    REG_SZ    C:\WORKSPACE\AI` von `reg query`.
pub(super) fn parse_reg(out: &str) -> Option<PathBuf> {
    out.lines().find_map(|line| {
        let rest = line.trim_start().strip_prefix(HOME_ENV)?.trim_start();
        let value = rest
            .strip_prefix("REG_SZ")
            .or_else(|| rest.strip_prefix("REG_EXPAND_SZ"))?;
        Some(PathBuf::from(value.trim())).filter(|p| !p.as_os_str().is_empty())
    })
}

/// Woher eine Wurzel kommt.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Source {
    /// `models/ordner.json`
    Setting,
    /// [`RUNTIME_ENV`]
    Variable,
    /// [`HOME_ENV`]
    Home,
    /// `models/` bzw. `runtimes/` im Repo
    Standard,
}

impl Source {
    pub fn label(self) -> &'static str {
        match self {
            Source::Setting => "Einstellung (models/ordner.json)",
            Source::Variable => RUNTIME_ENV,
            Source::Home => HOME_ENV,
            Source::Standard => "Standard im Repo",
        }
    }
}

/// Ein Ordner der Ablage und woher er kommt.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Root {
    pub dir: PathBuf,
    pub source: Source,
}

#[derive(Default, serde::Deserialize)]
struct Folder {
    #[serde(default)]
    dir: String,
    #[serde(default)]
    runtimes: String,
}

fn folder(root: &Path) -> Option<Result<Folder, String>> {
    let text = std::fs::read_to_string(under(root, FOLDER_FILE)).ok()?;
    Some(serde_json::from_str(&text).map_err(|e| e.to_string()))
}

fn absolute(text: &str) -> Option<PathBuf> {
    Some(PathBuf::from(text.trim())).filter(|p| p.is_absolute())
}

/// Der gewählte Modell-Ordner aus [`FOLDER_FILE`], wenn er gesetzt und absolut ist.
pub fn chosen_dir(root: &Path) -> Option<PathBuf> {
    absolute(&folder(root)?.ok()?.dir)
}

/// Der gewählte Laufzeit-Ordner aus [`FOLDER_FILE`] (Feld `runtimes`), wenn er gesetzt und absolut ist.
pub fn chosen_runtimes(root: &Path) -> Option<PathBuf> {
    absolute(&folder(root)?.ok()?.runtimes)
}

/// Warum [`FOLDER_FILE`] nicht gilt (unlesbar, relativ, Ordner fehlt); `None`, wenn es sie nicht gibt oder sie gilt.
pub fn folder_problem(root: &Path) -> Option<String> {
    let folder = match folder(root)? {
        Ok(folder) => folder,
        Err(_) => return Some(format!("{FOLDER_FILE} unlesbar, es gilt der Standard")),
    };
    for (field, value) in [("dir", &folder.dir), ("runtimes", &folder.runtimes)] {
        if !value.trim().is_empty() && absolute(value).is_none() {
            return Some(format!(
                "{FOLDER_FILE}: `{field}` ist kein absoluter Pfad, es gilt der Standard"
            ));
        }
    }
    let dir = absolute(&folder.dir)?;
    (!dir.is_dir()).then(|| format!("Modell-Ordner nicht erreichbar: {}", dir.display()))
}

fn pick(setting: Option<PathBuf>, env: &Env, sub: &str, standard: PathBuf) -> Root {
    if let Some(dir) = setting {
        return Root {
            dir,
            source: Source::Setting,
        };
    }
    match env.home_dir() {
        Some(home) => Root {
            dir: home.join(sub),
            source: Source::Home,
        },
        None => Root {
            dir: standard,
            source: Source::Standard,
        },
    }
}

/// Die Modell-Wurzel: Einstellung, sonst `%LOCAL_AI_HOME%\models`, sonst `models/` im Repo.
pub fn models_at(root: &Path, env: &Env) -> Root {
    pick(chosen_dir(root), env, "models", under(root, MODELS_DIR))
}

/// Die Laufzeit-Wurzel (darunter `llama.cpp\<tag>-<variante>\`): Einstellung, sonst `%LOCAL_AI_HOME%\runtimes`,
/// sonst `runtimes/` im Repo.
pub fn runtimes_at(root: &Path, env: &Env) -> Root {
    pick(chosen_runtimes(root), env, RUNTIMES_DIR, under(root, RUNTIMES_DIR))
}

/// Der Modell-Ordner als Pfad.
pub fn models_root(root: &Path, env: &Env) -> PathBuf {
    models_at(root, env).dir
}

/// Echter Ort eines logischen Pfads `models/…`; andere Pfade relativ zur Repo-Wurzel.
pub fn resolve(root: &Path, env: &Env, logical: &str) -> PathBuf {
    match logical.strip_prefix(MODELS_DIR) {
        Some("") => models_root(root, env),
        Some(rest) if rest.starts_with('/') => under(&models_root(root, env), &rest[1..]),
        _ => under(root, logical),
    }
}

/// Ordner einer Variante der gepinnten Version, z. B. `…\runtimes\llama.cpp\b12776-vulkan-x64`.
pub fn llama_dir(root: &Path, env: &Env, variant: &str) -> PathBuf {
    runtimes_at(root, env)
        .dir
        .join(LLAMA_DIR)
        .join(format!("{LLAMA_TAG}-{variant}"))
}

fn own_llama(env: &Env) -> Option<PathBuf> {
    Some(env.llama.trim()).filter(|d| !d.is_empty()).map(PathBuf::from)
}

/// Ordner der Laufzeit: [`RUNTIME_ENV`], sonst die erste vorhandene Variante der gepinnten Version (ohne: Vulkan).
pub fn runtime_dir(root: &Path, env: &Env) -> PathBuf {
    if let Some(dir) = own_llama(env) {
        return dir;
    }
    let dirs = LLAMA_VARIANTS.map(|v| llama_dir(root, env, v));
    dirs.iter().find(|d| d.is_dir()).unwrap_or(&dirs[0]).clone()
}

/// Programm der Laufzeit, `None`, wenn es fehlt; sucht die Varianten der Reihe nach.
pub fn runtime(root: &Path, env: &Env, exe: &str) -> Option<PathBuf> {
    if let Some(dir) = own_llama(env) {
        return Some(dir.join(exe)).filter(|p| p.is_file());
    }
    LLAMA_VARIANTS
        .iter()
        .map(|v| llama_dir(root, env, v).join(exe))
        .find(|p| p.is_file())
}
