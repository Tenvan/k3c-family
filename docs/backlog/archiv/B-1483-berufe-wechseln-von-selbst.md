# B-1483 · Bürger holen sich Werkzeug selbst und wechseln je nach Bedarf zwischen den Berufen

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

Bergmann, Baumeister und Geselle bildet man einzeln an der Burg aus und bezahlt dafür.

## Ziel

Wie in K2C: Man baut Werkzeuge und Bögen; ein Landstreicher, der eine Münze bekommt, wird Bürger und holt sich, was bereitliegt. Bürger mit Werkzeug wechseln von selbst zwischen Bergmann, Baumeister und Geselle, je nachdem, wo gearbeitet werden muss.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Was das Ergebnis können muss, auch Qualität (deterministisch, 2+ Spieler, Leistung).

## Nicht-Ziele

Keine Ausbildung von Hand an der Burg mehr.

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

- **AC-01** Ein Bürger holt sich bereitliegendes Werkzeug ohne Zutun des Spielers.
- **AC-02** Ein Bürger mit Werkzeug übernimmt die anstehende Arbeit (abbauen, bauen, herstellen) und wechselt danach zur nächsten.
- **AC-03** Es gibt keine bezahlte Ausbildung zum Bergmann, Baumeister oder Gesellen mehr.
- **AC-04** Gilt mit zwei Monarchen wie mit einem (Test).

## Offene Fragen

–

## Notizen

Zuruf während der Abnahme am 2026-12-27. Umgesetzt: keine Ausbildung mehr; wer den Gürtel trägt, baut ab, baut und repariert im Tempo der Daten (die Tempo-Boni der Berufe entfallen damit für neue Bürger; Entscheidung Claude, Balancing später). Reihenfolge der Arbeiten unverändert. Ersetzt den Zweck von B-1481.
