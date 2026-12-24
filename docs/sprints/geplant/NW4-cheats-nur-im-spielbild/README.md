# NW4 · CLI · Cheats nur im Spielbild: neuer Look, F4-Fenster und Dungeon-Master-Reste entfernen

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** CLI
- **Reife:** Entwurf
- **Tickets:** B-1399, B-1400, B-1401
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Zwei Wege zu denselben Cheats (Menü F9, Fenster F4) und Reste der Seite `/dm`. Ralf hat am 2026-12-24 entschieden: nur das Menü im Spielbild, im neuen Look, mit kleinerer Schrift.

## Ziel

Ein Cheat-Menü, das zum Spiel passt und das Bild frei lässt. Am Ende sichtbar: F9 im gemalten Look, das Paket enthält eine EXE.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1399 › Anforderungen
- B-1400 › Anforderungen
- B-1401 › Anforderungen

## Nicht-Ziele

Neue Cheats in der Simulation.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/crates/k3c-game/src/devtools/**`, `rust/crates/k3c-game/src/hud/**`, `rust/crates/k3c-game/src/devwin/**`, `rust/crates/k3c-game/src/game/**`, `rust/crates/k3c-game/src/view/devkeys.rs`, `rust/crates/k3c-devwin/**`, `rust/crates/k3c-devproto/**`, `rust/crates/k3c-room/src/room/**`, `rust/Taskfile.yml`, `.github/workflows/ci.yml`, `tools/rustpaket/**`, `docs/protocol.md`
- **Abhängig von:** NW3
- **Braucht 🧑:** Freigabe, Abnahme
- **Sperre:** deps

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Das Menü trägt den neuen Look, kleinere Schrift und die fehlenden Einträge (B-1399/AC-01, AC-02, AC-03).
- **AC-02** Das F4-Fenster ist entfernt (B-1400/AC-01, AC-02).
- **AC-03** Kein Rest der Dungeon-Master-Seite (B-1401/AC-01, AC-02).
- **AC-04** 🧑 Ralf nimmt das Menü am Fernseher ab (B-1399/AC-04).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Cheat-Menü im neuen Look mit fehlenden Einträgen (AC-01)
- F4-Fenster entfernen (AC-02)
- Dungeon-Master-Reste entfernen (AC-03)
- Review (AC-01 bis AC-04)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
