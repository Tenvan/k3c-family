# TI1.5 · Höhle im Spiel, Lampen, Decke und Vorbereitung der Wesen

- **Status:** fertig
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

- [x] AC-16 nachgewiesen.
- [x] AC-17 nachgewiesen.
- [x] AC-18 nachgewiesen.
- [x] AC-19 nachgewiesen.
- [x] AC-20 nachgewiesen.
- [x] AC-21 nachgewiesen.
- [x] AC-22 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-16: props/plan_tests.rs: baum_bleibt_objekt_wo_die_ebene_keine_baeume_malt; props/nature_tests.rs: tree_look in cave = wurzel
- AC-17: level_tests.rs: fenster_und_feuer_brennen_unter_tage_immer_gleich (Höhle); heaven_tests.rs: unter_tage_brennen_die_lichter_immer_gleich (alle Lichtarten)
- AC-18: actors/foes_tests.rs: alle_wesen_steigen_beim_treffer_ein (alle 20 Wesen), schlag_steigt_beim_treffer_des_manifests_ein
- AC-19: actors/foes_tests.rs: endbosse_mit_eigenem_blatt_oder_ersatz (caveColossus, pitLord, smeltTitan mit und ohne Blatt)
- AC-20: actors/sizes_tests.rs: wesen_der_tiefen_steigen_an (alle 20 aus BEINGS, klein < stärker < Boss)
- AC-21: tools/rustpaket/pruefen.ts verlangt jede gemalte Gruppe mit Manifest, auch hoehle; pruefen.test.ts: verlangt die gemalte Gruppe %s mit Manifest
- AC-22: S289 (Tag), S290 (Abend), S291 (Nacht), je Fassung 2 vom 24.12. 02:38; dazu S292 bis S294
