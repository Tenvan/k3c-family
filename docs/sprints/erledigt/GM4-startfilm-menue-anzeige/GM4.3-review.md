# GM4.3 · Review und Abnahme

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm4/3-review
- **Abhängig von:** GM4.1, GM4.2, GM4.4, GM4.5
- **Tickets:** B-1339, B-1340, B-1341, B-1342, B-1343, B-1344
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/gm4`. Läuft als letzte Session, nach GM4.4 und GM4.5. Schwerpunkt: Übergänge Film, Menü und Spiel, zwei Spieler, Lesbarkeit, Bewegung zwischen den Takten.

## Erlaubte Dateien

- `rust/crates/**`
- `tools/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben.
2. Prüfungen auf dem Stand des Sprints.
3. Abnahme eintragen, PR.

## Fertig, wenn

- [x] Alle Kriterien nachgewiesen, PR offen.

## Prüfen

`task check`, danach `task rust:test`.

## Ergebnis

- Zwei Prüfrunden im Bild (55 Befunde, 50 bestätigt) und eine am Code (vier Bereiche, 21 Befunde, 20 bestätigt, keiner schwer), je mit Gegenprüfung. Behoben bis auf die unten genannten.
- Nicht behoben: Die Burg ragt im geteilten Bild ab Stufe 2 über die Zelle (braucht eine Entscheidung zur Kamera); `--film` mit `--at` größer 1 beginnt um den ersten Wert versetzt (nur Aufnahme-Werkzeug); Zaubergesten fehlen ab dem Trab.
- Neue Schrift gilt auch in Papierwelten: Abweichung von B-1340, Ralf entscheidet; mit den gemalten Tiefen (TIE) entfällt die Frage.
- PR gegen `main`.
