# WN4.4 · Review und Abnahme WN4

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** wn4/4-review
- **Abhängig von:** WN4.1, WN4.2, WN4.3
- **Tickets:** –
- **Kriterien:** AC-04

## Ziel

WN4 ist geprüft und als PR auf `main`.

## Kontext

Reviews je Umsetzung liefen vor den Commits.

## Erlaubte Dateien

- `docs/sprints/aktiv/WN4-altlasten-nachlauf/**`

## Nicht-Ziele

Neue Umsetzung.

## Schritte

1. `task check`, `task check:dev`.
2. Abnahme, PR.

## Fertig, wenn

- [x] AC-04: jedes übernommene Ticket erledigt, verworfen oder wartet auf Ralf.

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

- AC-04 geprüft (`plan_list`): offen sind nur Tickets, die auf Ralf warten.
- `task:check` grün. `task:check:dev` zweimal rot an je einem anderen Studio-Test (Dateizugriff, B-1324); danach alle Rust-Werkzeug-Tests mit `--test-threads=4` und `tools-rust:lint` grün.
- Reviews: k3c-reviewer (Sim), k3c-hud (Anzeige), k3c-workbench (Studio), keine schweren Befunde.
