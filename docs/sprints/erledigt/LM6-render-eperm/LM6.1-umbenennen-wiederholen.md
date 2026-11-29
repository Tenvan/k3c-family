# LM6.1 · Umbenennen wiederholen, Review und PR

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm6/1-umbenennen-wiederholen
- **Abhängig von:** –
- **Tickets:** B-1305
- **Kriterien:** AC-01

## Ziel

Der Renderer wiederholt das Umbenennen bei kurz gesperrten Dateien.

## Kontext

B-1305. `tools/paper/render/ausgabe.ts`, `cli/gen.ts`, `cli/genParallel.ts`. Kleiner Sprint: eine Session mit Abschluss.

## Erlaubte Dateien

- `tools/paper/**`

## Nicht-Ziele

Virenscanner, Rust-Tests.

## Schritte

1. Test, dann Wiederholung.
2. Prüfen, PR.

## Fertig, wenn

- [ ] AC-01: Test belegt B-1305/AC-01; `check_run task:check:diff` grün.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:dev` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

AC-01 geprüft: `tools/paper/render/umbenennen.test.ts`; `check_run task:test`, `task:check:diff`, `task:check:dev`, Lint und Typecheck grün.
Kein eigenes Review (DEV, rund 40 Zeilen, keine neuen Pfade oder Eingaben). Nicht abgedeckt: „Permission denied“ von `git add` in Rust-Test-Repos. Ein grüner Lauf beweist den Flake nicht als behoben.
