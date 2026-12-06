# SN1.1 · Klangbild und Slot-Prüfung nachweisen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** sn1/1-klangbild-nachweis
- **Abhängig von:** –
- **Tickets:** B-935
- **Kriterien:** AC-01, AC-02

## Ziel

B-935/AC-01 und AC-02 sind nachgewiesen: Das Klangbild steht schriftlich, und die erste Wahl jedes Slots wird in Rust gegen die Ausschlüsse geprüft.

## Kontext

B-935. Bestand: `docs/rules/klang.md` (Klangbild, Ausschlüsse, Mischpegel) und `rust/crates/k3c-game/src/audio/klang_tests.rs` (Port des Go-Tests, drei Tests, `PENDING_MUSIC` für Musik) bestehen schon; `klang.md` verwies noch auf die entfernten Go-Dateien. Es gibt keinen Slot, der ersetzt werden müsste (die Prüfung ist grün).

## Erlaubte Dateien

- `docs/rules/klang.md`

## Nicht-Ziele

Abhören (🧑, AC-03), Musik (SN1.2).

## Schritte

1. `klang_tests.rs` ausführen (3 Tests).
2. Verweise in `klang.md` auf die Rust-Dateien umstellen.
3. `task check:diff`.

## Fertig, wenn

- [ ] AC-01: Klangbild steht schriftlich unter `docs/rules/klang.md`.
- [ ] AC-02: `klang_tests.rs` grün (erste Wahl ohne Ausschlüsse, Musik als Ausnahme).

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

AC-01 und AC-02 nachgewiesen: Das Klangbild steht in `docs/rules/klang.md`; `cargo test -p k3c-game --lib audio::klang` 3 Tests grün (erste Wahl aller Effekt-Slots frei von Ausschlüssen, Musik als Ausnahme). Kein Slot musste ersetzt werden. Verweise in `klang.md` zeigen jetzt auf Rust statt Go. Offen: Abhören am TV (B-935/AC-03, 🧑).
