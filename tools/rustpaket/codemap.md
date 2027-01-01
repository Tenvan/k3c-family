# tools/rustpaket/

## Responsibility

CLI für den Paketbau des Rust-Spiels (`task rust:game:build`, RU57): `lizenzen` erzeugt `LIZENZEN.txt` (B-1121), `raeumen` entfernt fremde Dateien unter `<Paket>/data` (B-1443), `pruefen` prüft den Paketordner `dist/k3c-game` gegen die feste Liste (B-1137).

## Design

TypeScript unter bun, nur Node-APIs (RU71); Aufruf `bun tools/rustpaket/main.ts lizenzen|raeumen|pruefen …`.

- `main.ts` (Einstieg), `app.ts`: Unterbefehle `lizenzen` (`-exe`, `-rust`, `-target`, Vorgabe `x86_64-pc-windows-msvc`) und `raeumen` (`-data`), `pruefen` (`-max-exe-mib`, `-lokal`, `-data`), Flags über `../checkdiff/flags`; ohne gültigen Unterbefehl Exit 2, sonst Exit 1 mit Meldung bei Fehler.
- `lizenzen.ts`: `cargo metadata --locked --filter-platform` (Windows-Ziel), Programme ohne Shell (`../checkdiff/exe`); der Kopf kommt aus `k3c-game licenses`, die Pakete von `k3c-game` vereinigt `mergePackages`; `linkedPackages` nimmt ab einem Wurzel-Paket alle fremden Pakete über normale Abhängigkeiten (keine Workspace-Mitglieder, keine Build-/Dev-Abhängigkeiten); `render` schreibt je Crate Name, Version, SPDX und die LICENSE-/COPYING-/NOTICE-Dateien (als Bytes, nur ohne `\r`); ohne Lizenzdatei stehen SPDX, Quelle und je Kennung der volle Standardtext da, ohne SPDX oder Standardtext bricht es ab.
- `standard.ts`: Standardtexte aus `texte/` (`MIT`, `Apache-2.0`, `MPL-2.0`, feste Liste), Inhaber aus `authors` ohne E-Mail (leer: „The <Name> developers“).
- `daten.ts`: `raeumen` löscht nur unter `<Paket>/data`, was es in `data/` des Repos nicht gibt (Groß- und Kleinschreibung zählt, darum vor dem Kopieren), samt leer gewordener Ordner; Verknüpfungen darin werden selbst entfernt, nie verfolgt; abgelehnt werden leerer Pfad, `..`, verknüpftes Paket oder `data/`, Ordner ohne `k3c-game.exe` und die Repo-Daten selbst. `repoDaten` liefert auch `pruefen` die Liste.
- `pruefen.ts`: `pruefe` über eine Dateiliste (testbar ohne Platte), `listEntries` liest sie: Pflichtdateien (`k3c-game.exe`, `README.txt`, `LICENSE`, `LICENSE-ASSETS`, `LIZENZEN.txt`, `public/schrift/LICENSE`) und -ordner (`data`, `data/worlds`, `public/audio`, dazu je gemalter Gruppe `public/grafik/gemalt/<gruppe>` mit Manifest; die Liste `PAINTED_DIRS` gleicht der Test mit den Gruppen aus `tools/paint` ab), verbotene Dateien (Go- und Entwickler-Reste, Endungen `.go`, `.rs`, `.pdb`, `.tmp`) und Ordner, alte Grafik (`public/rig`, alles in `public/grafik` außer `gemalt/`), Start ohne Konsolenfenster (`readSubsystem` liest den Kopf der `k3c-game.exe`), EXE-Größe (`k3c-game.exe` G1, 40 MiB), Symbol und Manifest in der EXE (`ressourcen.ts`, B-1118; `k3c-game/build.rs` bettet sie ein), in `LIZENZEN.txt` Crate-Abschnitte mit je einem Lizenztext, fremde Dateien unter `data/`; `-lokal` (im Bau `game:dist`) duldet `saves/`, `reports/`, `trace/`, die beim Spielen aus dem Paketordner entstehen, der strenge Lauf `game:dist:check` und die CI nicht.
- `testdata/`: Mini-Crates für die Tests.

## Flow

`rust:game:dist` (rust/Taskfile.yml): `rustpaket raeumen` → `tools/sync` der Dateien, Cheat-Fenster daneben → `rustpaket lizenzen` → `rustpaket pruefen -lokal`; `rust:game:dist:check` ruft `pruefen` streng.

## Integration

- Aufrufer: `rust/Taskfile.yml` (`game:dist`, `game:dist:check`); Eingabe `cargo metadata` im Ordner `rust/`.
- Tests: `daten.test.ts`, `lizenzen.test.ts`, `pruefen.test.ts` mit `testdata/` (Vitest der Wurzel).