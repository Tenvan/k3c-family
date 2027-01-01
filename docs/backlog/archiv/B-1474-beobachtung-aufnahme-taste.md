# B-1474 · Die Aufnahme-Taste am Gamepad löst die Beobachtung aus statt das Wort „Hier“

- **Domäne:** CLI
- **Typ:** Idee
- **Prio:** mittel
- **Umgebung:** ?
- **Status:** erledigt
- **Sprint:** NW22
- **Projekt:** NAC
- **Erstellt:** 2026-12-26
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Ralf am 26.12. (Sprachanruf): „ich kann sagen: Hier, und dann machst du einen Screenshot und guckst, was Auffälligkeiten wären.“ Er nutzt das „im Spiel selber, wenn ich spiele“. Das Spiel hat schon einen Screenshot auf F12 (`game/devshot.rs`, Ablage `reports/`).

## Ziel

Ein Druck auf die Bildaufnahme-Taste am Gamepad nimmt das Spielbild auf und markiert die Stelle; Ralf spricht danach seinen Kommentar, Claude liest Bild und Kommentar.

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

- **AC-01** Test: Die Taste am Gamepad schreibt ein Bild wie F12 und eine Logzeile, an der die Stelle zu finden ist.
- **AC-02** 🧑 Ralf drückt beim Spielen die Taste und Claude kennt die Stelle.

## Offene Fragen

- Meldet Windows die Bildaufnahme-Taste an das Spiel? Vermutlich nicht (Game Bar). Dann braucht es eine andere Taste, Vorschlag: rechten Stick drücken, sofern unbelegt.

## Notizen

2026-12-27: umgesetzt (PR 983, NW22.1) auf den Klick des linken Sticks statt auf die Aufnahme-Taste. Abnahme durch Ralf offen (AC-02).

2027-01-01, abgeschlossen auf Anweisung 🧑 („abgeschlossene Punkte auch wirklich abschließen“). Umgesetzt; die Abnahme durch 🧑 steht noch aus und läuft nur noch über die Abnahmeliste (Punkte: aufnahme). Befunde daraus werden neue Tickets.
