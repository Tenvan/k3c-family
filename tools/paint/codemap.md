# tools/paint/

## Responsibility
Maler der gemalten Grafik (Entscheidung 015): rechnet Landschaft, Figuren, Bauten und Gegenstände aus Code und legt sie als PNG-Raster mit Manifest nach `public/grafik/gemalt/<gruppe>/<id>/` (nicht eingecheckt). Fehlen die Bilder, zeigt das Spiel den Papierschnitt.

## Design
TypeScript unter bun, nur Node-APIs, keine fremde Bibliothek. Zufall nur aus Seeds (`core/noise.ts`): gleiche Quellen ergeben bitgleiche Bilder.

| Datei | Rolle |
|---|---|
| `main.ts` | Aufruf `[gruppe \| gruppe/id] … [--alles]`; je offenem Stück ein eigener Prozess, `K3C_PAINT_JOBS` begrenzt die Zahl (Vorgabe: Kerne minus 4) |
| `registry.ts` | Gruppen sind die Ordner unter `assets/` mit `index.ts` (`stuecke: Stueck[]`) |
| `make.ts` | malt alle Bewegungen eines Stücks, schreibt Raster und Manifest |
| `args.ts` | Prüft die Angaben zu `main.ts`: Unbekannte Schalter, Gruppen und Stücke brechen ab, bevor gemalt oder aufgeräumt wird |
| `stamp.ts` | Stempelt bei jedem Lauf von `main.ts`, auch auf aktuellen Blättern, `quelle` (Quellgruppe, für die Pakete je Ebene) und `treffer` (Sekunden bis zum Schlag, Schuss oder Ruf der Wesen aus den Tiefen) ins Manifest; `bun tools/paint/stamp.ts [gruppe \| gruppe/id]` zieht nur die Manifeste nach (nicht in `make.ts`, das steckt im Schlüssel) |
| `cache.ts` | Schlüssel je Gruppe aus `core/`, `assets/shared/` und `assets/<gruppe>/` (ohne Tests); Ziel `ZIEL`, für Tests über `K3C_PAINT_OUT` umgelenkt |
| `core/asset.ts` | `Stueck`, `Bewegung`, Maßstab (45,3 Bildpunkte je Unit) |
| `core/body.ts`, `core/bake.ts` | Formenblatt und sein Backen zu Farbe und Normalen mit Pinselstrichen |
| `core/brush.ts`, `core/image.ts`, `core/color.ts`, `core/noise.ts` | Striche, Bild mit vier float-Kanälen (vormultipliziert), Farben, Rauschen |
| `core/pack.ts`, `core/png.ts` | Raster um den gemeinsamen Fußpunkt, PNG schreiben |
| `assets/<gruppe>/` | die Stücke: `landscape`, `king`, `folk`, `foes` (Gegner und Bosse), `stronghold`, `houses`, `things`, `effects` (Treffer, Staub, Geschosse), `spells` (Zauber der Klassen), `hud` und `hud-extra` (Anzeige; Radar im Fluss: `anzeige/radar` und `anzeige/radar-band`), `seachart` (Seekarte), `worldviews` (Lade- und Weltbilder, Weltkarten, Trophäen nach `weltbilder/`; gehören in kein Paket, das Spiel lädt sie einzeln, `art/stills.rs`); `river-<tiefe>` (eigener Fluss je Tiefe nach `fluss-*/`, mit den Helfern aus `river/`) |
| `assets/<gruppe>/` je Ebene | `cave`, `mine`, `ironhold`, `crystal` (Landschaft unter Tage), `foes-<tiefe>` (Gegner und Bosse), `forest-things` (nur Oberwelt), `depths` (was mehrere Tiefen teilen: Erzbrocken, Höhlenbusch, Bodenfeuer, Flächenschlag), `veins-<tiefe>` (Abbauorte: je Ader `idle` und das Zeichen des Auftrags als `idle+markiert`; `veins-crystal` malt Fels und erloschene Kristalle einmal, dazu als reine Farblagen zum Addieren `ader-kristall-licht` und `-schein` je Variante und den Stern `-funkeln` für die Merkpunkte `funkeln-1` …; Bausteine in `veins/`, das ist keine Gruppe), `lair` (Bau des Endbosses), `bossground-<tiefe>` samt `bossground-forest` (Gebiet des Endbosses) |
| `assets/<gruppe>/` je Welt | `landscape-<welt>`, `houses-<welt>` (gleiche Kennungen und Maße wie `landscape` und `houses`), `things-worlds`, `foes-worlds`, `mounts-worlds` (Rappe und Kamel) |
| Ordner ohne `index.ts` | gemeinsame Bauteile: `shared/build`, `river`, `bossground` (Risse, Schwärme, Schädel); Entwürfe weiterer Reittiere, noch nicht im Spiel: `mounts-beasts`, `mounts-forest`, `mounts-noble` |

Die Kennung eines Stücks (`<gruppe>/<id>`, z. B. `landschaft/wiese`) ist der Zielordner, nicht der Quellordner.

