# WN3 · DEV · Werkzeug-Nachlauf aus WZ60, WZ61, WZ63

- **Status:** aktiv
- **Projekt:** WZN
- **Domäne:** DEV
- **Reife:** bereit
- **Tickets:** –
- **Start-Commit:** 50f825540
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude, 2026-12-05

## Ausgangslage

WZ60, WZ61 und WZ63 sind geschlossen. Prüfung 2026-12-05: B-1311 offen; B-1007 im Code erledigt; B-1022 und B-1227 überholt; B-895, B-1226, B-1286 brauchen Ralf.

## Ziel

Die Workbench-Tests hängen nicht an einem cmd-AutoRun, und der Ticketstand stimmt mit dem Code überein.

## Beteiligte und Zielgruppen

Ralf (🧑) und Claude bei Prüfläufen.

## Anforderungen

`B-1311 › Anforderungen`.

## Nicht-Ziele

Läufe und Sichtprüfungen, die Ralf braucht (B-895, B-1226, B-1286).

## Regeln und Einschränkungen

AutoRun und Registry des Rechners bleiben unverändert.

- **Bereich:** `rust/tools/crates/k3c-workbench/src/taskrun/**`, `rust/tools/crates/k3c-workbench/src/app/tasks_tests.rs`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Sperre:** –

## Beispiele

AutoRun gibt eine Zeile aus → der Test sieht nur „hallo“.

## Ausnahme- und Fehlerfälle

nicht relevant: Testrobustheit und Planung.

## Akzeptanzkriterien

- **AC-01** `B-1311/AC-01`.
- **AC-02** Jedes übernommene Ticket ist erledigt, mit Grund verworfen oder wartet nur noch auf Ralf.

## Offene Fragen

keine

## Sessions

| Nr. | Datei | Typ | Agent | Status |
|---|---|---|---|---|
| WN3.1 | `WN3.1-cmd-autorun-und-erledigtes.md` | Umsetzung | autonom | fertig |
| WN3.2 | `WN3.2-review.md` | Review | autonom | in Arbeit |

Bei `Reife: Entwurf` genügen Stichpunkte mit den Kriterien in Klammern statt Session-Dateien. Vor dem Aktivieren
wird jede Session als eigene Datei nach `docs/vorlagen/session.md` geschrieben. Keine eigenen Sim- oder
Balance-Sessions vor der Abnahme: Sim, Balance, Gen und `check:race` laufen im Abnahme-Ticket (B-742).

## Abnahme

Wird von der Review-Session (Doku-Sprint: letzte Session) ausgefüllt, höchstens fünf Zeilen: Datum, Kriterien
(Verweis auf Session-Ergebnisse), behobene Befunde, neue Tickets und das Abnahme-Ticket für Sim, Balance und Gen
(genau eins, `docs/arbeitsweise.md` › Sim, Balance und Gen). Bis dahin `–`.
