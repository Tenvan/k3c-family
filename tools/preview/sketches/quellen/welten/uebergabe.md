# Übergabe: gemalte Bilder für Ägypten, Sengoku, Britannien

Stand 2026-12-24. Nichts committet, nichts im Spiel eingebaut. Vorschau: Gruppe „Eigene Welten“.

## Codes

| Bild | Ägypten (`nil`) | Sengoku | Britannien |
|---|---|---|---|
| Zielbild | S509 | S533 | S561 |
| Landschaft Tag / Nacht | L510 / L511 | L534 / L535 | L562 / L563 |
| Siedlung | S532 | S558 | S564 |
| Burg 1–3 / 4–5 | B513 / B514 | B536 / B537 | B569 / B571 |
| Turm | B515 | B538 | B573 |
| Mauer / Hintergrundmauer | B516 / B517 | B539 / B540 | B575 / B577 |
| Werkstatt | B518 | B541 | B579 |
| Bogner | B519 | B542 | B581 |
| Schmiede | B520 | B543 | B583 |
| Taverne | B521 | B544 | B568 |
| Lager | B522 | B545 | B570 |
| Kaserne | B523 | B546 | B572 |
| Heilplatz | B524 | B547 | B574 |
| Rüstkammer | B525 | B548 | B576 |
| Baumschule | B526 | B549 | B578 |
| Landstreicherlager und Hafen | B527 | B550 | B580 |
| Schiff im Bau | B528 | B551 | B582 |

Skizzen (nur Vorschläge, keine Regeln):
- Ägypten: B529 Sphinx (erwacht einmal je Nacht, jagt die vorderste Welle zurück), B530 Nilpegel (sagt die Flut voraus, danach doppelte Ernte), B531 Sonnentempel (speichert Tageslicht, verbrennt nachts den ersten starken Gegner)
- Sengoku: B557 Trommelturm (ruft alle Truppen an die bedrohte Seite), B559 Teehaus (Rast heilt schneller, lockt Helden an), B560 großes Torii (verbindet zwei weit entfernte Stellen)
- Britannien: B565 Schwert im Stein (je Blutmond ein Versuch, Königsschwert bis zum Morgen), B566 Tafelrunde (jeder Held mit Platz stärkt die anderen), B567 Zauberturm (zeigt abends die Richtung der stärksten Welle)

## Neue Dateien

`tools/paint/assets/landscape-{nil,sengoku,britannien}/` und `houses-{nil,sengoku,britannien}/`, je mit Test. Sonst schrieb nur die Vorschau in `codes.json`.
Kennungen: `landschaft-<welt>/<Name wie im Wald>`, `gebaeude-<welt>/<Name wie gebaeude-paper>`, `skizzen-<welt>/<name>`.

## Für den Einbau

1. Gruppen `landschaft-<welt>` und `gebaeude-<welt>` in `data/painted-packs.json` eintragen (der Test in `levels_painted_tests.rs` meldet fehlende) und in `PAINTED_DIRS` (`tools/rustpaket/pruefen.ts`). `skizzen-<welt>` nicht einbauen.
2. Entwürfe liegen in `.work/welten/<welt>.json` (von `welt.ts` erzeugt, nur in der Vorschau benutzt). `data/painted/<welt>.json` aus `forest.json` ableiten: Präfix tauschen, Farben aus `landscape-<welt>/tones.ts`. `STRAHLEN` gehört auf `rays.alpha`, `ZEILEN` auf `ramp` (Sengoku: krone, laubbaum → cloth; Britannien: busch → cloth).
3. Gemeinsam aus dem Wald bleiben: himmel-striche, wasser-striche, sterne, mond, nebel, schatten.
4. Nicht je Welt gemalt: Treppen, Gerüste, Laternen, Schilder, Feuer. Turm Sengoku ist die Pagode, Baumschule Britannien das Rundhaus aus `things-worlds/`.
5. Größe: je Welt rund 40 MB Blätter (Landschaft 17–18, Gebäude 21–23), Paketgrenze prüfen. Ein voller `gen:gemalt` malt die neuen Gruppen mit.
6. Britannien nutzt Teile aus Sengoku, beide nutzen `landscape-nil/kit/`. Importe gehen nicht in den Schlüssel ein: Nach Änderungen dort mit `--alles` malen.

## Offen

- Die Reihe „tanne“ hat keinen eigenen Stamm. Bei den hohen Kiefern Britanniens sind die Stämme darum grün; ein Teil `tanne-N-stamm` würde das lösen (Änderung am Spiel).
- Die Tannenreihe verdeckt teils die ferne Burg.
- Alles ist mit einem Nachbau der Szene in TypeScript geprüft, nicht im Spiel selbst.
- Skripte zum Nachstellen der Vorschau liegen in `.work/welten/*.ts` (`tafeln.ts`, `skizzen.ts`, `strasse.ts`, `landschaft.ts`, `<welt>-ziel.ts`); vorher mit `K3C_PAINT_OUT=.work/welten/gemalt` malen.

## Prüfstand

- 66 Tests der sechs Ordner grün (15 Landschaft, 51 Bauten), `tsc --noEmit` und `oxlint` ohne Meldung.
- Grenze für Merkpunkte: 0,4 Units zur Vorlage (vorher 0,35; das vorhandene Rundhaus liegt bei 0,36). Beim Turm dürfen Fenster- und Kristalllichter bis 2 Units abweichen, wegen der Pagode.
- Die gemalten Blätter in `.work/welten/gemalt` sind gelöscht, neu malen dauert wenige Minuten.
