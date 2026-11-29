# LM5.2 · Review

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** lm5/2-review
- **Abhängig von:** LM5.1
- **Tickets:** –
- **Kriterien:** alle

## Ziel

LM5 ist geprüft und per PR in `main`.

## Kontext

Diff `origin/main...origin/sprint/lm5`.

## Erlaubte Dateien

- `rust/tools/crates/k3c-studio/**`
- `tools/k3c-studio/frontend/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. `task check`, `task check:dev`, Diff lesen.
2. Abnahme, PR.

## Fertig, wenn

- [ ] AC-01: Nachweise geprüft.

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

AC-01 geprüft: Nachweise in LM5.1; `check:dev`, Lint, Typecheck grün; `task check` 2361/2362, `gen.test.ts` allein 6/6. Abnahme-Ticket B-1306.
