# B-1480 · Der Münzwurf auf den Boden setzt trotz vollem Beutel kurz aus

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** mittel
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

Mit 94 Münzen im Beutel ließ sich kurz keine Münze auf den Boden werfen, danach wieder.

## Ziel

Werfen auf den Boden geht immer, oder man sieht, warum nicht.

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

- **AC-01** Die Ursache ist benannt und mit einem Test belegt.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Zuruf während der Abnahme am 2026-12-27; noch nicht nachgestellt. Zweite Stelle (Bilder der Aufnahme-Taste 09:53:34 und 09:53:59, Kamera x 343): „Abbau“ mit Münze wird angeboten, laut Zuruf lässt sich trotzdem nicht markieren, auch bei den Bäumen daneben; ein Banner steht direkt dort. Vermutung: Banner oder ein anderes Zahlziel nimmt die Münze. Nicht geprüft.

2026-12-27, PR 994: Ursache war jeder Bau in Zahlweite, der das Werfen sperrte. Ein neuer Tastendruck wirft jetzt auch daneben (Test `neuer_druck_wirft_neben_einem_bau`). Offen: ein Druck innerhalb von 0,25 s nach der letzten Münze verfällt neben Bauten. Die zweite Stelle (Abbau am Banner) ist nicht nachgestellt.
