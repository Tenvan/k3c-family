# NW1.3 · HUD zeigt das Siegel des Schwierigkeitsgrads

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** nw1/3-hud-siegel
- **Abhängig von:** NW1.1
- **Tickets:** B-1326
- **Kriterien:** AC-01

## Ziel

Das HUD zeigt das Siegel des Schwierigkeitsgrads links neben der Biome-Zeile in jeder Spielerhälfte (B-1326).

## Kontext

Lobby und Spielstand-Liste zeigen das Siegel, das HUD nicht. Soll-Stelle `rust/crates/k3c-game/src/hud/drawworld.rs` um Zeile 242 (`self.icon(st.seal)`). B-1192/AC-01, B-1202/AC-05.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/hud/**`

## Nicht-Ziele

Lobby, Spielstand-Liste, Sim.

## Schritte

1. Test mit Zeichenliste schreiben, der das Siegel erwartet (rot).
2. Ursache finden (Wert leer, Icon nicht geladen, Bedingung).
3. Beheben, Test grün.

## Fertig, wenn

- [ ] AC-01: Ursache im Ergebnis genannt.
- [ ] AC-02: Test belegt das Siegel je Ansicht.
- [ ] AC-03 bleibt bei 🧑 (Sichtprüfung am PC).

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
