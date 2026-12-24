# B-1400 · Das eigene Cheat-Fenster (F4) ist entfernt

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW4
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Neben dem Menü im Spielbild gibt es ein zweites Programm `k3c-devwin.exe` (F4, `--devwin`, `K3C_DEVWIN=1`) mit eigener Verbindung zum Spiel. Ralf am 2026-12-24 im Dialog: „Nur im Spielbild“.

## Ziel

Ein Weg für Cheats, ein Programm im Paket, kein Win32-Code mit `unsafe` mehr.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- Die Crates `k3c-devwin` und `k3c-devproto`, der Ordner `rust/crates/k3c-game/src/devwin/`, `game/devwinhost.rs`, die Taste F4 und beide Startschalter sind entfernt.
- Paket, Größenprüfung, Lizenzliste, CI und Taskfile kennen die EXE nicht mehr; die Abhängigkeit `windows` entfällt, soweit sie nur dort gebraucht wird.
- `CLAUDE.md`, `docs/standards/rust-port.md`, Tastenübersicht und Codemaps sind nachgezogen.

## Nicht-Ziele

Cheats selbst entfernen; F9, F10 und F1 bleiben.

## Regeln und Einschränkungen

Erst entfernen, wenn das Menü die fehlenden Einträge hat.

- **Bereich:** `rust/crates/k3c-devwin/**`, `rust/crates/k3c-devproto/**`, `rust/crates/k3c-game/src/devwin/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/view/devkeys.rs`, `rust/Cargo.toml`, `rust/Cargo.lock`, `rust/Taskfile.yml`, `Taskfile.yml`, `.github/workflows/ci.yml`, `tools/rustpaket/**`, `CLAUDE.md`, `docs/standards/rust-port.md`
- **Abhängig von:** B-1399
- **Braucht 🧑:** –
- **Größe:** M
- **Sperre:** deps

## Beispiele

`task build` erzeugt genau eine EXE im Paket.

## Ausnahme- und Fehlerfälle

F4 und `--devwin`: F4 ist unbelegt, der unbekannte Schalter ergibt die übliche Fehlermeldung. Eine alte `k3c-devwin.exe` im Paketordner räumt der Bau weg.

## Akzeptanzkriterien

- **AC-01** Suche nach `devwin` und `devproto` in Code, Taskfiles und CI ohne Treffer.
- **AC-02** Spiel, Tests und Lint sind grün, das Paket enthält nur `k3c-game.exe`.

## Offene Fragen

keine

## Notizen

–
