# NW8.1 · Abstieg nur über Treppen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** –
- **Tickets:** B-1385
- **Kriterien:** AC-06, AC-07, AC-08

## Ziel

Nach unten führt nur noch die Treppe, und sie geht in beide Richtungen.

## Kontext

`travel_points` (`rust/crates/k3c-sim/src/world/travel.rs`) liefert den Tiefen-Eingang (`exit`) und gebaute Treppen. `data/hub.json` › `sites` verlangt für Treppen Hub-Stufe 2. Die Level-Entität `exit` bleibt wegen der Goldens im Level. `unlockDepth` ist ohne Wirkung.

## Erlaubte Dateien

- `data/hub.json`
- `rust/crates/k3c-sim/src/**`
- `rust/crates/k3c-balance/src/**`
- `rust/crates/k3c-game/src/props/**`
- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/audio/**`
- `rust/crates/k3c-game/src/game/**`
- `docs/rules/**`
- `docs/glossar.md`

## Nicht-Ziele

Andere Preise.

## Schritte

1. Tiefen-Eingang mit nativen Regeln aus den Reisepunkten nehmen.
2. Treppe auf der obersten Stufe ab Hub-Stufe 1.
3. Fertige Treppe setzt die Gegentreppe.
4. Bild, Schild, Radar, Ton und Bots nachziehen, Regeltexte.

## Fertig, wenn

- [ ] AC-06 und AC-07: Tests.
- [ ] AC-08: Goldens unverändert grün.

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
