# B-1469 · Eine frische Insel beginnt nur mit Bauschild, Münzhaufen und drei Landstreichern

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Eine neue Insel beginnt heute gleich mit der Burg. Ralf am 26.12. im Gespräch (aus dem Abnahmetest, in der Aufnahme nicht enthalten): „Ich wollte dass eine frische Insel nicht gleich mit der Burg beginnt, sondern nur mit dem Baustellenschild für 3 Gold, einen Haufen Münzen der dort rumliegt, und drei freie Landstreicher.“

## Ziel

Der Anfang einer Insel ist der erste Bau: Münzen aufsammeln, Landstreicher anwerben, die Burg gründen.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Eine frische Insel hat keine Burg, nur ein Baustellenschild; der Bau kostet 3 Gold.
- Beim Schild liegt ein Haufen Münzen zum Aufsammeln.
- Drei freie Landstreicher sind da.
- Funktioniert mit zwei Spielern; alte Spielstände laden unverändert; nur native Regeln, die eingefrorenen Vergleichsdaten bleiben.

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

- **AC-01** Test: Ein neues Spiel hat keine Burg, ein Bauschild für 3 Gold, einen Münzhaufen und drei Landstreicher.
- **AC-02** Test: Mit 3 Gold entsteht die Burg der ersten Stufe, danach läuft alles wie heute.
- **AC-03** 🧑 Ralf gefällt der Anfang im Spiel.

## Offene Fragen

- Wie viele Münzen liegen im Haufen (Vorschlag: 8), und hat der Monarch zusätzlich Startgold?
- Gilt das auch für weitere Ebenen und Inseln oder nur für das neue Spiel?
- Kommen ohne Burg schon Gegner in der ersten Nacht?

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
