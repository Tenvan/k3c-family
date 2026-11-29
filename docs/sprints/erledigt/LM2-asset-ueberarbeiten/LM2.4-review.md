# LM2.4 · Review

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm2/4-review
- **Abhängig von:** LM2.3
- **Tickets:** –
- **Kriterien:** alle

## Ziel

LM2 ist geprüft und per PR in `main`.

## Kontext

Diff `origin/main...origin/sprint/lm2`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `tools/k3c-studio/frontend/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. `task check`, `task check:dev`, Diff lesen.
2. Abnahme, PR.

## Fertig, wenn

- [ ] AC-01 bis AC-03: Nachweise geprüft.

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

AC-01 bis AC-03 geprüft: Nachweise in LM2.1 bis LM2.3. `task lint`, `task typecheck`, `vitest --no-file-parallelism`, Frontend-Tests beider Werkzeuge, `cargo test --workspace`, `tools-rust:lint` grün.
`task check` und `check:dev` am Stück nicht grün (wechselnde `EPERM`-Fehler unter Last). Zwei Lint-Fehler aus LM2.3 behoben. Abnahme-Ticket B-1302.
