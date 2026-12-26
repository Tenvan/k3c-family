# B-1468 · Ein Lauf der Plattform-Tests stürzte unter Doppellast mit Heap-Fehler ab

- **Domäne:** PLAT
- **Typ:** Problem
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Aus NW10.7: Ein Lauf von `task rust:test` brach unter Doppellast in `k3c-platform --lib` mit `STATUS_HEAP_CORRUPTION` ab. Acht Einzelläufe und der volle Lauf danach waren grün. Ursache offen.

## Ziel

Die Ursache ist bekannt oder der Fehler nachweislich nicht mehr auslösbar.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Lauf unter Last wiederholen und den auslösenden Test eingrenzen.

## Nicht-Ziele

Was ausdrücklich nicht dazugehört, mit Ticket-Nummer, falls es später kommt.

## Regeln und Einschränkungen

Regeln aus `CLAUDE.md`, Entscheidungen (`docs/decisions/`), Domäne, Komplexitäts-Budget, Verträge (Protokoll, Spielstand).

Planungsangaben für die Arbeitswellen (`docs/arbeitsweise.md` › Parallelität und Wellen), je eine Zeile, Werte ohne Freitext; Pflicht ab `Spec: freigegeben`:

- **Bereich:** `pfad/**`, `pfad/datei.go` (alle Dateien, die das Ticket anfasst; Sammeldateien wie `docs/backlog/README.md` nicht nennen)
- **Abhängig von:** – (nur IDs: B-000, SP00, SP00.1; der andere Stand muss erledigt und gemergt sein)
- **Braucht 🧑:** – (oder Freigabe | Entscheidung | Abnahme | Gerät; `–` heißt vollständig autonom)
- **Größe:** S (S = eine Session, M = zwei bis drei, L = vor der Freigabe in Tickets je Teil zerlegen)
- **Sperre:** – (oder golden | protokoll | spielstand | deps | taskfile | exe)

## Beispiele

Typische Situation → erwartetes Ergebnis. Passt nichts: `nicht relevant` mit Grund.

## Ausnahme- und Fehlerfälle

Ungültige oder seltene Situation → gewolltes Verhalten. Passt nichts: `nicht relevant` mit Grund.

## Akzeptanzkriterien

- **AC-01** Die Ursache ist benannt und behoben, oder 50 Läufe unter Last bleiben grün.

## Offene Fragen

keine

26.12.: AC-01 erfüllt. 120 Läufe von `k3c-platform --lib`, je vier gleichzeitig: alle grün. Kein Fehler ausgelöst, Ursache bleibt unbekannt; bei Wiederholung neues Ticket.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
