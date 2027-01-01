# rust/crates/k3c-platform/src/

## Responsibility

Der fensterunabhängige Kern: Takt, Eingabe-Zustand, Sprite-Sammlung, Schrift, Formen, Messung und Headless-Lauf.

## Design

- `lib.rs`: Reexporte, `LOGICAL`, `Rect`, `Filter`, `Blend`, `TexId`, Traits `App` und `Canvas`.
- Takt und Lauf: `clock.rs` (`Clock::advance` → Anzahl Takte und `alpha`; `STEP` = 30 Hz, `MAX_STEPS`), `runner.rs` (`Runner`: Uhr, Eingabe, Takte, Zeichnen; im Test mit simulierter Uhr), `headless.rs` (`run_headless`, `run_headless_on` mit eigener Zeichenfläche; `NullCanvas` zählt Zeichenaufrufe, `NullCanvas::painting` nimmt auch gemalte Szenen an), `measure.rs` (`Measure`: Ringpuffer mit Bildabstand und CPU-Zeit, `Summary` als JSON).
- Eingabe: `input.rs` (`Key`, `PadButton`, `PadAxis`, `KeyState`, `PadState`, `InputState`, `InputScript` für Läufe ohne Fenster), `mouse.rs` (`MouseState`: Zeiger und Linksklick in logischen Koordinaten, `to_logical`; das Skript kennt keine Maus).
- Zeichnen: `batch.rs` (`Frame`: Rechteck-Instanzen und Dreiecke, geordnet nach Ebene, Ausschnitt und Aufruf; gleiche Textur, Art und Mischung bilden einen Draw-Call; `Inst`, `Vertex`, `Kind`), `frame_canvas.rs` (`impl Canvas for Frame`), `affine.rs` (`Affine` wie `ebiten.GeoM`), `shape.rs` (`Tris`: Kreis, Ring, Polygon per Ohren-Schnitt, Puffer wiederverwendet).
- Gemalte Szene: `scene.rs` (`Scene`, `Tones`, `Source`, `Lamp`, `Paint`, `Art`: alles, was die Shader wissen), `batch_scene.rs` (Szene je Zelle im `Frame`), `batch_read.rs` (Lesezugriff fürs Backend), `cut.rs` (`Cut`: Blatt ohne die leeren Ränder seiner Bilder, `Frame` rechnet die Stelle beim Zeichnen um), `pixels.rs` (`Pixels`: Bild samt gerechneter Verkleinerungsstufen, `halved` lässt die größte weg, `Strip`: Zeilen einer Stufe; so lädt `Canvas::texture_space` + `texture_rows` große Bilder über mehrere Bilder verteilt).
- Seitenverhältnis: `batch_wide.rs` (gezeichnet wird 1080 hoch und nach dem Fenster breit; `Frame::set_window` nimmt die Fenstergröße an, `Frame::fit_width` rechnet das fertige Bild als einzige Stelle auf die 1920 der Shader um, bei 16:9 bleibt jeder Wert).
- Text: `font.rs` (5×7-Pixel-Schrift), `ttf.rs` (`Fonts` über fontdue, Glyph-Atlas 2048 px, `AtlasUpdate`).
- Fertiges Bild: `Canvas::want_shot` wünscht es, `take_shot` liefert den `Shot` ab dem nächsten Bild; ohne Wunsch kopiert das Backend nichts.
- Ton: `audio.rs` (Trait `AudioOut`: Klang laden oder schon dekodiert übernehmen (`load`, `add`, `free`), Stimmen spielen, deren Lautstärke gleitet; `play` und `play_loop` liefern `None`, wenn das Gerät den Start abweist, höchstens `AUDIO_VOICES` Stimmen; `play_in` schickt einen Anteil (`Echo`) in einen der Räume aus `set_rooms`, `hold` hält eine Stimme an ihrer Stelle an; `Pcm` = geteilte 16-Bit-Samples, `NullAudio`, `open_audio`). `audio/limiter.rs` ist der Begrenzer, `audio/hall.rs` der Hall (`Hall`, 16 Leitungen, etwa 0,3 % eines Kerns je klingendem Raum). `decode_audio` dekodiert ohne Gerät, auch in einem anderen Faden.
- `window.rs`: `WindowMode` (Vollbild oder Fenster mit Größe, Lage und Rahmen), der Wunsch der App in `App::window`; die Größe des Monitors kommt über `App::monitor`.
- `log.rs`: Log nach stderr, jede Meldung beginnt mit einem Emoji; nach `to_file` auch in eine Logdatei (die vorige bleibt als `.alt.log`), `record` schreibt nur dorthin.

## Flow

Eingabe-Schnappschuss + Uhr → `Runner` → Takte → `App::step`; danach `App::draw` in einen `Canvas`; `Frame` sammelt Instanzen und Dreiecke, das Backend zeichnet sie.

## Integration

- `backend/` konsumiert `Frame`, `InputState`, `Fonts` und stellt das Tongerät hinter `AudioOut`.
- Konsumenten außerhalb: `k3c-game`.
