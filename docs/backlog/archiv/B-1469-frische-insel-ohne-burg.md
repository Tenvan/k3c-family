# B-1469 · Eine frische Insel beginnt nur mit Bauschild, Münzhaufen und drei Landstreichern

- **Domäne:** SIM
- **Typ:** Idee
- **Prio:** hoch
- **Umgebung:** offline
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-26 Ralf im Gespräch ("bau es gleich so ein")
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Eine neue Insel beginnt heute gleich mit der Burg. Ralf am 26.12. im Gespräch (aus dem Abnahmetest, in der Aufnahme nicht enthalten): „Ich wollte dass eine frische Insel nicht gleich mit der Burg beginnt, sondern nur mit dem Baustellenschild für 3 Gold, einen Haufen Münzen der dort rumliegt, und drei freie Landstreicher.“

## Ziel

Der Anfang einer Insel ist der erste Bau: Münzen aufsammeln, Landstreicher anwerben, die Burg gründen.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Eine frische Insel hat keine Burg, nur ein Baustellenschild; die Gründung kostet 3 Gold.
- Der Monarch startet ohne Gold. Das Startkapital liegt am Bauplatz: ein Goldhaufen und ein Holzstapel („das Startkapital hat der Player nicht im Inventar automatisch, das liegt dort rum“, Ralf am 26.12.).
- Sobald die Burg gegründet ist, holen die Handwerker das Startkapital.
- Drei freie Landstreicher sind da, sonst keine eigenen Leute.
- Vorgaben ohne Rückfrage: Münzen sammelt der Monarch wie heute beim Drüberreiten auf; vor der Gründung kommen keine Wellen; nur das neue Spiel bzw. die erste Ebene einer neuen Insel beginnt so.
- Funktioniert mit zwei Spielern; alte Spielstände laden mit Burg; nur native Regeln.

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

keine (Vorgaben oben, Ralf prüft im Spiel)

## Notizen

26.12.: umgesetzt, AC-01 und AC-02 per Test. AC-03 von Ralf im Gespräch abgenommen („Ich schließe B-1469 als abgenommen ab“). Gewählte Vorgaben: Der Monarch nimmt höchstens 6 Münzen selbst vom Haufen (3 Schild, 3 Landstreicher), fürs Schild füllt sich der Haufen nötigenfalls nach; Handwerker tragen Holz ins Lager und Gold zur Burg, dort nimmt der Monarch es; vor der Gründung keine anderen Bauplätze und keine Wellen auf der Oberfläche; nach der Gründung liegen 3 Hämmer vor der Burg. Balancing nicht betrachtet.
