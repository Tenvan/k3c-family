# B-1461 · Beim Bezahlen wirft der Monarch die Münze sichtbar hinüber

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Bezahlen (Banner, Gebäude) erscheint die Münze nur im Feld.

## Ziel

Wie in K2C wirft der Monarch die Münze sichtbar hinüber.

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

- **AC-01** Jede bezahlte Münze fliegt im Bogen vom Monarchen zum Ziel und füllt dort das Feld (Beobachtung am PC, beide Spieler).

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Aufnahme 2026-12-26-3: 00:15:18–00:15:33.

2026-12-27: umgesetzt (PR 983, NW22.1), Münzflug nicht im Spiel geprüft. Abnahme durch Ralf offen.

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: muenze-wohin). Befunde daraus werden neue Tickets.
