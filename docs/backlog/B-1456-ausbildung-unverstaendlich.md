# B-1456 · Was „Geselle ausbilden“ und „Baumeister ausbilden“ bewirken, ist nicht zu erkennen

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW18
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahmetest 26.12.: An der Werkstatt stehen „Geselle ausbilden“ und später „Baumeister ausbilden“. Was das kostet und bewirkt, ist nicht zu erkennen; Ralf vermutet Fehler („da stimmt was hinten und vorne nicht“).

## Ziel

Ralf kennt die Wirkung der Ausbildung, und sie verhält sich so wie gedacht.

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

- **AC-01** Die Wirkung jeder Ausbildung ist im Chat erklärt und gegen die Regeln in docs/rules/ geprüft; Abweichungen sind behoben oder als Ticket festgehalten.
- **AC-02** Am Gebäude steht in einem Satz, was die Ausbildung bringt.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Aufnahme 2026-12-26-3: 00:05:51–00:06:02, 00:15:50–00:16:09. Kann mit B-1452 zusammenhängen (vermutet).
