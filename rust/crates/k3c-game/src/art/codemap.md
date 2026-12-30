# rust/crates/k3c-game/src/art/

## Responsibility

Lädt die Grafik des Spiels: die gemalten Pakete (`public/grafik/gemalt`, Entscheidung 015), einzelne Bilder und die Schrift.
Fachmodule holen ihre Bilder hier und lesen keine Dateien selbst.

## Design

- `library.rs`: `Library` (Schriften, Stand der gemalten Grafik, `packs`, `stills`), `Config` (`DEFAULT_GRAFIK_DIR`,
  `DEFAULT_FONT_PATH`), `default_config` für das Spiel, `repo_config` für Tests, Messungen und Replay.
- `png.rs` (`read_png` vormultipliziert, `read_png_raw` für Datenbilder), `pngio.rs` (`Image`, aufgenommene Bilder schreiben und
  lesen: `--shots`, F12).
- Gemalte Blätter aus `gemalt/`: `painted_files.rs` (`Files`: Kennungen, Manifeste, Blätter lesen; nur Dateien), `painted_files_cut.rs` (Wesen laden dicht gepackt), `painted.rs`
  (`Painted`: was gerade auf der GPU liegt, je Kennung ein Stück mit `Clip`, Merkpunkten und Bytes; `epoch(ebene)` steigt mit
  jedem neuen Laden), `packs.rs` (`Packs`: „gemeinsam“ immer, dazu höchstens zwei Ebenen; Vorladen, Frist, Freigeben,
  `lost`: einzelne kaputte Stücke, ohne die jede Ebene lädt; was dazugehört, sagt `Book`, im Spiel `game/levels_painted.rs`), `effect_sheets.rs` (Blätter, die Effekte und Wetter brauchen, `covers` für `world`), `pack_faults.rs` (`cut`: ein kaputtes Blatt fehlt nur im Bild, Boss-Gebiet und eigener Fluss weichen dem bisherigen; `Broken`: Ebene mit kaputter Tabelle oder Landschaft, den Grund liefert `Packs::fault`), `pack_need.rs` (`Need` mit Ebene und Welt, `Book`, was gemeinsam ist), `pack_dress.rs` (Kleid einer Welt, `dress` in `data/painted-packs.json`: Statt des gemeinsamen Bilds lädt das der Welt, im Bestand liegt es unter dem gemeinsamen Namen; fehlt es oder ist es kaputt, bleibt das gemeinsame), `pack_homes.rs` (`Homes`: `data/painted-packs.json`, auch welche Bewegungen niemand zeigt und welche Stücke der Start verlangt), `riders.rs` (ein Reiterblatt zerfällt in Licht und zwei Spielerfarben), `pack_riders.rs` (`Packs::ride`: lädt je Takt nur gerittene Tiere, gewünschte Zauber und Begleiter, `run_wishes` neben und vor dem Ebenen-Paket; das alte Bild bleibt die Frist liegen; ein kaputtes Blatt macht jeden Reiter lahm, der es braucht), `pack_load.rs` (`Load`: ein Paket in Streifen
  hochladen), `pack_river.rs` (`River`: lädt den eigenen Fluss einer Ebene oder den bisherigen, nie beide; ein kaputtes
  Flussblatt kostet nur den Fluss), `background.rs` (`Background`: Lesefäden mit begrenztem Kanal).
- `complete.rs`: Prüfung beim Start (`files`): jedes Stück der Liste `pieces`, die Bewegungen der Effekte und die Tabellen der
  gemalten Welt; der Fehler ist die einzeilige Meldung für den Spieler. `painted_files_check.rs` (`Files::flaw`) prüft ein
  Stück: Manifest, Dateien da und nicht leer, bei Reitern beide Farben. Welche Ebenen gemalt sind, sagt
  `k3c_data::painted::PAINTED_LEVELS`.
