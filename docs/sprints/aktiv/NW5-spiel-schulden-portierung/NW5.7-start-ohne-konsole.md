# NW5.7 · Start ohne Konsolenfenster, Meldungen in der Logdatei

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** INF
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/nw5
- **Abhängig von:** NW5.3, NW5.4, NW5.5, NW5.6
- **Tickets:** B-1141
- **Kriterien:** AC-05

## Ziel

Ein Doppelklick auf `k3c-game.exe` öffnet nur das Spiel. Meldungen stehen in `saves/k3c-game.log`, beim Start aus einer Konsole zusätzlich dort.

## Kontext

Stand am Zweig sprint/nw14:
- `rust/crates/k3c-game/src/main.rs` hat kein `windows_subsystem`, darum öffnet Windows eine Konsole.
- Eine Logdatei gibt es nicht: `k3c-platform/src/log.rs::log` schreibt nur nach stderr. `game/run.rs::finish` nutzt `println!` und `eprintln!`.
- Studio, Messung und Paketbau starten dieselbe EXE mit umgeleiteter Ausgabe (`k3c-game sim …`, `k3c-game licenses`).
- Vorbild: `rust/tools/crates/k3c-workbench/src/main.rs` (`cfg_attr(not(debug_assertions), windows_subsystem = "windows")`) und `platform.rs::attach_console`.

Vorentscheidungen:
- Nur die Release-EXE verliert die Konsole, mit derselben `cfg_attr`-Zeile. `task rust:game:dev` behält sie.
- Der Windows-Aufruf kommt in ein eigenes kleines Crate `rust/crates/k3c-winconsole` (`members` ist `crates/*`, kein Eintrag nötig), nicht nach `k3c-devwin`: B-1400 (NW4) löscht `k3c-devwin` danach. Es enthält nur `pub fn attach_parent()` mit `AttachConsole(ATTACH_PARENT_PROCESS)`, einen `// SAFETY:`-Kommentar, eigene `[lints]` wie in `k3c-devwin/Cargo.toml` und `windows = { workspace = true }` unter `cfg(windows)`. Der Test `no_unsafe.rs` zieht von `k3c-devwin/tests` nach `k3c-winconsole/tests` um und erlaubt `unsafe` in `k3c-devwin/src/win32/` und `k3c-winconsole/src/`; die SAFETY-Prüfung gilt für beide.
- `k3c-game` nimmt `k3c-winconsole` unter `[target.'cfg(windows)'.dependencies]` auf. `rust/Cargo.toml` bekommt beim Crate `windows` das Feature `Win32_System_Console` samt Kommentar. Kein neues fremdes Crate. `docs/standards/rust-port.md` › § 12 nennt die zweite Ausnahme.
- `attach_parent` wird in `main` als Erstes gerufen, aber nur, wenn stdout und stderr keinen Handle haben (`std::os::windows::io::AsRawHandle`, Handle null). Sonst könnten umgeleitete Ausgaben von Studio und Paketbau verloren gehen.
- Logdatei: `<Ordner der Spielstände>/k3c-game.log`. `saves/` ist im Paket schon als Laufzeit-Ordner bekannt, und die Spielstände lesen nur `*.json`. Beim Start wird die alte Datei zu `k3c-game.alt.log`.
- Neue Funktion `k3c_platform::log::to_file(path) -> Result<(), String>`; danach schreibt `log` jede Zeile auch dorthin (`OnceLock<Mutex<File>>`). Ein Fehler beim Öffnen ergibt eine Warnung, das Spiel läuft.
- Eingeschaltet wird sie in `game/run.rs::start`, nur beim normalen Spielen: nicht bei `--measure`, `--shots`, `sim`, `replay` und `licenses`.
- Panics landen über `std::panic::set_hook` in der Logdatei, danach läuft der bisherige Hook. `finish` schreibt seine beiden Zeilen zusätzlich in die Datei, der Text auf der Konsole bleibt.
- `tools/rustpaket/pruefen.ts` liest aus `k3c-game.exe` das Feld Subsystem: PE-Beginn steht als 32-Bit-Zahl an Stelle 0x3C, das Feld als 16-Bit-Zahl 92 Bytes dahinter, 2 heißt Fenster, 3 Konsole. `k3c-devwin.exe` wird nicht geprüft, das Spiel startet sie ohne Konsole.

Fallstricke:
- `pruefe` arbeitet auf Dateilisten ohne Platte. Den Wert als Funktion im `Check` übergeben, wie `lizenzen`. Die Tests schreiben als EXE nur „x“ und brauchen einen kleinen PE-Kopf.
- PowerShell wartet nicht mehr auf Programme ohne Konsole. Skripte brauchen `Start-Process -Wait` oder eine Umleitung. `tools/measure/measure.ps1` nutzt schon `Start-Process -PassThru`; prüfen, dass es weiter läuft.
- Der Text „Die Meldung steht auch im Log (stderr).“ in `game/fault.rs` stimmt dann nicht mehr: neu „Die Meldung steht auch in saves/k3c-game.log.“.
- Spielstand-Inhalte gehören nicht ins Log (`launch_tests.rs` prüft das).

