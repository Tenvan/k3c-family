# tools/simrun/

## Responsibility
CLI der Aufgaben `task balance:…` (`rust/crates/k3c-balance/Taskfile.yml`): prüft Sperre und Schalter, startet `k3c-game sim …` und legt fertige Berichte unter `reports/` ab; liest Berichte, Spielstände und Baselines. Ersatz der sieben Lauf- und Berichts-Werkzeuge des Studios (B-1404).

## Design
- `main.ts`: Einstieg, Signale (Strg+C) als `AbortSignal`.
- `app.ts`: eine Funktion je Aufgabe, Zeitgrenzen, Liste `LOCKED` der gesperrten Aufgaben.
- `common.ts`: `RunFail` mit Exit-Code, Sperre (`checkLock`), Prüfung von Namen und Pfaden.
- `options.ts`: Schalter je Aufgabe, Grenzen wie im Studio, Argumente der EXE.
- `exe.ts`: EXE finden (fehlt, veraltet), ohne Shell starten, Abbruch über stdin, nach der Frist `taskkill` nur für den eigenen Prozessbaum.
- `stage.ts`: Ablage in Arbeit `.work/simrun/<pid>-…`, Stempel, Umzug nach `reports/`, höchstens zwei Läufe.
- `reports.ts`: Liste und Kurzform der Berichte, Spielstände, benannte Baselines; ohne EXE.

## Flow
`main` → Sperre → Schalter prüfen → EXE finden → `Stage.open` → `runExe` → stempeln → `publish` → Kurzform ausgeben → `Stage.close`.

## Integration
- Schnittstelle der EXE: `docs/standards/k3c-game-laeufe.md`; Regeln der Sperre: `docs/arbeitsweise.md` › Sim, Balance und Gen.
- Tests: `simrun.test.ts` mit der Attrappe `testdata/attrappe.mjs` (rechnet nie), `tests/simrun.test.ts` für Taskfile und Doku.
