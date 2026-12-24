# TI1.8 · Landschaften von Mine, Eisenstollen und Kristallhöhle

- **Status:** fertig
- **Typ:** Umsetzung
- **Agent:** autonom
- **Domäne:** CLI
- **Lane:** –
- **Modell:** opus
- **Umgebung:** offline
- **Branch:** ti1/8-landschaften-der-tiefen
- **Abhängig von:** TI1.5
- **Tickets:** B-1362, B-1363, B-1364, B-1365, B-1366, B-1367, B-1368
- **Kriterien:** AC-39, AC-40, AC-41, AC-42, AC-43, AC-44, AC-45, AC-46, AC-47, AC-48, AC-49, AC-50, AC-51, AC-52, AC-53, AC-54, AC-55, AC-56, AC-57, AC-58, AC-59, AC-60, AC-61, AC-62, AC-63

## Ziel

Mine, Eisenstollen und Kristallhöhle sind gemalt, mit eigenem Licht, Lava und Kristallherz.

## Kontext

Vorbilder S258 bis S265 der Vorschau, Stil der gemalten Oberwelt (GM2 bis GM4).

## Erlaubte Dateien

- `tools/paint/assets/**`, `data/{painted,look.json}`
- `rust/crates/k3c-game/src/world/**`

## Nicht-Ziele

Regeln und Werte der Simulation.

## Schritte

1. Blätter je Schicht malen.
2. Licht, Lava und Orte in den Daten.
3. Bilder allein und zu zweit in die Vorschau.

## Fertig, wenn

- [x] AC-39 nachgewiesen.
- [x] AC-40 nachgewiesen.
- [x] AC-41 nachgewiesen.
- [x] AC-42 nachgewiesen.
- [x] AC-43 nachgewiesen.
- [x] AC-44 nachgewiesen.
- [x] AC-45 nachgewiesen.
- [x] AC-46 nachgewiesen.
- [x] AC-47 nachgewiesen.
- [x] AC-48 nachgewiesen.
- [x] AC-49 nachgewiesen.
- [x] AC-50 nachgewiesen.
- [x] AC-51 nachgewiesen.
- [x] AC-52 nachgewiesen.
- [x] AC-53 nachgewiesen.
- [x] AC-54 nachgewiesen.
- [x] AC-55 nachgewiesen.
- [x] AC-56 nachgewiesen.
- [x] AC-57 nachgewiesen.
- [x] AC-58 nachgewiesen.
- [x] AC-59 nachgewiesen.
- [x] AC-60 nachgewiesen.
- [x] AC-61 nachgewiesen.
- [x] AC-62 nachgewiesen.
- [x] AC-63 nachgewiesen.

## Prüfen

`task check:diff` einmal vor dem Commit, währenddessen gezielte Tests.

## Ergebnis

- AC-39: tools/paint/assets/mine/mine.test.ts: zeigt hinter dem Weg mindestens drei Schichten der Mine in verschiedener Tiefe
- AC-40: mine.test.ts: bleibt unter 80 MiB; game/levels_painted_tests.rs: pakete_halten_ihre_obergrenzen (Landschaft ≤ 80). Gerechnet 65,4 MiB
- AC-41: world/painted/scatter_tests.rs: saeulen_halten_abstand_in_echten_leveln (Mine, sechs Level); mine.test.ts: hält Gerüste, Galgen, Pfähle und Halden fern. mine/stuetzwerk-tief steht ohne Abstand, liegt aber hinter allen Bauten (im Test geprüft)
- AC-42: L342 bis L347 (Mine, Schicht 1 bis 6), je zwei Bilder
- AC-43: world/painted/places_tests.rs: chunk_arten_der_tiefen_haben_stuecke; props/nature_tests.rs: copperVein zeigt ader-kupfer
- AC-44: Messung zu zweit am 24.12.: im Mittel 60 Bilder je Sekunde, ohne Bildschirmtakt 290 bis 490. Einzelne Hänger entstehen beim Anzeigen und treten auch mit einer fast leeren Szene auf (B-1376)
- AC-45: S411 (alle fünf Ebenen nebeneinander, Bühne hell); Magenta-Anteil der Blätter der Mine höchstens 0,2 % (.n-Blätter sind Lichtrichtungen und zählen nicht)
- AC-46: world/painted/scatter_tests.rs: nur_die_naechsten_lampen_bleiben; mine.test.ts: lässt von 24 Punktlichtern je Zelle 6 für Feuer und Bauten frei. Der Deckel gilt für die Lichter der Landschaft
- AC-47: ironhold.test.ts: zeigt hinter dem Weg mindestens drei Schichten des Eisenstollens in verschiedener Tiefe
- AC-48: ironhold.test.ts: bleibt unter 80 MiB; game/levels_painted_tests.rs: pakete_halten_ihre_obergrenzen (Landschaft ≤ 80). Gerechnet 63,2 MiB
- AC-49: scatter_tests.rs: saeulen_halten_abstand_in_echten_leveln (Eisenstollen); ironhold.test.ts: hält die Pfeiler fern. eisen/mast steht ohne Abstand, liegt aber hinter allen Bauten (im Test geprüft)
- AC-50: L321 bis L328 (Halle, Ofen, See, Pfeiler, Handwerk, Boden, Lava, vorn)
- AC-51: places_tests.rs: chunk_arten_der_tiefen_haben_stuecke; nature_tests.rs: ironVein zeigt ader-eisen
- AC-52: Messung zu zweit am 24.12.: im Mittel 60 Bilder je Sekunde, siehe AC-44
- AC-53: S411 (alle fünf Ebenen nebeneinander, Bühne hell); Magenta-Anteil der Blätter des Eisenstollens höchstens 0,3 %
- AC-54: lava_tests.rs: streifen_deckt_die_schadenszone_auf_ein_zehntel_unit (gegen on_lava); ironhold.test.ts: deckt mit der Lava … genau die Schadenszone
- AC-55: lava_tests.rs: ohne_streifen_gilt_die_ebene_nicht_als_gemalt, lader_verlangt_die_stuecke_des_streifens
- AC-56: crystal.test.ts: zeigt hinter dem Weg mindestens drei Schichten der Halle in verschiedener Tiefe
- AC-57: crystal.test.ts: bleibt unter 80 MiB; game/levels_painted_tests.rs: pakete_halten_ihre_obergrenzen (Landschaft ≤ 80). Gerechnet 68,7 MiB
- AC-58: scatter_tests.rs: saeulen_halten_abstand_in_echten_leveln (Kristallhöhle); crystal.test.ts: Abstand von Tor und vorderen Prismen
- AC-59: L406 bis L410 (Kristallhöhle, Schicht 1 bis 5), dazu L303 und L304
- AC-60: places_tests.rs: chunk_arten_der_tiefen_haben_stuecke; nature_tests.rs und depths.test.ts: drei Kristalladern
- AC-61: Messung zu zweit am 24.12.: im Mittel 60 Bilder je Sekunde, siehe AC-44
- AC-62: S411 (alle fünf Ebenen nebeneinander, Bühne hell); Magenta-Anteil der Blätter der Kristallhöhle höchstens 0,4 %
- AC-63: k3c-data/src/painted_tests.rs: puls_ist_begrenzt (Prüfung beim Laden, Dauer ≥ 0,34 s); crystal.test.ts: atmet langsam (Dauer > 3 s, Daten 7 s)
