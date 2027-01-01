# B-1471 · Auf einer frischen Insel stehen keine Landstreicher am Lager

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 26.12. (Sprachanruf): „im Lager kommen jetzt gar keine Einsiedler mehr. Ich wollte eigentlich 2 jeden Tag haben und jetzt sind gar keine mehr da.“ Gemeint sind vermutlich die Landstreicher am Lager (`recruitCamp.perDay` 2, B-1246). Ursache aus dem Code, nicht im Spiel nachgestellt: B-1469 leert beim kleinen Anfang alle Truppen, auch die am Lager (`island/founding.rs` › `begin`), und vor der Gründung läuft kein Morgengrauen (`world/cycle.rs`), also auch kein Nachschub.

## Ziel

Ralf (26.12.): „ganz klare Vorgabe beim Start“: 3 Landstreicher am leeren Startplatz und an jedem Lager der Karte 2, die abgeholt werden können (Beispiel erste Karte: zusammen 7). Zwei neue je Tag, vor und nach der Gründung.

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

- **AC-01** Test: Auf einer frischen Insel stehen am Lager zwei Landstreicher, zusätzlich zu den drei am Bauplatz.
- **AC-02** Test: Vor der Gründung kommt im Morgengrauen Nachschub ans Lager.
- **AC-03** 🧑 Ralf sieht im Spiel Landstreicher am Lager.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

2026-12-27: umgesetzt mit Tests (PR 983, NW21.1). Abnahme durch Ralf offen (AC-03).

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: lager). Befunde daraus werden neue Tickets.
