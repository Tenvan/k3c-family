# TI1.5 · Höhle im Spiel, Lampen, Decke und Vorbereitung der Wesen

- **Status:** offen
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/5-hoehle-im-spiel
- **Abhängig von:** TI1.4
- **Tickets:** B-1349
- **Kriterien:** AC-16, AC-17, AC-18, AC-19, AC-20, AC-21, AC-22

## Ziel

Die Höhle ist im Spiel gemalt, und die Wesen-Sprints brauchen keinen Rust-Code mehr.

## Kontext

Plan Abschnitte 3, 4. Decke heute `rust/crates/k3c-game/src/props/decor.rs` (ab Zeile 73), `tree`-Falle `props/plan_entities.rs` und `world/painted/woods.rs`, Fenster `props/painted.rs`, Fackeln `world/light.rs`, Treffermoment `actors/painted.rs` (`lead`), `OWN` in `actors/gestures.rs`. Der Test `sizes_stimmen_mit_der_grafik` muss noch fehlende Blätter der Tiefen zulassen.

## Erlaubte Dateien

- `data/painted/cave.json`
- `data/look.json`
- `data/sizes.json`
- `rust/crates/k3c-game/src/**`
- `rust/crates/k3c-data/src/**`
- `tools/paint/core/**`
- `tools/paint/make.ts`
- `tools/paint/assets/foes/**`
- `tools/preview/**`
- `tools/rustpaket/**`
- `data/codemap.md`

## Nicht-Ziele

Gemalte Gegner der Tiefen; Klang.

## Schritte

1. `data/painted/cave.json` und Schalter in `look.json`.
2. Decke, Lampen, Fenster, Fackeln; `tree` bleibt Wurzel.
3. `treffer` ins Manifest (auch Waldgegner), `OWN` und 20 Zeilen in `sizes.json`.
4. Paketprüfung und Vorschau je Ebene (Stunde wählbar in Wald und Höhle).

## Fertig, wenn

- [ ] AC-16 bis AC-21: Tests grün.
- [ ] AC-22: Tag, Abend, Nacht in der Vorschau.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

Wird am Ende der Session ausgefüllt: Nachweis je Kriterium (`AC-01 geprüft: task check grün`,
`AC-02 verschoben: Grund, B-0NN`), wer manuell geprüft hat, Abweichungen vom Plan, neue Tickets. Bis dahin `–`.
