# B-1115 · Rust-Spiel: F12 zeigt keine Sprites und die Werte-Seite hat keine Maus-Auswahl

- **Domäne:** CLI
- **Typ:** Schuld
- **Prio:** niedrig
- **Umgebung:** ?
- **Status:** eingeplant
- **Sprint:** NW5
- **Projekt:** RSU
- **Erstellt:** 2026-11-19
- **Spec:** Entwurf
- **Revision:** 1
- **Freigabe:** –
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

In Go liest F12 die Pixel des Bildschirms (`ReadPixels`), und ein Mausklick wählt in der Werte-Seite des Debug-Overlays (F10) die Stelle in der Welt (`pickAt`, `IsMouseButtonJustPressed`). In Rust kann `k3c-platform` weder Pixel auslesen noch liefert `InputState` Mauszeiger und Mausklick. RU30.3 hat F12 deshalb auf den Software-Rasterer gelegt (`game/devshot.rs`: das Bild wird mit `ShotCanvas` in 1920 x 1080 neu gezeichnet; der Rasterer kennt die Texturen des Fensters nicht, Sprites fehlen) und die Maus-Auswahl ausgelassen (`pick_at` steht bereit, `dev.pick` bleibt leer; die Werte-Seite nutzt den Monarchen).

## Ziel

F12 schreibt das Fensterbild mit Sprites (Auslesen der Pixel in der Plattform oder Hochladen der Texturen auch in den Rasterer), und die Plattform meldet Mauszeiger und Klick, sodass `Game::dev_values` die Auswahl der Werte-Seite setzt wie Go.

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

- **AC-01** `k3c-platform` bietet einen Weg, das letzte Bild als RGBA zu lesen (oder `InputState` liefert Zeiger und Klick); F12 schreibt `reports/shot-*.png` mit denselben Sprites wie das Fenster.
- **AC-02** Ein Linksklick auf der Werte-Seite setzt `dev.pick` auf Spieler und Welt-x der Zelle unter dem Zeiger (`pick_at`, Test mit gesetztem Zeiger).

## Offene Fragen

Entscheidung, betroffener Umfang, wer entscheidet (🧑). Sonst `keine`.

## Notizen

Links, Messwerte, verworfene Ansätze. Darf leer bleiben (`–`).