- Bilder außerhalb der Pakete: `stills.rs` (`Stills`: große Einzelbilder wie Lade- und Weltbilder, frei nach dem ersten Bild
  ohne Anfrage), `worldview.rs` (`WorldViews`: welches Bild zu Welt und Tiefe gehört, `draw_view` mit drei Lagen, `STAND`: Bewegung von Trophäe und Weltkarte),
  `chartpack.rs` (`ChartPack`: alle Blätter der Seekarte). Karte und Ladebild liegen nie zugleich, das Hochladen teilen sie sich
  mit den Paketen (`ROOM`).
- Nur für Tests: `asked.rs` (merkt sich Farbformen mit ihrer Quelldatei, fehlende gemalte Blätter und welche Anzeige im Bild ist), `dry.rs` (`Dry`: alle gemalten Stücke
  aus den Manifesten ohne Bilder; `sheets`: nur die genannten), `record.rs` (`Record`: Zeichenfläche, die Bilder, Lage und Lichter mitschreibt; `over_white`: was die Rechtecke von einem weißen Bild übrig lassen), `painted_files_plan.rs` (geplanter Speicher eines Pakets).
- `boss_ground.rs`: Geometrie und Blätter der Gebiete der Endbosse (NW8.4); `props` zeichnet, `world` spart die Deko aus.
- `brush.rs` (`Brush`, `View`, `Place`: Zeichnen in den Punkten der Vorbilder, 45,3 je Unit).
- `spelltime.rs`: gemeinsame Zeiten der Zauber für `actors`, `fx`, `props` und `audio` (`spell_time`, `gesture_peak`), Umkreis und
  Wartezeit bis zum Einschlag (`spell_reach`, `Blasts`), Uhr ohne Pausen (`ShowClock`), Wechsel der Welt (`Seen`). `flashes.rs`
  (`Flashes`: ein Blitz-Kontingent je Stufe, höchstens drei je Sekunde).
- `font.rs` (`Font`, `load_font`, `measure`, `draw`), `outline.rs` (Text mit schwarzer Kontur, `OutlineCache`), `ink.rs` (Farben und Farbhelfer für `hud` und `devtools`), `gilt.rs` (Schrift mit Metallverlauf, Zierlinie, Raute, Krone), `gauge.rs` (Lebens- und Baubalken in Goldfassung für `actors` und `props`). `UNIT_PX` in `mod.rs`: Spiel-Pixel je Unit.
- Datenblöcke aus `data/paper.json` bzw. `data/native.json`: `worldview.rs`
  (`STANDARD_WORLD`: Ersatz für Welten ohne eigene Bilder), `voyage.rs` (Fahrzeit der Schiffsfahrt).
  `datafile.rs`: Dateien aus `data/` (`K3C_DATA_DIR`, neben der EXE, sonst eingebettet). `ArtError` in `mod.rs`.
- `skins.rs`: Welt-Skins (B-994) je Welt einmal gegen die gemalten Blätter auflösen (`Skins::follow` mit `Rules` je
  Fachmodul, im Takt; Rückfall auf das Basis-Asset mit Log), beim Zeichnen nur `active`/`get`.

## Flow

Fehlt die Schrift, wird das mit Pfad gemeldet statt still zu ersetzen.

Gemalte Ebenen: `game/loading_beside.rs` meldet je Takt, wer wo steht und wohin er gleich geht (`Packs::want`) → Fäden lesen PNG
und rechnen die Verkleinerungen → am Anfang von `draw` lädt `Packs::run` Streifen bis zum Budget des Bilds (`ROOM`, 4 MiB) hoch →
mit dem letzten Streifen gilt die Ebene als bereit (`Library::painted_for`, `painted_level`). Bis dahin bleibt die Hälfte des
Wartenden schwarz. Ist eine betretene Ebene kaputt, meldet `sync_packs` den Grund (`Game::report_fault`), sonst bliebe sie es für immer.

## Integration

- Abhängigkeiten: `k3c-data`, `k3c-platform`, `png`; Daten `data/paper.json`, `data/native.json`, `public/grafik/gemalt/`.
- Konsumenten: `actors`, `devtools`, `fx`, `game`, `hud`, `menu`, `props`, `replay`, `world`.
