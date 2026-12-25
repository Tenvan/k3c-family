# NW6 · INF · Werkzeug- und Daten-Schulden: Planung, Abbruch je Lauf, Welt-Schalter, stillgelegte Tests, Speicher der Workbench

- **Status:** geplant
- **Projekt:** NAC
- **Domäne:** INF
- **Reife:** Entwurf
- **Tickets:** B-895, B-1155, B-1276, B-1282, B-1328, B-1330, B-1409, B-1429
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung

## Ausgangslage

Kleine Lücken in Planung, Daten und Tests. Am 2026-12-24 am Code geprüft: Die Datenprüfungen aus Go sind vollständig, der Rest gilt.

## Ziel

Planung lehnt falsche Angaben ab, Welt-Dateien sagen selbst, was eine Welt kann. Am Ende sichtbar: `plan_create` legt Tickets sofort eingeplant an.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-1276 › Anforderungen
- B-1330 › Anforderungen
- B-1282 › Anforderungen
- B-1155 › Anforderungen
- B-1328 › Anforderungen
- B-1409 › Anforderungen
- B-895 › Anforderungen
- B-1429 › Anforderungen

## Nicht-Ziele

Balancing-Läufe, neue Werte.

## Regeln und Einschränkungen

Entscheidung 015.

- **Bereich:** `rust/tools/crates/k3c-workbench/src/**`, `testdata/planung/**`, `docs/vorlagen/ticket.md`, `rust/crates/k3c-balance/src/**`, `rust/crates/k3c-game/src/props/**`, `rust/crates/k3c-game/src/audio/atlas_tests.rs`, `tools/k3c-workbench/frontend/src/**`, `rust/crates/k3c-game/src/runs/tune.rs`, `rust/crates/k3c-game/tests/**`, `data/**`, `rust/crates/k3c-data/**`, `rust/crates/k3c-sim/**`
- **Abhängig von:** NW12
- **Braucht 🧑:** Freigabe
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Planung prüft den Sprint und legt Tickets eingeplant an (B-1276/AC-01, AC-02, B-1330/AC-01).
- **AC-02** Abbruch nach jedem Lauf (B-1282/AC-01).
- **AC-03** Welt-Dateien führen ihre Schalter selbst (B-1155/AC-01, AC-02, AC-03).
- **AC-04** Der Ablauf-Test deckt Niederlage und Hauptmenü ab (B-1328/AC-01, AC-02).
- **AC-05** Kein Test wartet mehr auf einen erledigten Sprint (B-1409/AC-01, AC-02).
- **AC-06** Die Workbench bleibt nach einer Stunde unter 500 MiB (B-895/AC-02).
- **AC-07** Regeltexte passen zum heutigen Spiel (B-1429/AC-01, AC-02).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|

Entwurf, Dateien entstehen vor dem Aktivieren:

- Planung: Sprint-Prüfung und Status (AC-01)
- Abbruch je Lauf (AC-02)
- Welt-Schalter (AC-03)
- Ablauf-Test Niederlage und stillgelegte Tests (AC-04, AC-05)
- Speichermessung der Workbench (AC-06)
- Review (AC-01 bis AC-06)

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
