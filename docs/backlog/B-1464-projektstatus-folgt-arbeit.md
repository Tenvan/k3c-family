# B-1464 · Ein Projekt, an dem gearbeitet wird, ist aktiv; ein abgearbeitetes wird erledigt

- **Domäne:** DEV
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW20
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Die Projektseite zeigt „inaktiv“ für Status aktiv ohne offenen Sprint (tools/k3c-workbench/frontend/src/planning/planning.ts). plan_set zieht den Projektstatus nicht nach: GML blieb so stehen, obwohl alle vier Sprints erledigt waren (am 26.12. von Hand auf erledigt gesetzt).

## Ziel

Der Projektstatus stimmt ohne Handarbeit.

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

- **AC-01** Bekommt ein nicht aktives Projekt Arbeit (Sprint oder Session wird aktiv, neuer Sprint oder neues Ticket), setzt plan_set bzw. plan_create es auf aktiv (Test).
- **AC-02** Wird der letzte offene Sprint eines Projekts erledigt und sind keine Ziel-Tickets offen, setzt plan_set das Projekt auf erledigt und nennt das in der Antwort (Test).

## Offene Fragen

Soll ein Projekt ohne offenen Sprint automatisch erledigt werden oder nur ein Hinweis erscheinen? Default: automatisch, mit Meldung.

## Notizen

Ralfs Meldung im Chat am 26.12.
