# B-1276 · Ein Ticket nimmt nur einen vorhandenen Sprint an

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW6
- **Projekt:** RSU
- **Erstellt:** 2026-11-25
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Erfassen der Golden-Fälle (RU68.2) aufgefallen: `plan_set B-001 Sprint ZZ9` auf ein Ticket nimmt eine Sprint-ID an, die es nicht gibt, und schreibt sie in Ticket und Index. Das Projekt prüft dieselbe Funktion (`checkProjectRef`, Meldung `unbekanntes Projekt`), den Sprint nicht (`tools/k3c-workbench/internal/planning/edit.go` Set, `create.go` createTicket). Golden: `testdata/planung/ticket-sprint-unbekannt-akzeptiert` (hält den Ist-Stand) und `fehler-ticket-projekt-unbekannt`.

## Ziel

Kein Ticket hängt an einem Sprint, den es nicht gibt.

## Beteiligte und Zielgruppen

Entwicklung: Ralf und Claude.

## Anforderungen

- `plan_set` und `plan_create` lehnen eine unbekannte Sprint-ID ab, mit klarer Meldung wie beim Projekt.

## Nicht-Ziele

Bestehende Tickets nachträglich ändern.

## Regeln und Einschränkungen

Klasse A. Das Beispiel `testdata/planung/ticket-sprint-unbekannt-akzeptiert` wird mit angepasst.

- **Bereich:** `rust/tools/crates/k3c-workbench/src/planning/**`, `testdata/planung/**`
- **Abhängig von:** –
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** –

## Beispiele

`plan_set` mit Sprint `NW99` wird abgelehnt, die Meldung nennt die unbekannte ID.

## Ausnahme- und Fehlerfälle

Erledigte Sprints gelten als vorhanden.

## Akzeptanzkriterien

- **AC-01** Test: Unbekannter Sprint wird abgelehnt, die Datei bleibt unverändert.
- **AC-02** Test: Vorhandener Sprint und „–“ bei erledigten Tickets gehen weiter.

## Offene Fragen

keine

## Notizen

2026-12-24, NAC aufgeräumt: Frage entschieden: ablehnen, das folgt aus der Regel „keine ungeplanten Tickets“ (2026-11-14).
