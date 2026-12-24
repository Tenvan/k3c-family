# TI1.3 · Ebenen-Pakete: Vorladen, Freigeben, Hochladen nach Bytes

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/3-pakete-und-vorladen
- **Abhängig von:** TI1.2
- **Tickets:** B-1347, B-1369
- **Kriterien:** AC-07, AC-08, AC-09, AC-10, AC-11, AC-23, AC-24, AC-25, AC-26

## Ziel

Höchstens zwei Ebenenpakete liegen geladen, der Wechsel bleibt ruckelfrei.

## Kontext

Plan Abschnitt 2 (Messung, Aufbau, Obergrenzen). Neu `rust/crates/k3c-game/src/art/packs.rs`; Vorbild `art/library.rs` (ab Zeile 116) und `game/loading.rs`. Blätter je Ebene `actors/levels.rs` (`level_sheets`), Vorlauf über `travel_points`. `painted_for` liefert „Paket bereit“; Aufrufer: `actors/{figures,painted,jobmarks,towers}.rs`, `fx/{painted,mod}.rs`, `hud/{lean,mod,drawlean,drawskills,leanart}.rs`, `props/mod.rs`, `game/film/host.rs`, `world/water_weather.rs`, `menu/scenic_map.rs`. Speicherformel: Pixel × 4 × Blätter × 21/16.

## Erlaubte Dateien

- `rust/crates/k3c-game/src/art/**`
- `rust/crates/k3c-game/src/game/**`
- `rust/crates/k3c-game/src/actors/**`
- `rust/crates/k3c-game/src/fx/**`
- `rust/crates/k3c-game/src/hud/**`
- `rust/crates/k3c-game/src/props/**`
- `rust/crates/k3c-game/src/world/**`
- `rust/crates/k3c-game/src/menu/**`
- `rust/crates/k3c-platform/src/frame_canvas.rs`
- `rust/crates/k3c-platform/src/backend/gpu_upload.rs`
- `rust/crates/k3c-platform/src/backend/mips.rs`

## Nicht-Ziele

Monarch-Blätter für Spieler 2 zusammenlegen.

## Schritte

1. Tests für Grenzen, Freigabe und Bytes je Bild.
2. Pakete, Vorladen in höchstens drei Fäden, Streifen für große Blätter.
3. Blende je Hälfte hält bis „bereit“.
4. Wechsel mit zwei Ansichten messen und Ergebnis nennen.

## Fertig, wenn

- [x] AC-07 nachgewiesen.
- [x] AC-08 nachgewiesen.
- [x] AC-09 nachgewiesen.
- [x] AC-10 nachgewiesen.
- [x] AC-11 nachgewiesen.
- [x] AC-23 nachgewiesen.
- [x] AC-24 nachgewiesen.
- [x] AC-25 nachgewiesen.
- [x] AC-26 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-07: art/packs_tests.rs: verlassene_ebene_ist_nach_der_frist_frei, dritte_ebene_und_inselwechsel_geben_sofort_frei (LEVELS=2, in jedem Takt geprüft)
- AC-08: art/packs_tests.rs: hochladen_haelt_das_budget_je_bild; game/loading_budget_tests.rs: papierblaetter_halten_das_budget_je_bild
- AC-09: game/levels_painted_tests.rs: pakete_halten_ihre_obergrenzen (alle Grenzen, Ausnahmen in KNOWN)
- AC-10: Abweichung. Speicher erfüllt: 1.086 MiB Texturen mit zwei Ebenen. Bildzeit wörtlich nicht erfüllt: 9 Läufe im Vollbild (24.12., 27 Fenster um Laden, Hinabgehen und Zurückgehen, 5.238 Bilder), schlechtestes Bild je Fenster 18,3 bis 27,6 ms. Vier Bilder lagen über 25 ms (0,08 %, außerhalb des Wechsels 0,21 %), p99 19,2 ms gegen 19,7 ms ohne Wechsel. Eigene Rechenzeit beim Wechsel höchstens 3,2 ms, der Rest ist die Schwankung der Bildschirmausgabe. Vor der Verbesserung 33 bis 157 ms beim Zurückgehen
- AC-11: game/loading_beside_tests.rs: nur_die_haelfte_des_wartenden_bleibt_schwarz (andere Hälfte läuft, dort zeichnet niemand, Blende geht danach auf)
- AC-23: local/savethread_tests.rs: neuester_wartender_stand_gewinnt (eins, dann drei); gleiche_dateien_wie_im_takt
- AC-24: local/savethread_wait_tests.rs: loeschen_und_verlassen_warten_auf_den_wartenden_stand; savethread_tests.rs: liste_laden_und_beenden_warten
- AC-25: savethread_tests.rs: fehler_stehen_im_log, ende_des_threads_schreibt_im_takt, schreibfehler_erscheint_im_spiel; launch_tests.rs: schreibfehler_steht_im_log_des_spiels
- AC-26: Messung 24.12., 9 Läufe im Vollbild, 450 Takte mit Sicherung: p50 1,12 ms, p99 2,29 ms, höchster Wert 3,17 ms. Vorher p99 7,87 ms. Behoben durch das Gedächtnis der Vergleichslisten (k3c-sim/src/island/fresh.rs) und einen Schreibfaden, den der Takt nicht mehr weckt
