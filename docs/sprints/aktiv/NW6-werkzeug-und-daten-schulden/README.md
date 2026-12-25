# NW6 · DEV, SIM, INF, PLAT · Werkzeug- und Daten-Schulden: Planung, Abbruch je Lauf, Welt-Schalter, stillgelegte Tests, Speicher der Workbench

- **Status:** aktiv
- **Projekt:** NAC
- **Domäne:** DEV, SIM, INF, PLAT
- **Reife:** bereit
- **Tickets:** B-895, B-1155, B-1276, B-1282, B-1330, B-1376, B-1409, B-1429
- **Start-Commit:** – (wird beim Aktivieren gesetzt: `git rev-parse --short origin/develop`)
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung; Tickets umverteilt 2026-12-25, Claude

## Ausgangslage

Kleine Lücken in Planung, Daten und Tests. Am 2026-12-24 am Code geprüft: Die Datenprüfungen aus Go sind vollständig, der Rest gilt.

## Ziel

Planung lehnt falsche Angaben ab, Welt-Dateien sagen selbst, was eine Welt kann. Am Ende sichtbar: `plan_create` legt Tickets sofort eingeplant an.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC; Umsetzung Claude.

## Anforderungen

- B-895 › Anforderungen
- B-1155 › Anforderungen
- B-1276 › Anforderungen
- B-1282 › Anforderungen
- B-1330 › Anforderungen
- B-1376 › Anforderungen
- B-1409 › Anforderungen
- B-1429 › Anforderungen

## Nicht-Ziele

Balancing-Läufe, neue Werte.

## Regeln und Einschränkungen

Läuft auf dem Second Worker (`Lane: zweit`). Keine Entscheidung zu Grafik oder Klang (`docs/arbeitsweise.md` › Second Worker). `testdata/` bleibt eingefroren, Ausnahmen nennt das Ticket.

- **Bereich:** `rust/tools/crates/{k3c-workbench,k3c-studio}/src/**`, `testdata/planung/**`, `docs/vorlagen/ticket.md`, `tools/k3c-workbench/frontend/src/**`, `tools/{preview,ruletable}/**`, `rust/crates/{k3c-balance,k3c-data,k3c-sim}/**`, `rust/crates/k3c-game/**`, `data/**`, `docs/rules/**`, `tests/**`
- **Abhängig von:** –
- **Braucht 🧑:** Abnahme
- **Sperre:** –

## Beispiele

Siehe Tickets.

## Ausnahme- und Fehlerfälle

Siehe Tickets.

## Akzeptanzkriterien

- **AC-01** Planung prüft den Sprint und legt Tickets eingeplant an (B-1276/AC-01, AC-02, B-1330/AC-01).
- **AC-02** Abbruch nach jedem Lauf (B-1282/AC-01).
- **AC-03** Welt-Dateien führen ihre Schalter selbst (B-1155/AC-01 bis AC-03).
- **AC-04** Kein Test wartet mehr auf einen erledigten Sprint (B-1409/AC-01, AC-02).
- **AC-05** Die Workbench bleibt nach einer Stunde unter 500 MiB (B-895/AC-02).
- **AC-06** Regeltexte passen zum heutigen Spiel (B-1429/AC-01, AC-02).
- **AC-07** Die Hänger beim Anzeigen sind auf dem zweiten Rechner gemessen (B-1376/AC-01).

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| NW6.1 | `NW6.1-planung-sprint-pruefen.md` | Umsetzung | autonom | fertig |
| NW6.2 | `NW6.2-stillgelegte-sim-tests.md` | Umsetzung | autonom | fertig |
| NW6.3 | `NW6.3-regeltexte-heute.md` | Umsetzung | autonom | fertig |
| NW6.4 | `NW6.4-haenger-anzeigen-messen.md` | Umsetzung | autonom | verworfen |
| NW6.5 | `NW6.5-workbench-speicher-messen.md` | Umsetzung | autonom | verworfen |
| NW6.6 | `NW6.6-abbruch-je-lauf.md` | Umsetzung | autonom | fertig |
| NW6.7 | `NW6.7-welt-schalter-simulation.md` | Umsetzung | autonom | fertig |
| NW6.8 | `NW6.8-welt-schalter-werkzeuge.md` | Umsetzung | autonom | fertig |
| NW6.9 | `NW6.9-review.md` | Review | autonom | fertig |

Entwurf, Dateien entstehen vor dem Aktivieren:

- Planung: Sprint-Prüfung und Status (AC-01)
- Abbruch je Lauf (AC-02)
- Welt-Schalter (AC-03)
- Ablauf-Test Niederlage und stillgelegte Tests (AC-04, AC-05)
- Speichermessung der Workbench (AC-06)
- Review (AC-01 bis AC-06)

## Abnahme

2026-12-25, Claude (Second Worker): AC-01, AC-02, AC-03 und AC-06 durch Tests belegt (Ergebnisse NW6.1 bis NW6.9). AC-04 bis auf drei Tests in `hud/story_tests.rs`, die auf B-1102 warten.
Behoben: fünf ruhende Tests in `k3c-game/src/props` laufen wieder, alte Goldpreise des Hub-Ausbaus in `stufen.md`.
AC-05 und AC-07 entfallen, 🧑 hat die Messungen verworfen (NW6.4, NW6.5).
Der Sprint bleibt aktiv: Abnahme von B-1429 durch Ralf, Entscheidung zu B-895 und B-1376. Kein Lauf für Sim, Balance oder Gen nötig.
