# B-1321 · Der Pagode fehlt eine Plattform für die Turmschützen, der Skin bleibt aus

- **Domäne:** PAP
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** PN1
- **Projekt:** NAC
- **Erstellt:** 2026-12-05
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

WN2.5 setzte `gebaeude-paper/turm` → `gebaeude-paper/pagode` in Sengoku. Review: Die Turmschützen stehen fest auf Zinnenhöhe (`TOWER_LIFT`, `actors/figures.rs`), die Pagode hat dort keine Plattform; die Schützen schweben über der Spitze. Der Skin ist darum nicht gesetzt.

## Ziel

Sengoku zeigt die Pagode als Turm, die Schützen stehen sichtbar auf ihr.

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

- **AC-01** Pagode mit Plattform auf Zinnenhöhe (Asset) oder eine Höhe je Skin; Skin in Sengoku gesetzt, `world_check` ohne Fehler.
- **AC-02** Sichtprüfung 🧑 am PC.

## Offene Fragen

- Asset ändern oder Höhe je Skin? Default: Asset (Lane zweit).

## Notizen

Übernimmt den Turm-Skin aus B-996.
