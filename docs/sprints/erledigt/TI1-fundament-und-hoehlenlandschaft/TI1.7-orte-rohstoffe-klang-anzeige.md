# TI1.7 · Orte, Rohstoffe, Klang und Anzeige der Tiefen

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/7-orte-rohstoffe-klang-anzeige
- **Abhängig von:** TI1.5
- **Tickets:** B-1350, B-1351, B-1352, B-1353
- **Kriterien:** AC-27, AC-28, AC-29, AC-30, AC-31, AC-32, AC-33, AC-34, AC-35, AC-36, AC-37, AC-38

## Ziel

Orte und Rohstoffe unter Tage sind gemalt, jede Ebene klingt eigen, und die Anzeige sagt, wo man ist und wann Gefahr droht.

## Kontext

Vorbilder S258 bis S265 der Vorschau, Stil der gemalten Oberwelt (GM2 bis GM4).

## Erlaubte Dateien

- `tools/{paint,soundpaint}/**`, `public/audio/**`, `data/**`
- `rust/crates/k3c-game/src/{audio,hud,props,world}/**`, `rust/crates/k3c-platform/src/**`

## Nicht-Ziele

Regeln und Werte der Simulation.

## Schritte

1. Orte und Rohstoffe malen.
2. Musik, Umgebung, Schritte und Hall je Ebene.
3. Ebenennamen und Augen der Aggression.

## Fertig, wenn

- [x] AC-27 nachgewiesen.
- [x] AC-28 nachgewiesen.
- [x] AC-29 nachgewiesen.
- [x] AC-30 nachgewiesen.
- [x] AC-31 nachgewiesen.
- [x] AC-32 nachgewiesen.
- [x] AC-33 nachgewiesen.
- [x] AC-34 nachgewiesen.
- [x] AC-35 nachgewiesen.
- [x] AC-36 nachgewiesen.
- [x] AC-37 nachgewiesen.
- [x] AC-38 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-27: world/painted/places_tests.rs: jede_chunk_art_ist_genannt (places == chunkWeights, leere Liste = ohne)
- AC-28: world/painted/places_tests.rs: orte_halten_abstand_zu_bauplaetzen_und_rohstoffen (echte Level, 5 Ebenen, Orte 6 Units breit)
- AC-29: cave.test.ts: malt alles, was das Spiel nennt; depths.test.ts: malt genau die Stücke; forestThings.test.ts: malt das Gatter
- AC-30: S317 (Steinader neben Leuchtpilzen und Farn in der Höhle), S315 (Tafel aller Rohstoffe), S316, S334
- AC-31: audio/depths_tests.rs: every_depth_has_its_music_carpet_and_river (Teppich > 0,7 und Fluss > 0,2 je Tiefe)
- AC-32: audio/depths_tests.rs: levels_match_the_biomes_and_come_from_the_generator (Datei selbst-erzeugt-*, liegt vor)
- AC-33: K267 (Höhle), K270 (Mine), K273 (Eisenstollen), K276 (Kristallhöhle), je eine mp3 in .preview/media
- AC-34: audio/depths_tests.rs: every_depth_has_its_music_carpet_and_river (music[0].slot == music:tiefe:<ebene>)
- AC-35: audio/klang_tests.rs: first_choice_follows_sound_image; PENDING_MUSIC enthält nur noch music:ende und music:fest*
- AC-36: K266 (Höhle), K269 (Mine), K272 (Eisenstollen), K275 (Kristallhöhle), je eine mp3 in .preview/media
- AC-37: hud/depth_tests.rs: augen_oeffnen_sich_mit_der_aggression, welle_unter_tage, tageszeiten_nur_wo_man_den_himmel_sieht; Bild S365
- AC-38: hud/depth_tests.rs: jede_ebene_hat_einen_namen (5 Ebenen, lean.level und biome, de und en)
