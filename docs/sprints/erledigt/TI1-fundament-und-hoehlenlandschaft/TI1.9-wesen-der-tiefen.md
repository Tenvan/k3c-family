# TI1.9 · Zwölf Gegner und acht Bosse der Tiefen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/9-wesen-der-tiefen
- **Abhängig von:** TI1.5
- **Tickets:** B-1354, B-1355, B-1356, B-1357, B-1358, B-1359, B-1360, B-1361
- **Kriterien:** AC-64, AC-65, AC-66, AC-67, AC-68, AC-69, AC-70, AC-71, AC-72, AC-73, AC-74, AC-75, AC-76, AC-77, AC-78, AC-79, AC-80, AC-81, AC-82, AC-83, AC-84, AC-85, AC-86, AC-87, AC-88, AC-89, AC-90, AC-91, AC-92, AC-93, AC-94, AC-95, AC-96, AC-97, AC-98, AC-99

## Ziel

Alle 20 Wesen unter Tage sind gemalt, laufen, schlagen, fallen und haben die richtige Größe neben dem König.

## Kontext

Vorbilder S258 bis S265 der Vorschau, Stil der gemalten Oberwelt (GM2 bis GM4).

## Erlaubte Dateien

- `tools/paint/**`, `data/sizes.json`
- `rust/crates/k3c-game/src/{actors,fx,props}/**`

## Nicht-Ziele

Regeln und Werte der Simulation.

## Schritte

1. Blätter malen und in zwei Runden prüfen.
2. Größen, Treffermomente und Schwärme im Spiel.
3. Flächenschlag und Flammenspur sichtbar machen.

## Fertig, wenn

