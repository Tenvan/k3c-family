# rust/crates/k3c-data/src/

## Responsibility

Lader und Datenstrukturen aller JSON-Dateien aus `data/` samt den Prüfungen beim Laden.

## Design

- `lib.rs`: Moduleinträge, `Fehler` (`Lesen`, `Json`, `Pruefung`; Text wie in Go), interne Helfer `decode` und `check`; reexportiert `Data`, `load_all`, `load_game`, `Source`.
- `source.rs`: `Source` (`Dir` oder `Embedded`), `from_env` (`K3C_DATA_DIR`, sonst `data` neben der EXE, sonst eingebettet), `choose`, `read(name)`.
- `data.rs`: `Data` (alle Dateien), `biome_ids`, `load_game`, `load_all`. `hub_layout.rs` (`spread`, `ground`) rechnet die Hub-Plätze nach der Breite der gemalten Häuser (`sizes::painted_widths`) und Turm und Mauer der ersten Zone dahinter; angewandt von `k3c-sim/src/world/hub_room.rs`.
- Sim und Wirtschaft: `economy`, `troops`, `enemies`, `bosses`, `buildings`, `hub`, `monarch`, `waves`, `events`, `goals`, `story`, `difficulty`, `island_sizes`, `ship`, `guards`, `ruins`; neu für Rust (Go kennt sie nicht): `cargo`, `coop`, `festival`, `hermits`, `mounts`, `weather`.
- Welt und Level: `biome`, `world` (Kopf der Welt-Dateien, `path`, `valid_id`), `ordered` (`Ordered<V>`: JSON-Objekt in Datei-Reihenfolge).
- Balancing: `balance_hints`, `balance_targets` (`load_targets`).
- Darstellung und Spiel: `look` (Profil `k2c`: Maßstab, Tönung der Nacht-Events, Plätze der Fackeln), `sizes`, `paper`, `light`, `painted` (Ebene des gemalten Looks aus `painted/<ebene>.json`, `PAINTED_LEVELS`: welche es gibt; `painted_tones` Farbtafeln, `painted_light` Licht, Verschattung und Wasser, `painted_river` eigener Fluss einer Ebene, `painted_rows` Zeilen, `painted_words` ihre Wörter, `painted_tables` Zugriff je Faden), `scenes` (gemalte Szenen aus `painted-scenes/`, `load` und die Gebiete der Endbosse), `scenes_sea` (gemalte Seekarte), `native`, `sounds`, `stresstests`.
- `omit.rs`: Hilfen für Go-`omitempty`. `*_tests.rs`, `testutil.rs`: Tests.

## Flow

Datei → `Source::read` → `decode` (serde) → Prüffunktion → Feld in `Data`; ein Fehler trägt das Präfix der Datei wie in Go (`data/bosses.json: …`).

## Integration

- Konsumenten: `k3c-level` (Biome, Regeln), `k3c-sim`, `k3c-room`, `k3c-game`, `k3c-balance`.
- Abhängigkeit: `k3c-det` (Go-Gleitkommatext).
