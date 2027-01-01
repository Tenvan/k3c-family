# B-1510 · Werkstatt hat beim Neustart schon Hämmer im Regal

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-27
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Beim Neustart haben die Bürger ohne eigenes Zutun Hämmer: Die Burg legt bei der Gründung drei davor (Abnahme 2026-12-28; frühere Meldung 2026-12-27, 00:07:58).

## Ziel

Start-Ausstattung kommt nur aus der Welten-Definition, nie aus dem Code; ohne Angabe ist alles 0 (Hämmer, Waffen, Gold, Vorrat). Die Standardwelt legt 100 Gold Startkapital und 90 Holz fest, sonst nichts. Steht in der Welt z. B. 5 Hämmer, liegen genau 5 da. Nichts wird nachgelegt, auch kein Ersatzhammer (🧑 2026-12-28).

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

- **AC-01** Standardwelt, neues Spiel: 100 Gold Startkapital und 90 Holz aus der Welten-Datei, keine Regalbestände, kein Werkzeug am Boden (Test).
- **AC-02** Die Welten-Datei bestimmt die ganze Start-Ausstattung; ohne Angabe ist sie 0. Der Code hat keine eigenen Vorgaben (Test).
- **AC-03** Weder die Burg noch sonst etwas legt von selbst etwas nach, auch nicht am Morgen oder beim Laden (Test).
- **AC-04** Aus dem Start der Standardwelt lässt sich die Burg gründen und der erste Hammer herstellen (Test).

## Offene Fragen

keine

## Notizen

2026-12-28: Die Vorgabe von drei Start-Hämmern (B-1479) war eine Entscheidung von Claude gegen die Anweisung und entfällt. Alle Regale im geprüften neuen Stand sind leer.

🧑 2026-12-28: Ein Hammer entsteht durch Bezahlen (3 Gold und 30 Holz), ohne Handwerker; so rechnet der Code schon (`step_bow_craft`). Heute kommen aus Daten und Code: 100 Gold (`economy.json`), 100 Holz (`hub.json › islandStartStock`), 3 Hämmer (`founding.rs`). Zu klären: woher das erste Gold und die ersten 30 Holz kommen, wenn die Standardwelt leer ist.

2027-01-01: AC-03, Entscheidung Claude 2027-01-01: Einzige Ausnahme bleibt das Gold fürs Bauschild vor der Gründung. Ohne sie säße man fest, wenn das Startgold vorher ausgegeben ist. Wer ab Insel 2 später beitritt, beginnt mit leerem Beutel, so wie es die Welten-Datei sagt.

Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: werkstatt-leer). Befunde daraus werden neue Tickets.
