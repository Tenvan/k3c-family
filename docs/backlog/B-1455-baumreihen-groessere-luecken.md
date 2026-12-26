# B-1455 · Eine Baumreihe reicht bis zur Lücke von einer halben Bildschirmbreite, drei Marken je Reihe

- **Domäne:** SIM
- **Typ:** Idee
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

Abnahmetest 26.12.: Die Lücken, ab denen eine neue Baumreihe beginnt, sind zu eng gefasst; im Test ließen sich nur zwei Bäume markieren. Steht das Banner direkt vor einem Baum, lässt sich der Baum erst nach Versuchen markieren.

## Ziel

Was wie eine Baumreihe aussieht, ist auch eine.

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

- **AC-01** Ein Test belegt: Bäume mit Lücken unter einer halben Bildschirmbreite gehören zu einer Reihe, ab dieser Lücke beginnt eine neue (Lichtung).
- **AC-02** Je Reihe sind bis zu drei Markierungen möglich (Test).
- **AC-03** Ein Baum lässt sich auch markieren, wenn das Banner davor steht (Test).

## Offene Fragen

Wert der Lücke in Units: Default halbe Breite einer Spieleransicht im Einzelbild, als Wert in data/.

## Notizen

Aufnahme 2026-12-26-3: 00:11:35–00:12:45 (Clip clip-733000-761000.webm), 00:08:22–00:08:35, 00:10:58–00:11:12.
