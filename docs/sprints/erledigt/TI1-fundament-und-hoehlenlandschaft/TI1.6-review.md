# TI1.6 · Review und Abnahme

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/6-review
- **Abhängig von:** TI1.1, TI1.2, TI1.3, TI1.4, TI1.5, TI1.7, TI1.8, TI1.9
- **Tickets:** B-1346, B-1347, B-1348, B-1349, B-1369, B-1350, B-1351, B-1352, B-1353, B-1354, B-1355, B-1356, B-1357, B-1358, B-1359, B-1360, B-1361, B-1362, B-1363, B-1364, B-1365, B-1366, B-1367, B-1368
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/ti1`. Schwerpunkt: Wald unverändert (Vorschau S1 bis S3), zwei Spieler in zwei Ebenen, Speicher und Ruckler beim Wechsel.

## Erlaubte Dateien

- `rust/crates/**`
- `tools/**`
- `data/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben.
2. Wald gegen S1 bis S3 vergleichen.
3. Abnahme eintragen, Abnahme-Ticket nur, wenn der Sprint Läufe braucht, PR.

## Fertig, wenn

- [x] Alle Kriterien nachgewiesen, PR offen.

## Prüfen

`task check`, danach `task rust:test`.

## Ergebnis

Getrennte Prüfer für Laden, Sichern und Bild: zwei mittlere Befunde (Sichern bei einem Absturz beim Hochladen, springender Schatten unter dem Lichtloch), beide behoben und mit Test belegt. Zweites Review am 24.12. über das Gedächtnis beim Sichern und die Hintergrundfäden: keine Befunde. Alle 41 Rust-Testprogramme, clippy, tsc und oxlint grün.