## Kanäle der Bilder
Im Speicher sind die Bilder vormultipliziert, im PNG steht gerade Farbe (`core/png.ts`). Die Art wählt das Spiel beim Zeichnen (`Art` in `rust/crates/k3c-platform/src/scene.rs`), gerechnet wird in `backend/scene/paint.wgsl` und `water.wgsl`. „Ton“ ist eine Stelle in einer Farbreihe der Ebene (`data/painted/<ebene>.json`): Farbe und Tageszeit kommen erst im Spiel.

| Art (Shader) | Rot | Grün | Blau | Deckkraft |
|---|---|---|---|---|
| Himmel `himmel-striche` (`HIMMEL`) | x zur Strichmitte (0,5 = 0, ±64 Punkte) | y ebenso | Helligkeit, 0,5 = unverändert | Zufall je Strich |
| Wasser `wasser-striche` (`water.wgsl`, `roh`) | wie Himmel | wie Himmel | Helligkeit | Zufall je Strich (Takt) |
| fern: Berge, Wälder, Burg (`FERNE`) | Ton | Seite zum Licht, 0,5 = keine | Dunstanteil | Form |
| wolke (`WOLKEN`) | Ton | Normale x | Normale y | Form |
| stamm (`STAMM`) | Ton | Normale x (breite Stücke: Zeile mit `soft`, siehe unten) | Moos | Form |
| laub (`BLATT`) | Ton | Normale x | Normale y | Form |
| gras (`HALM`) | Ton im tiefen Schatten | Zuwachs bei Bodenlicht | Moos | Form |
| ufer (`UFER`) | Ton im Schatten | Zuwachs bei Bodenlicht | Stein | Form |
| vorn (`SCHERENSCHNITT`) | Ton | – | – | Form |
| Nebel (`NEBEL`) | – | – | – | Dichte |
| Schlagschatten (`SCHATTEN`) | – | – | – | Stärke |
| farbe: Mond, Sterne, Blüten, Beeren (`FARBE`) | Farbe | Farbe | Farbe | Form |
| Figuren und Bauten (`FIGUR`) | Farbe | Farbe | Farbe | Form |

Die Lichtseite eines Stamms springt genau unter der Quelle um. An schmalen Stämmen sieht man das nicht, an breiten Stücken (Decke, Lochlippe, Säulen ab etwa 200 Punkten) steht dort eine senkrechte Naht. Solche Zeilen bekommen in `data/painted/<ebene>.json` das Feld `soft` (Breite des Übergangs in Punkten, üblich 60; 0 oder weggelassen = harter Wechsel wie im Wald).

Figuren und Bauten haben dazu je Bewegung:
- `<name>.n.png` (Normalen): Rot und Grün = Normale x und y (0,5 = flach), Blau = Lichtanteil × (1 + Glanz) / 2, Deckkraft wie die Farbe.
- `<name>.g.png` (Glut): leuchtet selbst, liegt deckend auf Schwarz, das Spiel addiert sie.

`WALDGRUND` und `STRAHLEN` rechnet der Shader ohne Bild. Am Waldrand laufen beide über den Schleier aus (`saum` in `scene.wgsl`; Werte aus `Woods::veil` in `rust/crates/k3c-game/src/world/painted/woods.rs`, Mittel der Walddichte über 9 Units zu jeder Seite). Was im Waldgrund versinkt (Stämme und Laub mit `haze`, Nebel im Wald), folgt ihm und nimmt am Rand die Dunstfarbe an.

## Ablage
- `<name>.png` (dazu `.n.png`, `.g.png`): Raster mit `spalten` Bildern je Zeile, 4096 Punkte breit höchstens, 4 Punkte Rand; Panoramen (`ring`) unbeschnitten.
- `manifest.json`: `schluessel`, `quelle` (`stamp.ts`), `masstab`, `ring`, `roh` und je Bewegung `frames`, `fps`, `rahmen` (1/32 Unit, Fußpunkt bei 0/0), `frameW`, `frameH`, `spalten`, `weg`, `punkte` (Units ab Fußpunkt), `treffer` (`stamp.ts`).
- Bewegungen: ruhende Stücke heißen `ruhe`; `name+zusatz` liegt Bild für Bild über `name`, `name@variante` ersetzt es (gleiche Bildzahl).

## Flow
1. `task gen:gemalt [-- gruppe | gruppe/id] [--alles]` → `main.ts` vergleicht je Stück den Schlüssel im Manifest, malt nur Offenes.
2. `male` → `core/pack` → `core/png`; `cache.lege` tauscht den fertigen Ordner als Ganzes ein.
3. Das Spiel lädt alles beim Start (`rust/crates/k3c-game/src/art/painted.rs`).

## Integration
- `gen:gemalt` läuft vor `rust:run`, `rust:game:build` und `rust:game:dev`; CI hält `public/grafik/gemalt` im Cache.
- `tools/rustpaket pruefen` verlangt `public/grafik/gemalt/landschaft` im Paket.
- Tests (`*.test.ts`) im Vitest der Wurzel, Wegwerf-Ordner unter `.work/tmp` (`testbox.ts`); `task check:diff` prüft Lint, Typen und Tests, malt aber nichts.
