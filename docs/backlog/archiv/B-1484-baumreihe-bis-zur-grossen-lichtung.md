# B-1484 · Eine Baumreihe reicht bis zur nächsten größeren Lichtung

- **Domäne:** SIM
- **Typ:** Problem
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

Beim Spielen mit eingeblendeten Baumreihen (grüne Flächen) erscheinen nah beieinander liegende Baumgruppen als eigene Reihen; an einem kleinen Lichtungsrand lässt sich nicht markieren, am Rand der großen Lichtung beim Hafen schon.

## Ziel

Alle Bäume bis zur nächsten größeren Lichtung bilden eine Baumreihe. Je Lichtung lassen sich auf jeder Seite 2 bis 3 Bäume zugleich markieren, nicht 3 insgesamt.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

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

- **AC-01** Kleine Lücken im Wald trennen keine Baumreihe (Test).
- **AC-02** An jeder größeren Lichtung lassen sich links und rechts unabhängig voneinander Bäume markieren; Markierungen an einer Seite sperren die andere nicht (Test).

## Offene Fragen

2 oder 3 je Seite (🧑)? Ab welcher Breite ist eine Lichtung „größer“ (🧑)?

## Notizen

Zuruf während der Abnahme am 2026-12-27, Bilder der Aufnahme-Taste 09:53. Zuerst prüfen, was die grünen Flächen zeigen (Waldstücke oder Reihen nach B-1455).
