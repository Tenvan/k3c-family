# WK2.1 · Zwei Bürger je Tag, Handwerker ab Sonnenaufgang (B-1246, B-1253)

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** zweit
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sprint/wk2
- **Abhängig von:** –
- **Tickets:** B-1246, B-1253
- **Kriterien:** AC-01, AC-02

## Ziel

Standard bringt zwei Bürger je Tag; Handwerker beginnen bei Sonnenaufgang.

## Kontext

B-1246: „pro Tag nur zwei Leute im Standard“. B-1253: Arbeit ab Sonnenaufgang, Schutz am Lagerfeuer nur in der Nachtperiode oder bei Feindkontakt. Logik in `rust/crates/k3c-sim/src` (`unit/`, `world/`, `economy/`, `hub/`); Werte in `data/`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/**`
- `data/**`
- `docs/rules/**`

## Nicht-Ziele

Andere Welten umstellen, Balancing, `engine/**`, `testdata/**`.

## Schritte

1. Fehlschlagende Tests je Regel.
2. Spawn-Regel und Arbeitsbeginn ändern, Regeltext nachziehen.

## Fertig, wenn

- [ ] AC-01: Test belegt zwei Bürger je Tag in Standard.
- [ ] AC-02: Test belegt Arbeit ab Sonnenaufgang.

## Prüfen

```bash
task check:diff
```

Einmal vor dem Commit; während der Arbeit nur gezielte Tests (`docs/arbeitsweise.md` › Tempo im Lauf).
Review-Session statt dessen: `task check`, `task check:go` (nacheinander) und das Abnahme-Ticket des Sprints anlegen.
Sim-, Balance- und Gen-Läufe (`sim_test`, Balancing, `gen:paper` samt Golden, `check:race`) nur, wenn diese Session das
betroffene Feature entwickelt; sonst laufen sie im Abnahme-Ticket (`docs/arbeitsweise.md` › Sim, Balance und Gen).
Manuelle Prüfungen (Browser, Xbox, TV) nur, wenn diese Datei sie nennt und 🧑 sie für diesen Lauf freigegeben hat.

## Ergebnis

- AC-01 umgesetzt (B-1246, Entscheidung 🧑 2026-11-28: je Stufe): In Standard kommen am ersten Tag und bei jedem Morgengrauen 2 Landstreicher je Stufe (`data/worlds/standard.json`, `recruitCamp.perDay`); der Nachwuchs nach 25 s entfällt dort. Geprüft: `unit/arrivals_tests.rs` (9 Tests).
- AC-02 umgesetzt (B-1253): Handwerker arbeiten am Tag trotz ferner Gegner; Gefahr nur nachts oder bei Feindkontakt (8 Units). Geprüft: `unit/danger_tests.rs`.
- Spielstand: neues optionales Feld `vagrants` je Stufe, nur bei Welten mit `perDay`; alte Stände laden und starten mit dem ersten Bestand.
- geprüft: cargo test für sim, data, room, balance, game, clippy, fmt und `check:diff` grün; `testdata/` unverändert. Review ohne schweren Befund.
- Abweichung (🧑 Ja, anpassen): Go-Vergleichstests angepasst, auch außerhalb der erlaubten Dateien (k3c-data `tree_rest_tests`, k3c-game `runs_ref`), nur um den Override `perDay`; ohne `native_rules` gilt die alte Gefahr-Regel.
- Auslegungen, zu bestätigen: erster Tag 2 je Stufe; ein Lager hält höchstens 2; Taverne zählt nicht mit; ohne Lager kommt niemand.
- ungeprüft: im Spiel.

### Für den Hauptrechner

- Im Spiel prüfen: Handwerker können neben einem stehenden Gegner zwischen Arbeit und Flucht pendeln (vermutet, Review MITTEL); Tempo des Aufbaus an Tag 1 bis 3 mit zwei Spielern.
- Niedrig: `island/storage.rs` `carry_to_stock` nutzt die alte Gefahr-Regel; bei übrigen Wellen-Gegnern am Tag geht Material zur Burg statt zum Lager.
