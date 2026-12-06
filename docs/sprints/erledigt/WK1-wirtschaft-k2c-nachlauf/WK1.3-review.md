# WK1.3 · Review und Abnahme WK1

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk1/3-review
- **Abhängig von:** –
- **Tickets:** –
- **Kriterien:** AC-06

## Ziel

Sprint WK1 geprüft und abgenommen.

## Kontext

Prüfung durch `check:diff` und die vorhandenen Tests je Kriterium.

## Erlaubte Dateien

- `docs/sprints/aktiv/WK1-wirtschaft-k2c-nachlauf/**`

## Nicht-Ziele

Keine Sim-Läufe.

## Schritte

1. check:diff grün. 2. Abnahme eintragen.

## Fertig, wenn

- [x] AC-06: `task check:diff` grün.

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

AC-06 geprüft: `check:diff` grün (52,9 s); kein großer Code-Diff (nur Tests und Kommentar), kein Reviewer nötig.
