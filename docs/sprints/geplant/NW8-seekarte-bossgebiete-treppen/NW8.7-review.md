# NW8.7 · Review NW8

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.6
- **Tickets:** B-1381, B-1382, B-1383, B-1384, B-1385
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09

## Ziel

Alle Kriterien sind belegt, der Sprint ist gemergt.

## Kontext

Alle Sessions davor.

## Erlaubte Dateien

- `docs/sprints/**`
- `docs/backlog/**`
- `rust/crates/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. Diff gegen die Kriterien prüfen.
2. Befunde beheben, voller CI-Lauf, PR, Merge, Spielpaket.

## Fertig, wenn

- [ ] AC-01 bis AC-08 belegt, AC-09 bei Ralf.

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

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
