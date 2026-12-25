# NW8.11 · Boss schläft ein, Flucht schneller, Treppe sicher

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** –
- **Umgebung:** offline
- **Branch:** sprint/nw8
- **Abhängig von:** NW8.9, NW8.10
- **Tickets:** B-1385, B-1419, B-1420
- **Kriterien:** AC-14

## Ziel

Drei Entscheidungen von Ralf vom 2026-12-24 gelten im Spiel.

## Kontext

`boss/endboss.rs` (Wecken, Begleitschutz, Burgfall), `unit/flee.rs` und `unit/mod.rs › walk_to` (Tempo), `enemies/traits.rs › aoe_targets` und `state/common.rs › destroy_site` (Schaden an Plätzen). Nur mit nativen Regeln, Goldens bleiben gleich.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/**`
- `rust/crates/k3c-data/src/**`
- `rust/crates/k3c-game/src/{actors,hud}/**`
- `data/troops.json`, `data/bosses.json`
- `docs/rules/{bosse,buerger,kampf,stufen}.md`

## Nicht-Ziele

Der unterste Endboss, andere Werte.

## Schritte

1. Einschlafen des freiwilligen Endbosses samt Begleitschutz und Speichern.
2. Fluchttempo als Wert in den Daten, Bewegung im Bild anpassen.
3. Treppe nach oben aus allen Schadenswegen nehmen.
4. Boss-Balken: am Bau gilt der Boss in der Nähe.
5. Getrenntes Review mit Gegenprüfung.

## Fertig, wenn

- [x] AC-14: Tests.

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

Umgesetzt 2026-12-24.

- Einschlafen: `boss/sleep.rs`, Werte `sleepUnits` 40 und `sleepSeconds` 20 in `data/bosses.json`. Es zählt nur der Monarch, Kämpfer halten den Boss nicht wach (Wortlaut 🧑). Beute fällt vorher, keine Belohnung, nach dem Laden liegt der Boss im Bau.
- Fluchttempo: `fleeSpeedFactor` 1,25 in `data/troops.json`, auch für Träger mit Last; ab 8 Units, wieder normal ab 10. Bild und Tempo wechseln zusammen.
- Treppe nach oben: weder Ziel noch Schaden.
- Boss-Balken: je Bildhälfte zuerst der Boss bis 40 Units vom Monarchen.
- Tests: k3c-sim 1312, k3c-data 97, k3c-room 247, Bot 24, k3c-game gefiltert 445 grün, Goldens unverändert.
- Getrenntes Review aus zwei Blickwinkeln: 5 Befunde behoben, darunter Flackern zwischen Gehen und Laufen.
- Für die Abnahme: Wirken 40 Units und 20 s richtig? Reitet der letzte Monarch weg, endet auch ein fast gewonnener Kampf der Truppen.
