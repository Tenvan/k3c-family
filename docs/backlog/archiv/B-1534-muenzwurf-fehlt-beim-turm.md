# B-1534 · Beim Turm ist beim Bezahlen kein Münzwurf zu sehen

- **Domäne:** CLI
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-28
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude (am Code geprüft)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahme 2026-12-28: Beim Mauerausbau sieht man den Münzwurf, beim Turm nicht; das Geld verschwindet einfach (Zuruf und Sprachmitschrift).

## Ziel

Der Turm zeigt das Bezahlen wie die Mauer.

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

- **AC-01** Beim Bezahlen am Turm ist der Münzwurf zu sehen.
- **AC-02** Bei jedem Ausbau (auch Turm) steht ein Gerüst über dem Gebäude.
- **AC-03** Auch beim Schildausbau ist die Münzanimation zum Einwerfen zu sehen.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Zuruf: „Turm wartet auf Bauer“, danach gebaut, aber nichts angezeigt.
