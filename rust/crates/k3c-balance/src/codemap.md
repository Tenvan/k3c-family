# rust/crates/k3c-balance/src/

## Responsibility

Module des Balancings; jede Datei nennt im Kopfkommentar ihre Herkunft und Regel.

## Design

- Läufe: `run.rs` (Matrix, Einzellauf, Bericht), `parallel.rs`, `island_world.rs`, `helps.rs`, `scope.rs`, `seedmode.rs`, `replay.rs` (Aufzeichnung und Wiedergabe).
- Bots: `bots.rs` (Profile), `bot_*.rs`, `crown_bot.rs`, `prices.rs`.
- Messen und Bewerten: `metrics*.rs`, `economy_measures.rs`, `ship_need.rs`, `figures*.rs`, `progress.rs`, `targets.rs`, `evaluate.rs`, `groups.rs`, `baselines.rs`, `delta.rs`.
- Werte ändern (nur im Speicher): `vary.rs`, `variant.rs`, `sensitivity.rs`, `curves.rs`, `tune*.rs`.
- Bericht: `summary*.rs`, `hints.rs`, `insights*.rs`, `report_html.rs`.
- Hilfen: `base64.rs`, `sha256.rs`, `fehler.rs`; nur für Tests `testutil.rs`.

## Flow

`insights_files.rs` › `write_reports` baut die Auswertung und schreibt `.md` und `.html`. `report_html.rs` › `report_html` setzt Stil, Skripte, Daten und Bilder in die Vorlage aus `../report/`. Die zehn Bilder stehen in `ASSETS` (Schlüssel, Stück, Animation) und kommen aus `public/grafik/gemalt/<gruppe>/<id>/`: `manifest.json` nennt Datei und Bildgröße (`datei`, `frameW`, `frameH`), `data_uri` schneidet das erste Bild zu und bettet es ein. Fehlt eines, zeigt die Seite dafür ein `◆`.

## Integration

- Abhängigkeiten: `k3c-sim`, `k3c-data`, `k3c-level`, `k3c-det`.
- Konsument: `k3c-game` (`src/runs`, `tests/runs_ref.rs`).
- Tests gegen Go: `rustref_tests.rs`. Tests mit gemalten Bildern überspringen sich ohne Grafik, mit `K3C_PAINTED_REQUIRE` ist das ein Fehler (`report_html_tests.rs` › `painted_root`).
