# NW9.1 · Ausdauer, Startgold, Flaschenpost raus

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw9
- **Abhängig von:** –
- **Tickets:** B-1388, B-1389
- **Kriterien:** AC-01, AC-02, AC-06

## Ziel

Neue Werte gelten, die Flaschenpost ist weg.

## Kontext

Ausdauer in `data/mounts.json` › `stamina.max`, Gold in `data/economy.json` › `purse`. Flaschenpost: `k3c-data/src/bottle.rs`, `k3c-sim/src/bottle`, `hud/bottle.rs`, `props/plan_bottle.rs`, `view/bottle.rs`, `story.bottles` der Welt-Dateien und des Studios.

## Erlaubte Dateien

- `data/**`
- `rust/**`
- `tools/k3c-studio/**`
- `tools/paint/**`
- `docs/rules/**`
- `docs/glossar.md`

## Nicht-Ziele

Andere Werte.

## Schritte

1. Werte ändern, Tests zuerst.
2. Flaschenpost von der Anzeige bis zu den Daten entfernen.
3. Regeltexte nachziehen.

## Fertig, wenn

- [ ] AC-01, AC-02: Tests.
- [ ] AC-06: Goldens unverändert grün.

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
