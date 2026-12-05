# WN1.1 · Frame-Messung mit Spieltest und Marker im Menü

- **Status:** in Arbeit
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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
