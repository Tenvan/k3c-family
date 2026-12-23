# GM2.1 · Malbibliothek, gemalte Szene und Welt im Spiel

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm2/1-malbibliothek-und-welt
- **Abhängig von:** –
- **Tickets:** B-1334, B-1335, B-1337
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-13

## Ziel

`tools/paint/` malt die Landschaft, die Plattform rechnet die gemalte Szene, `world/painted/` setzt die Oberwelt zusammen; Pfeiltasten sind Standard.

## Kontext

Vorbilder S1 bis S3 der Vorschau, Bestandsaufnahme des Codes vom 2026-12-23.

## Erlaubte Dateien

- `tools/paint/**`, `tools/Taskfile.yml`, `tools/checkdiff/**`, `tools/rustpaket/**`, `tools/preview/**`
- `rust/Taskfile.yml`, `Taskfile.yml`, `.github/workflows/ci.yml`, `tsconfig.json`, `.gitignore`
- `rust/crates/k3c-platform/**`, `rust/crates/k3c-data/**`, `rust/crates/k3c-rig/**`, `rust/crates/k3c-game/**`
- `data/look.json`, `data/painted.json`, `docs/glossar.md`, `**/codemap.md`

## Nicht-Ziele

Simulation, Balancing, Spielstände.

## Schritte

1. Malbibliothek mit Landschaft, `gen:gemalt`, Bau und CI.
2. Szene in der Plattform (Shader, Lichtkarten, Wasser, Abschluss) mit Tests auf der Grafikkarte.
3. Farbtafeln und Himmelsbahnen in `data/painted.json`.
4. Lader und `world/painted/`, Aufnahme mit `--gpu`.
5. Vergleich mit den Vorbildern, Licht und Kronen nachschärfen, Flimmern messen.
6. Pfeiltasten als Standard.

## Fertig, wenn

- [x] AC-01 bis AC-04: Vitest `tools/paint` grün, `task gen:gemalt` läuft.
- [x] AC-05 bis AC-08: Tests in `k3c-platform`, `k3c-data`, `k3c-game` grün, Messung ohne Sprung.
- [x] AC-09: Spielbilder in der Vorschau.
- [x] AC-13: Tests für Eingabe und Tasten-Hinweise grün.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-01 bis AC-03 geprüft: Vitest `tools/paint` (gleiches Stück bitgleich, Schlüssel je Gruppe, Zusätze mit gleicher Bildzahl).
- AC-04 geprüft: `task gen:gemalt` malt alles in 3 min 22 s, ein zweiter Lauf malt nichts.
- AC-05 geprüft: `world/painted/painted_world_tests.rs`, dazu Rückfall auf den Papierschnitt (`launch_tests.rs`).
- AC-06 geprüft: `gpu_tests.rs` auf der Grafikkarte (Strahlen, Lampen, Wasser), `heaven_tests.rs` (Quelle wechselt nur im Dunkeln).
- AC-07 geprüft: `woods_tests.rs`.
- AC-08 geprüft: 45 Bilder stehend und reitend, kein Sprung (Werte in B-1335 › Notizen).
- AC-09 geprüft: Bilder im Teil „Im Spiel“ der Vorschau, zwei Spieler am Tag.
- AC-13 geprüft: Tests für Eingabe, Tasten-Hinweise und Menü; die alten Tasten des Profils gelten weiter.
- Zusätzlich: Anzeige des Grafikspeichers („belegt von Grenze“) in der Leistungsanzeige.
- Abweichung: Ein Teil der Test-Vergleiche mit Go kennt jetzt die neuen Tasten (`still_hud.rs`) und den Berufsnamen aus B-1009 (`runs_ref.rs`, war schon auf `main` rot).