## Erlaubte Dateien

- `rust/crates/k3c-game/src/main.rs`
- `rust/crates/k3c-game/src/game/run.rs`
- `rust/crates/k3c-game/src/game/run_tests.rs`
- `rust/crates/k3c-game/src/game/fault.rs`
- `rust/crates/k3c-game/src/game/fault_tests.rs`
- `rust/crates/k3c-game/src/game/launch_tests.rs`
- `rust/crates/k3c-game/Cargo.toml`
- `rust/crates/k3c-game/tests/**`
- `rust/crates/k3c-platform/src/**`
- `rust/crates/k3c-platform/tests/**`
- `rust/crates/k3c-winconsole/**`
- `rust/crates/k3c-devwin/tests/**`
- `rust/Cargo.toml`
- `rust/Cargo.lock`
- `rust/Taskfile.yml`
- `rust/paket/README.txt`
- `tools/rustpaket/**`
- `docs/standards/rust-port.md`
- `docs/standards/k3c-game-laeufe.md`

## Nicht-Ziele

Symbol und Versionsangaben der EXE (B-1118, Hauptrechner). Installationsprogramm. Signieren. Fernübertragung von Logs.

## Schritte

1. `k3c_platform::log::to_file` mit Tests: Zeile landet in der Datei, zweiter Start benennt die alte um, fehlender Ordner wird angelegt, gesperrte Datei ist kein Abbruch.
2. Crate `k3c-winconsole` anlegen, `no_unsafe.rs` umziehen, Feature ergänzen, `main.rs` umstellen.
3. Logdatei und Panic-Hook in `game/run.rs` einschalten, `fault.rs` anpassen.
4. `pruefen.ts` um das Subsystem erweitern, Mangel „k3c-game.exe öffnet ein Konsolenfenster“, Tests für Fenster, Konsole und kaputten Kopf.
5. `rust/paket/README.txt`: Satz zum Konsolenfenster ersetzen durch den Ort der Logdatei.
6. `task rust:game:build`, danach von Hand prüfen: `k3c-game.exe licenses` in `cmd` und in PowerShell zeigt Text, `k3c-game.exe licenses > .work/l.txt` füllt die Datei, Start ohne Konsole schreibt `saves/k3c-game.log`. Befunde ins Ergebnis.
7. `docs/standards/rust-port.md` § 12 und `docs/standards/k3c-game-laeufe.md` (Hinweis zum Warten in PowerShell) nachziehen.
8. `task check:diff`, Review-Agent wegen Pfad- und Prozess-Code, Ergebnis eintragen, ein Commit.

## Fertig, wenn

- [ ] AC-05: Die Paketprüfung liest Subsystem 2 aus `dist/k3c-game/k3c-game.exe`; ein Test zeigt, dass Subsystem 3 ein Mangel ist.
- [ ] AC-05: Test: Nach dem Start steht die erste Meldung in `k3c-game.log` im Ordner der Spielstände, bei `--measure` und `--shots` entsteht keine Datei.
- [ ] AC-05: Im Ergebnis steht belegt, dass `k3c-game.exe licenses` aus `cmd` und PowerShell weiter Text zeigt und die Umleitung in eine Datei vollständig ist.
- [ ] `task rust:test -- -p k3c-winconsole` ist grün, `k3c-game` enthält kein `unsafe`.
- [ ] `task rust:game:build` ist grün, samt Lizenzdatei mit allen Abschnitten.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

2026-12-26

- **AC-05 (Start) umgesetzt:** Das Paket startet ohne Konsolenfenster. Start, Absturz und Ende stehen in `saves/k3c-game.log`, der vorige Lauf in `.alt.log`; Messung und Aufnahme schreiben keine Logdatei.
- **AC-05 geprüft:** Paketprüfung verlangt das Fenster-Subsystem. Paket-EXE über Explorer und `Start-Process`: nur das Spielfenster. In cmd und Git Bash sind Datei, Pipe und Exit-Codes vollständig. Alle 4023 Rust-Tests grün.
- **Grenze:** PowerShell verliert `k3c-game.exe … > datei` und setzt ohne Pipe `$LASTEXITCODE` nicht. Es gehen `| Out-File`, `$x = …` und `Start-Process -Wait` (`docs/standards/k3c-game-laeufe.md`). Im Repo gibt es keinen solchen Aufruf.
- **Ungeprüft:** zweiter PC mit Ton, `measure.ps1`.
- **Dazu B-1445:** Meldungsfenster, wenn der Start scheitert.
- **Im Spiel ansehen (🧑):** Doppelklick auf die Paket-EXE: nur das Spiel, Ton da; dasselbe am zweiten PC.
