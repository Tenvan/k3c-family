# rust/crates/k3c-sim/src/mounts/

## Responsibility

Welt-Reittiere (RU62.8, B-970, B-1423), nur mit nativen Regeln: elf Tiere, je Stufe höchstens ein Gatter. Wer dort `price` Münzen einwirft,
reitet es bis zum Ende der Welt. Neue Mechanik nur in Rust.

## Design

- `mod.rs`: `mount_factors` (Tempo und Sprint je Spieler), `stamina_of`, `step_stamina`.
- `gate.rs`: `span_of` (nicht beim Endboss), `gate_x`
  (Platz aus Seed und Tiefe), `Island::enable_mounts` (welches Tier), `Island::clear_mount_gates` (Abstand zu Zahlzielen).
- `ability.rs`: `step` (Heilen, Umrennen, Bremsen, Glut), `of`, `in_forest`, `scents_whole_level` (Radar).
- `buy.rs`: `step_gate` (Einwurf mit Zahlen-Taste; zu wenig Münzen oder schon gekauft: abgelehnt, nichts abgezogen; beide Monarchen kaufen in
  Reihenfolge der Spieler-Indizes).
- Zustand: `World::mount_gate`, `World::embers` (`state/mount_view.rs`).

## Flow

`enable_mounts` setzt das Gatter beim Anlegen; der Spielerschritt ruft `step_gate`; danach liefert `mount_factors` die Stärke in die Bewegung, `ability::step` läuft im Takt der Stufe (`world/step.rs`).

## Integration

- Abhängigkeiten: `state`, `monarch` (`mount_of`), `k3c-rng`, `k3c-data` (`mounts.rs`).
- Daten: `data/mounts.json`.
- Konsumenten: `economy/players.rs`, `monarch/passives.rs`, `island`.
