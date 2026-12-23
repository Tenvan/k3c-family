# GM1.2 · Review und Abnahme

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm1/2-review
- **Abhängig von:** GM1.1
- **Tickets:** B-1331, B-1332
- **Kriterien:** alle

## Ziel

Unabhängiges Review des Sprints, Abnahme und PR gegen `main`.

## Kontext

Diff `origin/main...sprint/gm1`. Schwerpunkt: Pfad- und Origin-Prüfung, gleichzeitige Schreiber, Verlust von Fassungen.

## Erlaubte Dateien

- `tools/preview/**`
- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff lesen, schwere Befunde beheben lassen.
2. `task check` und `task check:dev` nacheinander.
3. Abnahme eintragen, PR mit Auto-Merge.

## Fertig, wenn

- [x] Alle Kriterien nachgewiesen, PR offen.

## Prüfen

`task check`, danach `task check:dev`.

## Ergebnis

- AC-01 bis AC-07 geprüft: Nachweise in GM1.1, nach den Korrekturen erneut grün (31 Tests `tools/preview`).
- Review (Sonnet, getrennt): sechs Befunde (doppelte Nummer nach zurückgesetztem `codes.json`, doppelte Fassung bei gleichzeitigem Einstellen, leere Dateien, Absturz bei kaputtem Zustand, Wunsch ohne Stand, zu kleine Ausgaben), alle behoben und mit Tests abgesichert.
- `task check` geprüft: 2429 Tests grün; zwei Dateien liefen unter Last der Maler in die Zeitgrenze (`tools/checkdiff/app.test.ts`, `tools/cleanup/cleanup.test.ts`) und sind einzeln grün (17 und 8 Tests, letztere mit längerer Zeitgrenze).
- `task check:dev` geprüft: ein Workbench-Test lief unter Last in die Zeitgrenze und ist in der Wiederholung grün (418 bestanden); Studio 551 grün; clippy und fmt grün.
