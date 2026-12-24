# NW8.2 · Seekarte öffnen, wählen, schließen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.1
- **Tickets:** B-1381
- **Kriterien:** AC-01, AC-02, AC-08

## Ziel

Der Spieler bestimmt, wann die Karte offen ist und wohin es geht.

## Kontext

`SeaView::refresh` öffnet die Karte, sobald `World::island_switch` steht; `update_sea` nimmt Eingaben nur am Steg; `step_island_switch` legt ohne Wahl ab.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/island/**`
- `rust/crates/k3c-sim/src/state/**`
- `rust/crates/k3c-room/src/room/**`
- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/src/local/**`
- `rust/crates/k3c-game/src/view/**`
- `docs/rules/stufen.md`

## Nicht-Ziele

Neues Aussehen.

## Schritte

1. Ablegen nur mit bestätigtem Ziel, Wahl zurücknehmbar.
2. Öffnen am Schiff, Schließen mit Esc und B, Eingabe verbraucht.
3. Hinweise am Schiff und in der Karte.

## Fertig, wenn

- [ ] AC-01 und AC-02: Tests mit Tastatur und Gamepad.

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
