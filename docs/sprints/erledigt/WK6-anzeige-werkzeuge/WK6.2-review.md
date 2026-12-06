# WK6.2 · Review und Abnahme WK6

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk6/2-review
- **Abhängig von:** –
- **Tickets:** –
- **Kriterien:** AC-06

## Ziel

WK6 geprüft.

## Kontext

Siehe WK6.1.

## Erlaubte Dateien

- `docs/sprints/aktiv/WK6-anzeige-werkzeuge/**`

## Nicht-Ziele

Keine Sim-Läufe.

## Schritte

1. check:diff.

## Fertig, wenn

- [x] AC-06: `task check:diff` grün (`check:dev` lief zuletzt in WL2 grün, seitdem nur Doku).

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

AC-06: check:diff grün.
