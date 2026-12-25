# rust/crates/k3c-balance/

## Responsibility

Balancing und Testläufe (Port von `engine/balance`): Bots spielen eine Szenario-Matrix ohne Fenster, das Crate misst, bewertet gegen Zielkorridore und schreibt den Bericht als JSON, Markdown und HTML.

## Design

- `Cargo.toml`: `k3c-sim`, `k3c-data`, `k3c-level`, `k3c-det`, dazu `serde`, `serde_json`, `png`.
- Quellcode in `src/` (siehe [`src/codemap.md`](src/codemap.md)), Tests als `*_tests.rs` daneben.
- `report/`: Vorlage, Stil und vier Skripte des HTML-Berichts, eingebettet von `src/report_html.rs`. Das Studio hat eine eigene Kopie (`rust/tools/crates/k3c-studio/src/balance/report/`).
- `Taskfile.yml`: Namensraum `balance` (Läufe sind gesperrt, siehe `CLAUDE.md`).

## Flow

`Matrix` → `run` → `Report` → `Summary` → `Insights` → `balance-<Zeit>.json`, `.md`, `.html`.

## Integration

- Daten: `data/*.json`; Bilder des HTML-Berichts: `public/grafik/gemalt/` (nicht eingecheckt, `task gen:gemalt`).
- Orakel: `testdata/rust/balance/` (eingefroren).
- Konsument: `k3c-game` (`src/runs`, `tests/runs_ref.rs`).
