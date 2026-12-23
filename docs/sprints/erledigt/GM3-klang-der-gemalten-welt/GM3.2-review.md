# GM3.2 · Review und Abnahme

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm3/2-review
- **Abhängig von:** GM3.1
- **Tickets:** B-1338
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/gm3`. Schwerpunkt: Nebenläufigkeit, fehlende Dateien, zwei Spieler.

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

- Review (Sonnet, nur lesend): keine schweren, zwei mittlere Befunde (Grenze von 32 Stimmen verschluckte Einmaliges, Glocke schwieg bei fehlendem Horn) und drei kleine, alle behoben und mit Gegenprobe getestet.
- Prüfung auf dem Stand des Sprints: alle Testprogramme von `k3c-game`, `k3c-platform` und `k3c-data`, clippy, Vitest der Wurzel und der geänderten Werkzeuge.
- PR gegen `main`.
