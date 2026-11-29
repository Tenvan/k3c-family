//! Programm-Aufrufe der Einstellungsseite: Testlauf, Grafikkarte, Ordner öffnen, freier Platz.

use std::path::Path;
use std::time::Duration;

/// Startet ein Programm, wartet höchstens `timeout` und liefert seine Ausgabe; in Tests eine Attrappe.
pub type Runner = fn(exe: &Path, args: &[String], timeout: Duration) -> Result<String, String>;

const TEST_TIMEOUT: Duration = Duration::from_secs(180);

/// Der echte Aufruf: Programme der Laufzeit über [`k3c_kit::llm::run`]; der Explorer läuft ohne Warten und außerhalb
/// des Job-Objekts, damit sein Fenster bleibt.
pub fn real_runner(exe: &Path, args: &[String], timeout: Duration) -> Result<String, String> {
    if exe.ends_with("explorer.exe") {
        return std::process::Command::new(exe)
            .args(args)
            .spawn()
            .map(|_| String::new())
            .map_err(|e| format!("Start fehlgeschlagen: {e}"));
    }
    k3c_kit::llm::run(exe, args, timeout)
}

/// Erste Grafikkarte aus `--list-devices` (`  Vulkan0: AMD Radeon RX 6700 XT (…)`), sonst leer.
pub(super) fn gpu(runner: Runner, exe: &Path) -> String {
    let args = ["--list-devices".to_string()];
    let out = runner(exe, &args, Duration::from_secs(20)).unwrap_or_default();
    out.lines()
        .filter_map(|line| line.trim().split_once(": "))
        .find(|(id, _)| id.starts_with("Vulkan") || id.starts_with("CUDA"))
        .map(|(_, name)| name.split(" (").next().unwrap_or(name).to_string())
        .unwrap_or_default()
}

/// Ein kurzer Satz vom Modell.
pub(super) fn complete(runner: Runner, exe: &Path, model: &Path) -> Result<String, String> {
    let model = model.display().to_string();
    let args = [
        "-m",
        &model,
        "-p",
        "Der Himmel ist",
        "-n",
        "12",
        "-ngl",
        "99",
        "-no-cnv",
        "--no-display-prompt",
    ];
    let args: Vec<String> = args.iter().map(|a| (*a).to_string()).collect();
    let text = runner(exe, &args, TEST_TIMEOUT)?.trim().to_string();
    if text.is_empty() {
        return Err("das Modell hat nichts geschrieben".to_string());
    }
    Ok(text)
}

pub(super) fn open_folder(runner: Runner, dir: &Path) -> Result<(), String> {
    let args = [dir.display().to_string()];
    runner(Path::new("explorer.exe"), &args, Duration::from_secs(20)).map(|_| ())
}

/// Freier Platz auf dem Laufwerk von `dir`; unbekannt zählt als unbegrenzt.
#[cfg(windows)]
#[allow(unsafe_code)]
pub(super) fn free_bytes(dir: &Path) -> u64 {
    use std::os::windows::ffi::OsStrExt;
    use windows::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;
    use windows::core::PCWSTR;

    let wide: Vec<u16> = dir.as_os_str().encode_wide().chain([0]).collect();
    let mut free = 0_u64;
    // SAFETY: `wide` ist nullterminiert und lebt bis zum Ende des Aufrufs; `free` ist ein gültiger Zeiger.
    let ok = unsafe { GetDiskFreeSpaceExW(PCWSTR(wide.as_ptr()), Some(&raw mut free), None, None) };
    if ok.is_ok() { free } else { u64::MAX }
}

#[cfg(not(windows))]
pub(super) fn free_bytes(_dir: &Path) -> u64 {
    u64::MAX
}
