# WK3.2 · Review und Abnahme WK3

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk3/2-review
- **Abhängig von:** –
- **Tickets:** –
- **Kriterien:** AC-05

## Ziel

WK3 abgenommen.

## Kontext

Siehe WK3.1.

## Erlaubte Dateien

- `docs/sprints/aktiv/WK3-tiefe-ebenen/**`

## Nicht-Ziele

Keine Sim-Läufe.

## Schritte

1. check:diff.

## Fertig, wenn

- [x] AC-05: `task check:diff` grün.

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

AC-05: check:diff grün (nur Planungsdateien).
