# KN1.1 · Boss ohne Sheet hält das Spiel nicht an

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** sonnet
- **Umgebung:** offline
- **Branch:** kn1/1-boss-platzhalter
- **Abhängig von:** –
- **Tickets:** B-1322
- **Kriterien:** AC-01

## Ziel

Ein fehlendes Boss-Sheet bricht den Lauf nicht ab; der Boss wird als Platzhalter gezeichnet, genau ein Log.

## Kontext

B-1322. Kette: `actors/levels.rs` (level_sheets) → `art/library.rs` begin_levels → `art/plan.rs` plan_level (ein fehlendes Manifest lässt alles scheitern) → `game/loading.rs` → `game/fault.rs` „Grafik fehlt“; weiterer Weg `game/levels.rs`, Start `launch.rs`. Boss-Look `actors/catalog.rs` add_bosses. Ansatz: fehlende Boss-Sheets vor begin_levels aussortieren (`Library::usable`), Platzhalter in `actors/draw.rs` draw_sheet, Muster für Rückfall mit Log `art/skins.rs`. Pfade unter `rust/crates/k3c-game/src/`. Entscheidung autonom: die Regel „Grafik fehlt“ wird nur für Boss-Sheets aufgeweicht (B-993 verlangt Platzhalter).

## Erlaubte Dateien

- `rust/crates/k3c-game/src/actors/**`
- `rust/crates/k3c-game/src/art/**`
- `rust/crates/k3c-game/src/game/**`

## Nicht-Ziele

Andere Grafik-Gruppen weich laden.

## Schritte

1. Fehlschlagender Test.
2. Boss-Sheet aussortieren, Platzhalter zeichnen, ein Log.
3. `task check:diff`.

## Fertig, wenn

- [ ] AC-01: Test: Boss ohne ladbares Sheet wird als Platzhalter gezeichnet, genau ein Log.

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

AC-01 umgesetzt und geprüft: `actors/placeholder.rs` nimmt nicht ladbare Boss-Sheets vor `begin_levels` aus der Liste und zeichnet einen Platzhalter, je Asset ein Log (`placeholder_tests.rs`); `cargo test -p k3c-game --lib` 1205 grün, clippy und fmt sauber. Andere Grafik hält weiter mit „Grafik fehlt“ an. Sichtprüfung 🧑: Boss ohne Sheet erscheint als magentafarbener Block.
