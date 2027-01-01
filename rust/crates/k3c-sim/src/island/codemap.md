# rust/crates/k3c-sim/src/island/

## Responsibility

Insel (Port von `engine/sim/island*.go`, Entscheidung 003): ein Level mit mehreren Stufen, die im selben Takt laufen; jeder Spieler ist an eine
Stufe gebunden, das Material gehört der Insel, Gold dem Spieler. Dazu Welt-Dateien, Optionen, Sieg und Niederlage, Spielstand und Inselwechsel.

## Design

- `mod.rs`: `Island`, `step_island` (Takt aller Stufen, danach Aufträge, Einsiedler, Fest, Fracht, Reise, Wechsel, Sieg).
- `squad_stairs.rs`: Das Gefolge nimmt mit seinem Monarchen die Treppe. `watch.rs`: Wache in Ebenen, in denen gearbeitet
  wird; das Gefolge dort zählt mit. Beides nur nativ. `interplay_tests.rs`: alle NW10-Regeln zugleich, zwei Monarchen.
- `create.rs`: `CreateOptions`, `create_island`, `create_island_in`, `create_island_at`, `add_island_player`. `harbor_start.rs`: Start am Hafen, Bäume am Hafen (HB1.5); sein Platz steht in der Welt-Datei (B-1584).
- Welt-Datei: `data.rs` (`IslandDef`, `check_island`), `worlds.rs` (`WorldDef`, `load_world`, `parse_world`, `standard_world`), `worlds_decode.rs`
  (strenges Lesen), `keys.rs` (Schlüssel in Datei-Reihenfolge), `sizes.rs` (Chunk-Anzahlen), `nature.rs`, `endboss.rs` (Endboss der Insel, freiwilliger je höherer Stufe: `lair_options`, Kämpfe `Island::endboss` je Stufe, Siege `beaten_lairs`), `targets.rs` (Etappen).
- Regeln: `options.rs` (`IslandOptions`, Ziel/Niederlage), `victory.rs` (`check_victory`), `defeat.rs` (`defeat_losses`, `game_over`; Burgfall in jeder Ebene melden: `fall_event`,
  `spread_news`, `is_far`; Beutel der anderen Stufen: `purses_except`, `put_purses`, B-1435),
  `storage.rs` (Lager-Maximum), `errand.rs` (Ausrüstung von oben, `ascend`).
- Wechsel: `travel.rs` (Einzelwechsel der Stufe), `stairs.rs` (eine fertige Treppe setzt die Gegentreppe, B-1385), `switch.rs` (Inselwechsel am Steg).
- Häuser (native Regeln, B-1437, B-1448): `houses.rs` (Ort als reine Funktion aus Level, Hub-Stufe, Mauern und Türmen: `layout`, `missing_houses`), `house_move.rs` (hinstellen, umziehen, wegnehmen, Stufe des Hubs), `hub_storages.rs` (je Seite ein Lager).
- Spielstand: `save.rs` (`IslandSave`), `save_version.rs` (Major, Minor, Patch: `NATIVE_SAVE_VERSION`, `MINOR_STEPS`, `save_age`; ohne native Regeln `ISLAND_SAVE_VERSION` 14), `save_parse.rs`, `save_load.rs` (`from_island_save`), `save_v3.rs`, `save_v5.rs`,
  `save_v8.rs` (Migration auf Welt und Insel-ID).
  `fresh.rs`: Gedächtnis der frisch gebauten Vergleichsstufen (Schlüssel: alle Erzeugungs-Werte der Stufe), damit das Sichern sie nicht jedes Mal neu baut.

## Flow

Welt-Datei lesen und prüfen, `create_island` baut Stufen aus Biom, Seed und Plan, `step_island` rechnet pro Takt `world::step` mit `IslandRef`,
Sieg oder Niederlage beenden die Insel. Speichern schreibt `IslandSave`, Laden prüft und baut sie neu auf.

## Integration

- Abhängigkeiten: `world`, `state`, `unit`, `story`, `hub`, `k3c-level`, `k3c-rng`, `k3c-data`.
- Daten: `data/worlds/<id>.json`, `data/bosses.json`, `data/island-sizes.json`, `data/difficulty.json`.
- Konsumenten: `k3c-room` (Raum, Spielstände), `k3c-game`, `k3c-balance`, `merchant`, `monarch`, `portal`.
