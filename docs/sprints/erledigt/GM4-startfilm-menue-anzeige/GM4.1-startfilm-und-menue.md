# GM4.1 · Startfilm, Kulisse, Federschrift und Menü über der Welt

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** gm4/1-startfilm-und-menue
- **Abhängig von:** –
- **Tickets:** B-1339, B-1340
- **Kriterien:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10

## Ziel

Vom Start bis ins Spiel führt eine zusammenhängende gemalte Bildwelt.

## Kontext

Vorbild S3 der Vorschau; Welt aus GM2, Ton aus GM3.

## Erlaubte Dateien

- `rust/crates/k3c-game/**`, `**/codemap.md`
- `tools/lettering/**`, `tools/Taskfile.yml`, `tsconfig.json`, `public/schrift/**`

## Nicht-Ziele

Regeln der Simulation, neue Menüfunktionen.

## Schritte

1. Film mit eigener Insel, Drehbuch, Balken und Titel.
2. Übergang zur Kulisse, Abbruch, Schalter.
3. Schriften erzeugen und einbinden.
4. Seiten über der Welt zeichnen, Hauptmenü kürzen, Optionen erweitern.
5. Bilder und Film in die Vorschau.

## Fertig, wenn

- [x] AC-01 bis AC-04, AC-06 bis AC-09: Tests in `k3c-game` und Vitest `tools/lettering` grün.
- [x] AC-05, AC-10: Film und Seiten in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-01, AC-02, AC-03 geprüft: `game/film/film_tests.rs` (13 Einstellungen, 116 s, Kulisse ohne Schnitt, Abbruch, König im Bild).
- AC-04 geprüft: `tests/run_args.rs`, `local/settings_tests.rs`.
- AC-05: S208 (ganzer Film mit Ton), S238.
- AC-06, AC-07 geprüft: `menu/scenic_tests.rs`, `menu/table_tests.rs`.
- AC-08 geprüft: Vitest `tools/lettering`. AC-09 geprüft: `art/font_tests.rs`, `art/gilt_tests.rs`.
- AC-10: Gruppe „Menü“ der Vorschau, dazu S185 und S237.
- Behoben nach Ralfs Blick ins Spiel: Flackern im Film (Zoom schaukelte sich je Bild auf) und beim Reiten (Balken hingen am letzten Takt).
