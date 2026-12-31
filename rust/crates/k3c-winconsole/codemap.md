# rust/crates/k3c-winconsole/

## Responsibility

Die Release-EXE des Spiels ist ohne Konsolenfenster gebaut (NW5.7, B-1141). Dieses Crate holt ihr beim Start aus einer Konsole deren Ausgabe zurück. Dazu öffnet es das Meldungsfenster bei einem Startfehler (B-1445). Eigenes Crate, weil der Windows-Aufruf `unsafe` braucht und `k3c-game` ohne bleibt.

## Design

- `src/lib.rs`: `attach_parent()` hängt den Prozess an die Konsole des Aufrufers, wenn stdout oder stderr kein Ziel hat; umgeleitete Ausgaben behalten ihr Ziel; der Rückgabewert meldet, ob es eine Ausgabe gibt. `show_error(titel, text)`: `MessageBoxW`. Unter Nicht-Windows leer.
- `src/joystick.rs`: Joystick-Schnittstelle (winmm) für den Switch Pro Controller: `device`, `read`, `refresh` (B-1575).
- `Cargo.toml`: `windows` nur unter Windows; eigene Lints (`unsafe_code = "deny"`, `lib.rs` erlaubt es).
- `tests/no_unsafe.rs`: hält `unsafe` aus dem Workspace heraus, außer hier und in `k3c-devwin/src/win32/`; dort trägt jede Stelle ein `// SAFETY:`.

## Integration

- Konsument: `k3c-platform/src/backend/switchpad.rs` (Controller), `k3c-game/src/main.rs`, erste Zeile von `main`, und `game/run.rs` (Entscheidung und Text in `game/alert.rs`).
