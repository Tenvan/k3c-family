//! Einstieg des nativen Spiels: Spiel (`game::run::play`, RU30.6), `replay` (RU38.3) und `sim`.
//! Die Release-EXE öffnet kein Konsolenfenster (NW5.7, B-1141); aus einer Konsole gestartet meldet sie sich dort.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::process::ExitCode;

use k3c_game::{game, menu, replay, runs};

const USAGE: &str = "Aufruf: k3c-game [play] [Schalter des Spiels, --saves ordner --grafik ordner] | k3c-game replay <datei.jsonl.gz> [--headless | --window] [--measure N] [--out pfad] | k3c-game sim <run|level> [--input datei|-] [--headless] [--data ordner] [--stop-stdin]";
const REPLAY_USAGE: &str =
    "Aufruf: k3c-game replay <datei.jsonl.gz> [--headless | --window] [--measure N] [--out pfad]";

fn main() -> ExitCode {
    // Vor der ersten Ausgabe
    #[cfg(windows)]
    let has_output = k3c_winconsole::attach_parent();
    #[cfg(not(windows))]
    let has_output = true;
    // Version des Baus (K3C_VERSION aus git describe, Task rust:game:exe, B-1138); ohne Angabe zeigt das Menü „unbekannt“
    if let Some(v) = option_env!("K3C_VERSION") {
        menu::version::set_version(v);
    }
    let args: Vec<String> = std::env::args().skip(1).collect();
    let by_window = game::alert::by_window(&args, has_output);
    let result = match args.split_first() {
        Some((cmd, rest)) if cmd == "replay" => match replay::cli::parse_args(rest) {
            Ok(o) => replay::run::run(&o),
            Err(e) => {
                eprintln!(
                    "Fehler: {e}
{REPLAY_USAGE}"
                );
                return ExitCode::from(2);
            }
        },
        // Läufe im Client (RU33): Sim und Level, JSON-Zeilen auf stdout, Exit-Codes 0, 1, 2, 130
        Some((cmd, rest)) if cmd == "sim" => return runs::main(rest),
        // Lizenzdatei des Pakets (LIZENZEN.txt, Kopf): dieselbe Liste wie die Lizenz-Seite im Menü (RU57.1, B-1121)
        Some((cmd, _)) if cmd == "licenses" => {
            print!("{}", menu::licenses::license_text());
            Ok(())
        }
        // Start aus fremdem Ordner (Paket, B-1140): bei Bedarf in den Ordner der EXE wechseln, dann spielen
        Some((cmd, rest)) if cmd == "play" => {
            game::workdir::anchor_to_package(&args);
            return game::run::play(rest, by_window);
        }
        None => {
            game::workdir::anchor_to_package(&args);
            return game::run::play(&[], by_window);
        }
        Some((cmd, _)) if !cmd.starts_with('-') => Err(USAGE.to_string()),
        Some(_) => return game::run::play(&args, by_window),
    };
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("Fehler: {e}");
            ExitCode::FAILURE
        }
    }
}
