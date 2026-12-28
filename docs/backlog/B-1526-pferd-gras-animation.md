# B-1526 · Das stehende Pferd grast sichtbar am Boden

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-28
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Seit B-1515 erholt sich das Pferd im Stand an der Oberfläche dreimal so schnell (Abnahme 2026-12-28: funktioniert). Man sieht es dem Pferd nicht an.

## Ziel

Das stehende Pferd senkt den Kopf und grast am Boden. Beim Grasen liegt ein leichtes Flimmern wie eine Aura um das Pferd; ist die Ausdauer voll, blitzt sie kurz auf.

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

- **AC-01** Steht das Pferd an der Oberfläche, spielt eine Gras-Animation; beim Losreiten endet sie sofort.
- **AC-02** Während des Grasens flimmert eine leichte Aura um das Pferd.
- **AC-03** Wird die Ausdauer voll, blitzt die Aura einmal auf und ist danach weg.

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

🧑 2026-12-28: gilt für alle Reittiere, nicht nur das Pferd (Grasen oder passendes Ruhen, Flimmern, Aufblitzen).

Grafik-Arbeit: Lane `zweit` (Second Worker), nicht auf dem Hauptrechner bauen. Die Anbindung im Spiel folgt, wenn die Animation vorliegt.
