# WN4.1 · Flaschenpost: Zielart, Zähler beim Inselwechsel und Tests

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** wn4/1-flaschenpost-luecken
- **Abhängig von:** –
- **Tickets:** B-971
- **Kriterien:** AC-01

## Ziel

Die Flaschenpost nennt die Zielart, steht in jeder Stufe, und der Zähler zieht beim Inselwechsel mit.

## Kontext

`rust/crates/k3c-sim/src/bottle/`, Ticket B-971; Go-Angaben überholt.

## Erlaubte Dateien

- `rust/crates/k3c-sim/**`
- `docs/rules/wirtschaft.md`

## Nicht-Ziele

Darstellung, Golden, neue Zielarten.

## Schritte

1. Gegen den Code prüfen.
2. Lücken und Tests.

## Fertig, wenn

- [x] AC-01: Rust-Tests grün.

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

- AC-01 umgesetzt, geprüft (`cargo test -p k3c-sim -p k3c-room` samt Golden grün; neue `bottle_island_tests.rs`). Review (k3c-reviewer): keine schweren Befunde, Zähler-Quelle nachgeschärft.
- Abweichung: keine neue `IslandSaveVersion` (`targetKind` wird nur bei neuen Zielarten geschrieben, Spielstände byte-gleich). B-971/AC-09 (Go-Golden) entfällt.
