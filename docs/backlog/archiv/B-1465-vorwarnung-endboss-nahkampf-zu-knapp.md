# B-1465 · Aus dem Nahkampf reicht die Vorwarnung gegen die Endbosse nicht zum Ausweichen

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** TI2
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** autonom, Claude (Auftrag 🧑 2027-01-01)
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Review NW7 am 26.12., gerechnet aus data/bosses.json und data/monarch.json, nicht gespielt: Vorwarnung 0,7 s, Gehen 5 Units/s, Sprint 9 Units/s, Beschleunigung 8. Die Flächenschläge der Endbosse haben Radius 5 um den Boss. Wer im Nahkampf steht (etwa 1,5 Units), braucht 3,5 Units und schafft mit 0,25 s Reaktion auch im Sprint nur etwa 3. Gegen Radius 3 (Trollkönig) reicht es knapp.

## Ziel

Ausholen sehen und wegreiten lohnt sich auch gegen die Endbosse.

## Beteiligte und Zielgruppen

Wer spielt, entwickelt, betreibt oder entscheidet (🧑)? Keine Verantwortlichen erfinden.

## Anforderungen

- Ralf entscheidet zuerst nach dem Anspielen, ob es zu knapp ist; dann Vorwarnzeit oder Radius in data/bosses.json.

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

- **AC-01** 🧑 Ralf kommt aus dem Nahkampf mit Sprint aus der Warnfläche.

## Offene Fragen

keine

## Notizen

2027-01-01: Entscheidung 🧑 2026-12-31: länger vorwarnen. Endbosse holen 1,2 statt 0,7 s aus. Test `aus_dem_nahkampf_entkommt_man_jedem_endboss`: Aus 1,5 Units Abstand entkommen zwei Könige mit 0,25 s Reaktion jeder Fläche aller fünf Endbosse.

Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: endboss-warnung). Befunde daraus werden neue Tickets.
