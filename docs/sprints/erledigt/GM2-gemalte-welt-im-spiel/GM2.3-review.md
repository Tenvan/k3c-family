# GM2.3 · Review und Abnahme

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm2/3-review
- **Abhängig von:** GM2.1, GM2.2
- **Tickets:** B-1334, B-1335, B-1336, B-1337
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/gm2`. Schwerpunkt: Rückfall auf den Papierschnitt, Kosten je Bild, Shader, Lader bei halben Dateien.

## Erlaubte Dateien

- `rust/crates/**`
- `tools/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben.
2. `task check` und Rust-Tests nacheinander.
3. Abnahme eintragen, PR mit Auto-Merge.

## Fertig, wenn

- [x] Alle Kriterien nachgewiesen, PR offen.

## Prüfen

`task check`, danach `task rust:test`.

## Ergebnis

- Zwei Reviews (Sonnet, getrennt nach Welt und Figuren): drei schwere Befunde (Startabbruch bei kaputtem Blatt, unsichtbare Figuren ohne Landschaft, Wetter fehlte in der gemalten Welt) und sechs mittlere behoben; offen bleiben zwei kleine zu Zeichenkosten (Ansicht je Zelle, Bündelung der Überdeckungen), kein spürbarer Verlust gemessen.
- Prüfung auf dem Stand des Sprints: clippy ohne Befund, `k3c-game` 1197 Modul-Tests und alle Testprogramme grün, `k3c-platform` 98, `k3c-data` 78, `k3c-rig` 24, Vitest der geänderten Werkzeuge grün.
- PR mit Auto-Merge gegen `main`.
