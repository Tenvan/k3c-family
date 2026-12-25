# NW9.7 · Review NW9

- **Status:** in Arbeit
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** NW9.1, NW9.2, NW9.3, NW9.4, NW9.5, NW9.6, NW9.8
- **Tickets:** B-1386, B-1387, B-1388, B-1389, B-1390, B-1391, B-1392, B-1395, B-1396, B-1397, B-1412, B-1424, B-1428, B-1430, B-1435
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16, AC-17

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

- [ ] Alle Kriterien außer AC-07 belegt, AC-07 bei Ralf.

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
