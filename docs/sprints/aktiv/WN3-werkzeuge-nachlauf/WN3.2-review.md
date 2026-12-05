# WN3.2 · Review und Abnahme WN3

- **Status:** fertig
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** wn3/2-review
- **Abhängig von:** WN3.1
- **Tickets:** –
- **Kriterien:** AC-02

## Ziel

WN3 ist geprüft und als PR auf `main`.

## Kontext

Diff: zwei Testhelfer und Planung.

## Erlaubte Dateien

- `docs/sprints/aktiv/WN3-werkzeuge-nachlauf/**`

## Nicht-Ziele

Code ändern.

## Schritte

1. `task check`, `task check:dev`.
2. Abnahme, PR.

## Fertig, wenn

- [x] AC-02: Tickets erledigt, verworfen oder warten auf Ralf.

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

- AC-02 geprüft: B-1311, B-1007 erledigt; B-1022, B-1227 verworfen; B-895, B-1226, B-1286 warten auf Ralf. `task:check` und `task:check:dev` grün (2026-12-05).
- Kein eigener Reviewer: der Diff ändert nur zwei Testhelfer (je ein Schalter `/d`).
