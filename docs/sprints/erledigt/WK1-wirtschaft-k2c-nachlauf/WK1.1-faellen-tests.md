# WK1.1 · B-1255 Fäll-Pfad nach dem Rufen durch Tests belegt

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** SIM
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** wk1/1-faellen-tests
- **Abhängig von:** –
- **Tickets:** B-1255
- **Kriterien:** AC-01

## Ziel

Der Pfad „nach dem Rufen fällen Handwerker Bäume“ (B-1255) ist durch Tests in `k3c-sim` belegt.

## Kontext

B-1255 ließ sich in der Sim nicht als Fehler vorführen; drei Tests dokumentieren den Pfad (Handwerker mit Gürtel, markierter Baum, Ruf). Code: `rust/crates/k3c-sim/src/unit/`, Tests `felling_tests.rs`.

## Erlaubte Dateien

- `rust/crates/k3c-sim/src/unit/felling_tests.rs`
- `rust/crates/k3c-sim/src/unit/mod.rs`

## Nicht-Ziele

Keine Verhaltensänderung, keine Sim- oder Balance-Läufe.

## Schritte

1. Drei Tests schreiben. 2. `cargo test -p k3c-sim --lib felling` grün.

## Fertig, wenn

- [x] AC-01: Drei Tests zu Rufen und Fällen laufen grün.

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

AC-01 geprüft: drei Tests in `unit/felling_tests.rs` grün; der Fehler aus B-1255 ließ sich in der Sim nicht reproduzieren (Verdacht: Spielansicht, Sichtprüfung in NW1).
