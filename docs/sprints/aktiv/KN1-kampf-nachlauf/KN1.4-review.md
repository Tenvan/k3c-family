# KN1.4 · Review KN1

- **Status:** offen
- **Typ:** Review
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** kn1/4-review
- **Abhängig von:** KN1.1, KN1.2, KN1.3
- **Tickets:** –
- **Kriterien:** AC-01, AC-02, AC-03

## Ziel

KN1 ist geprüft und per PR in `main`.

## Kontext

Review nach `docs/arbeitsweise.md` › Review-Session; Diff `origin/main...origin/sprint/kn1`.

## Erlaubte Dateien

- `docs/sprints/**`

## Nicht-Ziele

Neue Funktionen.

## Schritte

1. `task check`, `task check:dev` nacheinander.
2. Diff lesen, Abnahme eintragen, PR.

## Fertig, wenn

- [ ] AC-01 bis AC-03 belegt.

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