- [x] AC-64 nachgewiesen.
- [x] AC-65 nachgewiesen.
- [x] AC-66 nachgewiesen.
- [x] AC-67 nachgewiesen.
- [x] AC-68 nachgewiesen.
- [x] AC-69 nachgewiesen.
- [x] AC-70 nachgewiesen.
- [x] AC-71 nachgewiesen.
- [x] AC-72 nachgewiesen.
- [x] AC-73 nachgewiesen.
- [x] AC-74 nachgewiesen.
- [x] AC-75 nachgewiesen.
- [x] AC-76 nachgewiesen.
- [x] AC-77 nachgewiesen.
- [x] AC-78 nachgewiesen.
- [x] AC-79 nachgewiesen.
- [x] AC-80 nachgewiesen.
- [x] AC-81 nachgewiesen.
- [x] AC-82 nachgewiesen.
- [x] AC-83 nachgewiesen.
- [x] AC-84 nachgewiesen.
- [x] AC-85 nachgewiesen.
- [x] AC-86 nachgewiesen.
- [x] AC-87 nachgewiesen.
- [x] AC-88 nachgewiesen.
- [x] AC-89 nachgewiesen.
- [x] AC-90 nachgewiesen.
- [x] AC-91 nachgewiesen.
- [x] AC-92 nachgewiesen.
- [x] AC-93 nachgewiesen.
- [x] AC-94 nachgewiesen.
- [x] AC-95 nachgewiesen.
- [x] AC-96 nachgewiesen.
- [x] AC-97 nachgewiesen.
- [x] AC-98 nachgewiesen.
- [x] AC-99 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-64: tools/paint/assets/foes-cave/foes.test.ts › alle Bewegungen mit der vereinbarten Bildzahl
- AC-65: game/levels_painted_tests.rs › pakete_halten_ihre_obergrenzen; foes-cave/foes.test.ts › alle Blätter zusammen bleiben unter der Grenze
- AC-66: actors/sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig (Fledermaus nach sichtbarem Leib, ohne Flughöhe)
- AC-67: tools/paint/stamp.test.ts › kennt den Treffer jedes gemalten Wesens der Tiefen; trägt Sekunden nach. Im Spiel: foes_tests.rs › schlag_steigt_beim_treffer…
- AC-68: F305 Skelett, F306 Fledermaus, F307 Höhlentroll (Filme vor dunklem und hellem Grund neben dem König); im Spiel S372, S373
- AC-69: tools/paint/assets/foes-cave/bosses.test.ts › alle Bewegungen mit der vereinbarten Bildzahl, nur der Troll-König läuft
- AC-70: levels_painted_tests.rs › pakete_halten_ihre_obergrenzen; foes-cave/bosses.test.ts › die Blätter bleiben unter der Speichergrenze
- AC-71: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig; stamp.test.ts: kennt den Treffer jedes gemalten Wesens der Tiefen
- AC-72: S372 (Troll-König und Höhlen-Koloss neben dem König, Bild angesehen), S373; Filme F308, F309
- AC-73: tools/paint/assets/foes-mine/foes.test.ts › alle Bewegungen mit der vereinbarten Bildzahl
- AC-74: levels_painted_tests.rs › pakete_halten_ihre_obergrenzen; foes-mine/foes.test.ts › alle Blätter zusammen bleiben unter der Grenze
- AC-75: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig
- AC-76: tools/paint/stamp.test.ts › kennt den Treffer jedes gemalten Wesens der Tiefen; trägt Sekunden nach. Im Spiel: foes_tests.rs › schlag_steigt_beim_treffer…
- AC-77: F352 Zombie, F353 Rattenschwarm, F354 Minengeist (Filme neben dem König); im Spiel S374, S375
- AC-78: tools/paint/assets/foes-mine/bosses.test.ts › alle Bewegungen mit der vereinbarten Bildzahl, nur die Ratten-Königin läuft
- AC-79: levels_painted_tests.rs › pakete_halten_ihre_obergrenzen; foes-mine/bosses.test.ts › die Blätter bleiben unter der Speichergrenze
- AC-80: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig; stamp.test.ts: kennt den Treffer jedes gemalten Wesens der Tiefen
- AC-81: S374 (Ratten-Königin und Gruben-Fürst neben dem König, Bild angesehen), S375; Filme F355, F356
- AC-82: tools/paint/assets/foes-ironhold/foes.test.ts › Bewegungen, Bildzahl und Weg nach Vertrag
- AC-83: game/levels_painted_tests.rs › pakete_halten_ihre_obergrenzen (Gegner ironhold höchstens 60, jedes Blatt höchstens 16 MiB)
- AC-84: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig
- AC-85: tools/paint/stamp.test.ts › kennt den Treffer jedes gemalten Wesens der Tiefen; trägt Sekunden nach. Im Spiel: foes_tests.rs › schlag_steigt_beim_treffer…
- AC-86: F310 Lavaschleim, F311 Eisenkäfer, F312 Feuergeist (Filme mit dunkler und heller Reihe); im Spiel S376, S377
- AC-87: tools/paint/assets/foes-ironhold/bosses.test.ts › Bewegungen und Bildzahl nach Vertrag; nur der Golem wandert
- AC-88: game/levels_painted_tests.rs › pakete_halten_ihre_obergrenzen (Miniboss 25, Endboss 35, Blatt 16 MiB)
- AC-89: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig; stamp.test.ts: kennt den Treffer jedes gemalten Wesens der Tiefen
- AC-90: S376 (Lava-Golem und Schmelz-Titan neben dem König, Bild angesehen), S377; Filme F313, F314
- AC-91: tools/paint/assets/foes-crystal/foes.test.ts › alle Bewegungen mit der vereinbarten Bildzahl
- AC-92: levels_painted_tests.rs › pakete_halten_ihre_obergrenzen; foes-crystal/foes.test.ts › alle Blätter zusammen bleiben unter der Grenze
- AC-93: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig
- AC-94: tools/paint/stamp.test.ts › kennt den Treffer jedes gemalten Wesens der Tiefen; trägt Sekunden nach. Im Spiel: foes_tests.rs › schlag_steigt_beim_treffer…
- AC-95: F357 Kristallspinne, F358 Splitterwichte, F359 Kristallwächter (Filme neben dem König); im Spiel S378, S379
- AC-96: tools/paint/assets/foes-crystal/bosses.test.ts › Bewegungen und Bildzahl nach Vertrag; nur der Titan wandert
- AC-97: foes-crystal/bosses.test.ts › Speicher: Titan höchstens 25, Wächter höchstens 35, kein Blatt über 16 MiB; levels_painted_tests.rs › pakete_halten_ihre_obergrenzen
- AC-98: sizes_tests.rs: gemalte_groessen_steigen_und_bosse_ueberragen_den_koenig; stamp.test.ts: kennt den Treffer jedes gemalten Wesens der Tiefen
- AC-99: S378 (Splitter-Titan und Kristallherz-Wächter neben dem König, Bild angesehen), S379; Filme F360, F361
