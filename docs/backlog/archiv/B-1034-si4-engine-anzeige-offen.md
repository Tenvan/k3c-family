# B-1034 · Engine und Anzeige der Reittiere je Welt sind nach Verwerfen von SI4.3 und SI4.4 ohne Ersatz

- **Domäne:** SIM
- **Typ:** Frage
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** KN1
- **Projekt:** NAC
- **Erstellt:** 2026-11-17
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

SI4.3 (Engine) und SI4.4 (Anzeige) sind verworfen, ohne Grund und ohne Ersatz-Session. AC-03 und AC-04 von SI4 sind damit offen; im Sprint-Branch liegen nur Regeltext (SI4.1) und Assets (SI4.2).

## Ziel

Welches Ergebnis, welcher Nutzen (oder welcher Schaden verschwindet)? Kein Umsetzungsschritt.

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

- **AC-01** Ralf entscheidet: Engine (B-970/AC-02 bis AC-09) und Anzeige (B-1000/AC-02, AC-03, AC-05) in neuen Sessions von SI4 nachholen oder in einen anderen Sprint verschieben.
- **AC-02** SI4 schließt erst danach.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

2026-12-05 am Code geprüft: Engine (Katalog `data/mounts.json`, Gatter, Kauf, zwei Monarchen, Inselwechsel, Spielstand) und Anzeige des eigenen Reittiers sind im Rust-Stand umgesetzt (B-970/B-1000, Sprint RU62). Damit ist die Frage beantwortet. Rest: Kamel-Rig und Tier am Gatter (B-1325), Welt-Feld `mount` laut `docs/rules/monarch.md` später.
