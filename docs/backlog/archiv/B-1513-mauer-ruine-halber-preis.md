# B-1513 · Eingerissene Mauern sollen als Ruine bleiben und zum halben Preis repariert werden

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-27
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude (am Code geprüft)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Eingerissene Mauern müssen von vorn gebaut werden (Abnahme 2026-12-27, 00:02:47).

## Ziel

Die Ruine bleibt stehen und wird zum halben Preis der Stufe wieder aufgebaut.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Entscheidung (autonom): „Preis der Stufe“ ist der halbe Preis der Stufe, die die Mauer zuletzt hatte (Stufe 1: halber Baupreis; Stufe n: halber Preis des Ausbaus auf n), je Gut aufgerundet.
- Nur Mauern, nur native Regeln; neues Spielstand-Feld `fallen` (fehlt = keine Ruine, alte Stände laden unverändert).
- Referenz `testdata/rust/e2e/flow.json`: Hash der Station „niederlage“ nachgezogen (gleicher Takt), weil gefallene Mauern ihre Stufe merken.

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

- **AC-01** Eine eingerissene Mauer bleibt als Trümmer stehen und kostet den halben Preis ihrer Stufe.
- **AC-02** Nach dem Wiederaufbau hat sie ihre alte Stufe und deren HP.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
