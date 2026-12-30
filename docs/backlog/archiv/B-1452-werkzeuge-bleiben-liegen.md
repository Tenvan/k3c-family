# B-1452 · Niemand holt den Hammer aus der Werkstatt, Landstreicher mit Münze bleiben ohne Beruf

- **Domäne:** SIM
- **Typ:** Problem
- **Prio:** hoch
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW21
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-30 autonom, Claude
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Abnahmetest 26.12. (Standardspiel, PC): In der Werkstatt liegen Hämmer, niemand holt sie. Landstreicher, die eine Münze bekommen, werden weder Kämpfer noch Handwerker. Folge: Es wird nicht gebaut (Treppe, Holz). Schritte: Neues Spiel, Werkstatt bauen, Hammer kaufen, warten; Landstreichern Münzen geben. Ralf nennt das einen schweren Fehler.

## Ziel

Gekaufte Werkzeuge werden geholt, angeworbene Leute bekommen einen Beruf, Bauaufträge laufen.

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

- **AC-01** Ein Test belegt: Liegt ein Hammer in der Werkstatt und ist ein freier Bürger da, holt er ihn und wird Handwerker.
- **AC-02** Ein Test belegt dasselbe für den Bogen und für einen Landstreicher, der eine Münze bekommt (bis zum Beruf).

## Offene Fragen

Ob Bögen ebenfalls liegen bleiben: Ralfs Beobachtung schwankt (teils geholt, teils nicht), beim Untersuchen prüfen.

## Notizen

Aufnahme 2026-12-26-3: 00:05:35, 00:06:11–00:06:22 (Clip clips/clip-371000-398000.webm), 00:07:34–00:07:43, 00:10:34–00:10:46, 00:14:33–00:14:49.

2026-12-27: Durch frühere Umbauten erledigt; die Tests in `hammer_tests` belegen Herstellen, Holen und Aufheben. Liegendes Werkzeug wird seit B-1492 gezeichnet (PR 994). Abnahme am PC offen.
