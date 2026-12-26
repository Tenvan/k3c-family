# B-1404 · Simulationsläufe und Berichte startet und liest Claude über task

- **Domäne:** DEV
- **Typ:** Schuld
- **Prio:** mittel
- **Umgebung:** offline
- **Status:** eingeplant
- **Sprint:** NW12
- **Projekt:** NAC
- **Erstellt:** 2026-12-24
- **Spec:** freigegeben
- **Revision:** 1
- **Freigabe:** 2026-12-24 🧑 „Ja, freigeben“ in der Sitzung
- **Duplikat von:** –
- **Ersetzt:** –

## Ausgangslage

Läufe und Berichte gehen heute über die Studio-Werkzeuge `sim_test`, `sim_run`, `replay_run`, `level_generate`, `reports_list`, `report_read` und `saves_list`. Das Spielprogramm kann die Läufe selbst (`k3c-game sim …`, `docs/standards/k3c-game-laeufe.md`). Entscheidung Ralf 2026-12-24 im Dialog: „Claude über Task-Befehle“.

## Ziel

Ohne Studio geht nichts verloren, was Claude für Läufe, Level und Berichte braucht.

## Beteiligte und Zielgruppen

Ralf und seine Mitspieler am PC. Umsetzung Claude.

## Anforderungen

- Aufgaben im Namensraum `balance` für Lauf, Ziele, Level und Wiedergabe rufen `k3c-game sim …` auf und legen Berichte unter `reports/` ab.
- Ein Lauf lässt sich sauber abbrechen, danach läuft keine Spiel-EXE weiter.
- Die Sperre für Simulation und Balancing gilt weiter: Ohne ausdrückliche Freigabe durch einen Schalter bricht die Aufgabe mit Hinweis ab, wie heute das Studio.
- `docs/arbeitsweise.md`, `CLAUDE.md` und der Skill `second-worker` nennen den neuen Weg statt `sim_test`.

## Nicht-Ziele

Neue Werkzeuge in der Workbench, Aufheben der Sperre, Balancing-Läufe.

## Regeln und Einschränkungen

Balancing ändert Quelldateien nur unter `data/worlds/` (🧑 2026-11-22); diese Grenze gilt auch ohne Studio.

- **Bereich:** `rust/crates/k3c-balance/Taskfile.yml`, `docs/arbeitsweise.md`, `docs/standards/k3c-game-laeufe.md`, `CLAUDE.md`, `.claude/skills/second-worker/**`
- **Abhängig von:** NW11
- **Braucht 🧑:** –
- **Größe:** S
- **Sperre:** taskfile

## Beispiele

Ralf hebt die Sperre auf und sagt „prüf mal Insel 2 zu zweit“: Claude startet den Lauf über `task`, liest den Bericht und antwortet im Gespräch.

## Ausnahme- und Fehlerfälle

Fehlt die Spiel-EXE, nennt die Aufgabe den Baubefehl. Ein abgebrochener Lauf hinterlässt keinen halben Bericht.

## Akzeptanzkriterien

- **AC-01** Test ohne Lauf: Jede Aufgabe baut den erwarteten Aufruf und bricht bei bestehender Sperre ab.
- **AC-02** Für jedes der sieben Studio-Werkzeuge nennt `docs/arbeitsweise.md` den Ersatz.

## Offene Fragen

keine

## Notizen

2026-12-26: AC-01 und AC-02 mit NW12.1 belegt. Offen ist die Anforderung zu `CLAUDE.md` und dem Skill `second-worker`; beide ändert erst Ralfs Freigabe, zusammen mit B-1406. Dort auch die alten Befehle in `k3c-balance/src/insights_next.rs`, `docs/data/balance-hints.md` und `docs/rules/zielkorridore.md` nachziehen.
