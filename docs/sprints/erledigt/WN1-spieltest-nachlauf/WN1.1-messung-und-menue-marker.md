# WN1.1 · Frame-Messung mit Spieltest und Marker im Menü

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn1/1-messung-menue-marker
- **Abhängig von:** –
- **Tickets:** B-1221, B-1242
- **Kriterien:** AC-01, AC-02

## Ziel

`--playtest` lässt sich mit der Frame-Messung kombinieren, und Marker im Menü zeigen Rückmeldung samt Ort.

## Kontext

`rust/crates/k3c-game/src/game/run.rs` schaltet `--playtest` bei `--measure` ab (um Zeile 50). Marker ohne Sitz: `playtest/mod.rs` um Zeile 195–206, Test `marker_ohne_spiel_im_menue` in `playtest/tests.rs`; „Markiert“ wird nur in Spielzellen gezeichnet (`game/run.rs` um 141–145, `hud/rec.rs`). Specs: B-1221 (AC-03), B-1242.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/playtest/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/src/hud/**`

## Nicht-Ziele

Kein neues Dateiformat außer einem Kontextfeld; keine Sim-/Balance-Läufe.

## Schritte

1. Test zuerst: Messung und Spieltest zusammen, Menü-Marker.
2. Umsetzen.
3. Frame-Messung mit und ohne `--playtest` (kurzer Lauf) und Werte notieren.

## Fertig, wenn

- [ ] AC-01: Tests grün, Vergleichswerte im Ergebnis (oder `blockiert` mit Grund, wenn ohne Fenster nicht messbar).
- [ ] AC-02: Tests grün.

## Prüfen

```bash
task check:diff
```

## Ergebnis

- **AC-01** umgesetzt und geprüft: `--playtest` wirkt mit `--measure` (Wegwerf-Ordner, kein Fragebogen, gleicher Fenstermodus; Tests `game/run_tests.rs`). Messung Release, `--seed wn1 --players 2 --measure 15 --warmup 3 --novsync`, je 3 Läufe: max ohne 17,66 ms, mit 17,68 ms (Mittel) – kein messbarer Unterschied. Nicht gemessen: Pad-Marker mit Spielstand, laufende Aufnahme, Nacht/Last.
- **AC-02** umgesetzt, geprüft mit Unit- und Zeichenlisten-Tests (`playtest`, `hud/rec_tests.rs`): Menü-Marker zeigen „Markiert“ und tragen das Feld `menu`. Sichtprüfung 🧑 offen.
- Review (getrennter Agent): Befund Vollbild beim Messen behoben vor dem Commit.
