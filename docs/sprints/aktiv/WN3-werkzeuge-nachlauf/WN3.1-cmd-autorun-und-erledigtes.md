# WN3.1 · cmd-Tests ohne AutoRun; erledigte und überholte Tickets schließen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** DEV
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wn3/1-cmd-autorun-und-erledigtes
- **Abhängig von:** –
- **Tickets:** B-1311, B-1007, B-1022, B-1227
- **Kriterien:** AC-01, AC-02

## Ziel

Die cmd-Testaufrufe der Workbench laufen ohne AutoRun; B-1007, B-1022 und B-1227 sind geschlossen.

## Kontext

Nur die Testhelfer nutzen cmd (`taskrun/tests.rs`, `app/tasks_tests.rs`); der Task-Lauf selbst startet `task` direkt. B-1007 ist in `tools/cleanup/bin.ts` umgesetzt.

## Erlaubte Dateien

- `rust/tools/crates/k3c-workbench/src/taskrun/tests.rs`
- `rust/tools/crates/k3c-workbench/src/app/tasks_tests.rs`

## Nicht-Ziele

Registry oder AutoRun des Rechners ändern.

## Schritte

1. `/d` in beiden Testhelfern.
2. Tickets prüfen und schließen.

## Fertig, wenn

- [x] AC-01: Tests grün.
- [x] AC-02: Tickets geschlossen oder warten auf Ralf.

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

- AC-01 umgesetzt, geprüft (`cargo test -p k3c-workbench -- taskrun fuenf_commands`, 9 grün). Auf dem Rechner ist zurzeit kein AutoRun gesetzt: mit AutoRun nicht nachgestellt.
- AC-02: B-1007 erledigt (`bin.test.ts` 9 grün, `bin/` ohne alte EXE); B-1022 und B-1227 verworfen; B-895, B-1226, B-1286 warten auf Ralf.
