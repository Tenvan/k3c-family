# WN2.1 · Welt-Events nur wo sie wirken, Tests nachziehen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn2/1-welt-events
- **Abhängig von:** –
- **Tickets:** B-1268, B-991, B-992
- **Kriterien:** AC-01, AC-02

## Ziel

Welt-Events stehen nur im Zustand, wo sie wirken, auch schon in der Dämmerung ankündbar; die fehlenden Tests zu Überfall, Sandsturm und Nebel sind da.

## Kontext

`rust/crates/k3c-sim/src/world/state_mirror.rs` (um 28–37) füllt `night_events` ohne Filter; Bedingungen in `events/storm.rs`; `events/moon.rs` liefert night_events nur in Phase Nacht. Tests in `events/storm_tests.rs`. `docs/rules/bosse.md` um Zeile 46 nennt veraltet `data/events.json` / `overrides › events` (richtig: `data/welt-events.json` bzw. `welt-events`). Specs B-1268, B-991 (AC-02, AC-03), B-992 (AC-03), B-995 (Dämmerung).

## Erlaubte Dateien

- `rust/crates/k3c-sim/**`
- `docs/rules/bosse.md`

## Nicht-Ziele

Werte ändern (`data/welt-events.json`), Spielstand-Format, Golden.

## Schritte

1. Tests zuerst (B-1268, B-991, B-992).
2. Filter umsetzen.
3. Prüfen, was das Spiel für die Dämmerungs-Ankündigung der Welt-Events braucht; falls es ein Zustandsfeld braucht, das abgeleitet (nicht gespeichert) ergänzen.
4. bosse.md korrigieren.

## Fertig, wenn

- [ ] AC-01, AC-02 mit Tests grün, kein Golden geändert.

## Prüfen

```bash
task check:diff
```

## Ergebnis

- **AC-01** umgesetzt, geprüft (Filter-Tests, `check:diff`): `night_events` führt Welt-Events nur wo sie wirken; Vollmond/Blutmond unverändert. Neu: abgeleitetes Feld `dusk_events` (nicht gespeichert).
- **AC-02** geprüft: neue Tests zu Lohn, ohne Portale, Vollmond-Überlagerung, gleicher Seed. Review (getrennter Agent) ohne Befund.
