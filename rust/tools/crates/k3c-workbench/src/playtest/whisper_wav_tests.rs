//! Echter Lauf des Filters `whisper` mit einem deutschen Test-WAV (B-1223/AC-02, AC-03). Das WAV
//! `testdata/whisper-de.wav` stammt aus der Windows-Sprachausgabe (Stimme Hedda, 16 kHz mono). Ohne ffmpeg mit
//! `whisper` oder ohne Modelldatei werden die Tests übersprungen und nennen den Grund; nichts wird geladen.

use std::io::Write as _;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;
use std::time::{Duration, Instant};

use super::*;
use crate::playtest::{LookPath, MODEL_ENV, Probe, check, find_ffmpeg};
use crate::testutil::tmp_dir;

const SENTENCES: [&str; 2] = [
    "heute bauen wir eine hohe mauer vor dem dorf",
    "in der nacht kommen die wölfe aus dem wald",
];

/// Länge der Messung in Sekunden (10 min).
const MEASURE_SECONDS: u64 = 600;

fn crate_dir() -> &'static Path {
    Path::new(env!("CARGO_MANIFEST_DIR"))
}

fn run(args: &[String], dir: Option<&Path>) -> (String, Result<(), String>) {
    let Some((program, rest)) = args.split_first() else {
        return (String::new(), Err("leerer Aufruf".to_owned()));
    };
    let mut cmd = Command::new(program);
    cmd.args(rest);
    if let Some(dir) = dir {
        cmd.current_dir(dir);
    }
    match cmd.output() {
        Ok(out) => {
            let text = [out.stdout, out.stderr].concat();
            let state = if out.status.success() {
                Ok(())
            } else {
                Err(out.status.to_string())
            };
            (String::from_utf8_lossy(&text).into_owned(), state)
        }
        Err(e) => (String::new(), Err(e.to_string())),
    }
}

/// ffmpeg und Modell wie in der Workbench; sonst der Grund fürs Überspringen.
fn ready() -> Result<(String, String), String> {
    let root: PathBuf = crate_dir().ancestors().nth(4).ok_or("keine Repo-Wurzel")?.to_path_buf();
    let env = std::env::var(MODEL_ENV).unwrap_or_default();
    let model = model_path(&root, &k3c_kit::llm::Env::from_process(), &env);
    let look: LookPath = Arc::new(find_ffmpeg);
    let probe: Probe = Arc::new(|args: &[String]| run(args, None));
    let c = check(&look, &probe, &model);
    if !c.ready {
        return Err(c.message);
    }
    let ffmpeg = find_ffmpeg("ffmpeg").map_err(|e| e.to_string())?;
    Ok((ffmpeg, model))
}

/// Direkt auf stderr, damit die Meldung auch ohne `--nocapture` erscheint.
fn say(text: &str) {
    let _ = writeln!(std::io::stderr(), "{text}");
}

/// Transkribiert `voice.wav` im Ordner `dir` mit dem Aufruf der Workbench; Text (nur Wörter, klein) und Dauer.
fn transcribe(ffmpeg: &str, model: &str, dir: &Path) -> (String, Duration) {
    let args = whisper_args(ffmpeg, dir, model, "de", FILE_RAW_TMP);
    let started = Instant::now();
    let (out, state) = run(&args, Some(dir));
    let took = started.elapsed();
    assert!(state.is_ok(), "ffmpeg whisper: {state:?}\n{out}");
    let raw = std::fs::read(dir.join(FILE_RAW_TMP)).expect("Rohausgabe");
    let segments = parse_segments(&raw, 0).expect("Rohausgabe lesbar");
    let text: Vec<&str> = segments.iter().map(|s| s.text.as_str()).collect();
    (words(&text.join(" ")), took)
}

fn words(text: &str) -> String {
    let plain: String = text
        .to_lowercase()
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { ' ' })
        .collect();
    plain.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn sample() -> PathBuf {
    crate_dir().join("testdata").join("whisper-de.wav")
}

#[test]
fn whisper_deutsches_wav_enthaelt_den_satz() {
    assert!(sample().is_file(), "Test-WAV fehlt: {}", sample().display());
    let (ffmpeg, model) = match ready() {
        Ok(found) => found,
        Err(why) => return say(&format!("⏳ Whisper-Test übersprungen: {why}")),
    };
    let dir = tmp_dir();
    std::fs::copy(sample(), dir.path().join(FILE_VOICE)).expect("WAV kopieren");
    let (text, took) = transcribe(&ffmpeg, &model, dir.path());
    say(&format!("✅ Whisper-Test: {:.1} s mit {model}", took.as_secs_f64()));
    for sentence in SENTENCES {
        assert!(text.contains(sentence), "Satz fehlt: {sentence}\nTranskript: {text}");
    }
}

/// Messung von Hand: `cargo test -p k3c-workbench whisper_dauer -- --ignored --nocapture`.
#[test]
#[ignore = "Messung, dauert Minuten"]
fn whisper_dauer_zehn_minuten() {
    let (ffmpeg, model) = match ready() {
        Ok(found) => found,
        Err(why) => return say(&format!("⏳ Whisper-Messung übersprungen: {why}")),
    };
    let dir = tmp_dir();
    let seconds = MEASURE_SECONDS.to_string();
    let mut args = vec![ffmpeg.clone()];
    args.extend(["-hide_banner", "-loglevel", "error", "-stream_loop", "-1", "-i"].map(str::to_owned));
    args.push(sample().to_string_lossy().into_owned());
    args.extend(["-t", &seconds, "-c:a", "pcm_s16le", FILE_VOICE].map(str::to_owned));
    let (out, state) = run(&args, Some(dir.path()));
    assert!(state.is_ok(), "WAV wiederholen: {state:?}\n{out}");
    let (text, took) = transcribe(&ffmpeg, &model, dir.path());
    let found = text.matches(SENTENCES[0]).count();
    say(&format!(
        "✅ Whisper-Messung: {MEASURE_SECONDS} s Sprache in {:.1} s, erster Satz {found}-mal, mit {model}",
        took.as_secs_f64()
    ));
    assert!(found > 0, "Satz fehlt im Transkript: {text}");
}
