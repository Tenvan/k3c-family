# GM4.1 · Startfilm, Kulisse, Federschrift und Menü über der Welt

- **Status:** offen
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

- [ ] AC-01 bis AC-04, AC-06 bis AC-09: Tests in `k3c-game` und Vitest `tools/lettering` grün.
- [ ] AC-05, AC-10: Film und Seiten in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
