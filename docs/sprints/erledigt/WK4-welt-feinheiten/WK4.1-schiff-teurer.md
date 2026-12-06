# WK4.1 · B-1244 Schiff teurer, drei Zahlungsstufen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk4/1-schiff-teurer
- **Abhängig von:** –
- **Tickets:** B-1244
- **Kriterien:** AC-01

## Ziel

Das Schiff kostet deutlich mehr, in drei Zahlungsstufen.

## Kontext

`data/ship.json` hat drei Abschnitte; Gold bleibt auf der Münzskala (`coin_scale_tests`), das Material trägt die Mehrkosten (Faktor 3). Der Go-Baum ist eingefroren, darum prüft `tree_rest_tests` ship.json mit `same_as_go_zahlen_aus_daten` (Schlüssel und Texte wie Go, Zahlen aus den Daten).

## Erlaubte Dateien

- `data/ship.json`
- `rust/crates/k3c-data/src/tree_rest_tests.rs`

## Nicht-Ziele

Kein Balancing-Lauf; die Werte sind Startwerte für 🧑.

## Schritte

1. Werte anheben. 2. Daten-Test ergänzen. 3. k3c-data und k3c-sim Tests.

## Fertig, wenn

- [x] AC-01: `schiff_hat_drei_stufen_und_kostet_deutlich_mehr` grün; k3c-sim 1238 Tests grün (Buchung je Stufe in `world/ship_tests.rs`).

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

AC-01 geprüft: Daten-Test und k3c-sim (1238) grün. Werte sind Schätzwerte, Balancing durch 🧑.
