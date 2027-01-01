# rust/crates/k3c-sim/src/companion/

## Responsibility

Begleiter der Spieler 3 und 4 (B-1333, Regeln `docs/rules/koop.md` § 3, Werte `data/companion.json`): Figuren ohne Krone, die bei einem der zwei
Monarchen sind, kämpfen, zahlen, heilen und beim Bauen helfen. Nur native Regeln, kein Zufall.

## Design

- `state.rs`: `CompanionCommand` (Eingabe), `Companion`, `Companions` (Liste je Stufe und Werte, Feld `World::companions`). Nie in `World::players`.
- `step.rs`: Takt einer Stufe (Zeiten, Laufen, Bildgrenze, Wechsel-Taste). `fight.rs`: Schlag, Pfeil, Heilen, `targets` und `hit` für die Gegner.
- `work.rs`: Zahlen (`as_player`: für die Dauer des Aufrufs als Spieler am Ende der Liste), Sammeln, Mitbauen.
- `travel.rs`: `join`, `leave`, `rest` (wartet ohne Spieler), `follow` (Sprünge und Mitkommen), `bring` (Inselwechsel). `save.rs`: Spielstand.
- `mod.rs`: `enable`, `set_command`, `find`, `view_span` (Bereich, den die Bildhälfte zeigen muss).

## Flow

`set_command` → `world::step` ruft `step` nach den Monarchen → `island::travel` ruft `follow` nach deren Wechseln.

## Integration

- Aufrufer: `world/step.rs`, `island/{create,travel,switch,save,save_load}.rs`, `enemies/`, `state/common.rs`, `economy/players.rs`, `k3c-room` (`room/companions.rs`).
