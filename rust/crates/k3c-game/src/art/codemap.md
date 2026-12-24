# rust/crates/k3c-game/src/art/

## Responsibility

Lädt die Grafik des Spiels: Papier-Sheets je Level (`public/grafik` über `data/paper.json`, Entscheidung 005), die
Rig-Bibliothek (`k3c-rig`) und die Schrift. Fachmodule holen ihre Bilder hier, damit sie `k3c_rig` nicht selbst importieren.

## Design

- `library.rs`: `Library` (Schrift, Rigs, Sheets der gebrauchten Level), `Config` (`DEFAULT_GRAFIK_DIR`,
  `DEFAULT_RIG_DIR`, `DEFAULT_FONT_PATH`), `SheetKey`, schrittweises Laden (`LevelLoad`: `step`, `abort`, `progress`),
  `plan_levels`, `diff_sheets`, `budget`.
- `manifest.rs` (Papier-Manifest, `Manifest`, `Anim`, `read_manifest`, `resolve`, `group_assets`), `plan.rs` (`Plan`,
  `SheetSpec`: Pfade, Maße, Budget, nur Manifeste und PNG-Köpfe), `sheet.rs` (`Sheet` als Streifen auf der GPU,
  `frame_at`, `draw`, `upload`), `png.rs` (Hülle um `k3c_rig::paint::read_png`), `budget.rs` (`Budget`, Texturbytes).
- Gemalte Blätter aus `gemalt/`: `painted_files.rs` (`Files`: Kennungen, Manifeste, Blätter lesen; nur Dateien), `painted.rs`
  (`Painted`: was gerade auf der GPU liegt, je Kennung ein Stück mit `Clip`, Merkpunkten und Bytes; `epoch(ebene)` steigt mit
  jedem neuen Laden), `packs.rs` (`Packs`: „gemeinsam“ immer, dazu höchstens zwei Ebenen; Vorladen, Frist, Freigeben,
  kaputte Ebenen; was dazugehört, sagt `Book`, im Spiel `game/levels_painted.rs`), `pack_load.rs` (`Load`: ein Paket in Streifen
  hochladen), `background.rs` (`Background`: Lesefäden mit begrenztem Kanal).
- `library_ahead.rs`: Papier-Sheets neben dem laufenden Spiel laden (`LevelLoad::step_ahead`). `brush.rs`
  (`Brush`, `View`, `Place`: Zeichnen in den Punkten der Vorbilder, 45,3 je Unit).
- `spelltime.rs`: gemeinsame Zeiten der Zauber für `actors`, `fx`, `props` und `audio` (`spell_time`, `gesture_peak`), Umkreis und
  Wartezeit bis zum Einschlag (`spell_reach`, `Blasts`), Uhr ohne Pausen (`ShowClock`), Wechsel der Welt (`Seen`). `flashes.rs`
  (`Flashes`: ein Blitz-Kontingent je Stufe, höchstens drei je Sekunde).
- `rigs.rs`: Rig-Figuren (`load_rigs`, `new_painter`, `new_actor`, `actor_frame`; reicht `Painter`, `Actor`, `State`
  durch). `font.rs` (`Font`, `load_font`, `measure`, `draw`), `outline.rs` (Text mit schwarzer Kontur, `OutlineCache`), `gilt.rs` (Schrift mit Metallverlauf, Zierlinie, Raute, Krone).
- Datenblöcke aus `data/paper.json` bzw. `data/native.json`: `scales.rs` (Anzeige-Maßstab, Kachelung, Größenstufen),
  `seamap.rs` (Seekarte), `voyage.rs` (Schiffsfahrt, `VoyageLook`), `worldimages.rs` (Welt-Titelbilder, `STANDARD_WORLD`).
  `datafile.rs`: Dateien aus `data/` (`K3C_DATA_DIR`, neben der EXE, sonst eingebettet). `ArtError` in `mod.rs`.
- `skins.rs`: Welt-Skins (B-994) beim Laden der Level auflösen (`Skins::prepare` mit `Rules` je Fachmodul, Rückfall
  auf das Basis-Asset mit Log), im Frame nur `active`/`get`.

## Flow

Level-Wechsel → `plan_levels` liest Manifeste und PNG-Köpfe, meldet alle fehlenden Dateien gesammelt und das Budget →
`LevelLoad::step` lädt Sheets (Pixel dekodieren, auf die Zeichenfläche hochladen) → Zeichner holen `sheet` bzw. den
Rig-Actor und zeichnen. Fehlt die Schrift, wird das mit Pfad gemeldet statt still zu ersetzen.

Gemalte Ebenen: `game/loading_beside.rs` meldet je Takt, wer wo steht und wohin er gleich geht (`Packs::want`) → Fäden lesen PNG
und rechnen die Verkleinerungen → am Anfang von `draw` lädt `Packs::run` Streifen bis zum Budget des Bilds (`ROOM`, 4 MiB) hoch →
mit dem letzten Streifen gilt die Ebene als bereit (`Library::painted_for`, `painted_level`). Bis dahin bleibt die Hälfte des
Wartenden schwarz.

## Integration

- Abhängigkeiten: `k3c-rig`, `k3c-data`, `k3c-platform`, `png`; Daten `data/paper.json`, `data/native.json`, `public/grafik/`, `public/rig/`.
- Konsumenten: `actors`, `demo`, `devtools`, `fx`, `game`, `hud`, `menu`, `props`, `replay`, `still`, `world`.
