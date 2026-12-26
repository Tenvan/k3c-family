# rust/crates/k3c-platform/src/backend/

## Responsibility

Die einzige Stelle im Crate mit winit, wgpu, gilrs und rodio: Fenster und Ereignisschleife, GPU-Zeichnen eines `Frame`, Gamepads und Tongerät.

## Design

- `mod.rs`: `Config`, `run_window(app, cfg)` (winit-Fenster, Schleife, Messring).
- `window.rs`: Anzeige-Modus am Fenster (`sync` setzt einen geänderten Wunsch aus `App::window` um, aus dem Vollbild über zwei Bilder; `Port` ist im Test eine Attrappe; `monitor_size` für `App::monitor`).
- `gpu.rs`: `Gfx` (Gerät, Surface mit Fifo, Texturen, `render` zeichnet Instanzen und Dreiecke im Wechsel nach Draw-Call-Reihenfolge); `setup.rs`: Bind-Layout, Pipelines (Rechteck-Instanzen, Dreiecke), Puffer (`Grow`), Textur-Upload.
- Gemalte Szene: `scene/` (`mod.rs` Puffer und Bind-Groups, `pipes.rs` Pipelines, `passes.rs` Durchgänge Lichter, Verdeckung, Strahlen, Welt, Wasser, Leuchten, Abschluss, `targets.rs` Zwischenflächen bis 1920 × 1080, `noise.rs`, WGSL daneben); `gpu_upload.rs` (Platz anlegen, Streifen hochladen, Speicher zählen), `gpu_shot.rs` (`Offscreen`: Bild ohne Fenster; `Copy` und `Gfx::read`: das fertige Bild auf Wunsch, kopiert im Auftrag des Bilds vor dem Anzeigen).
- Shader: `shader.wgsl`, die der Szene in `scene/`.
- `keys.rs`: `map` (winit-`KeyCode` → `Key`, physische Taste); `pads.rs`: `Pads` über gilrs (`poll` füllt `InputState`, `PadEv`); `mod.rs` reicht `decode_sound` und `MAX_VOICES` an `lib.rs` weiter.
- `sound.rs`: `decode` (OGG, MP3, WAV → `Pcm`), `open`, `Sound` (Gerät, geladene Klänge, höchstens `MAX_VOICES` = 32 Stimmen). Jede Stimme ist eine eigene Quelle `Play` (`sound_voice.rs`) am Mischer über die geteilten Samples: Eine Schleife springt darin zurück, der Regler `Knob` lässt die Lautstärke in 15 ms gleiten und den Stopp ausklingen. Ein Raum ist eine Quelle `Chamber` am selben Mischer mit eigenem Eingang: Eine Stimme mit `Echo` spielt dort leiser ein zweites Mal, der direkte Klang bleibt unverzögert. Hinter dem Mischer sitzt `Master` mit `audio::Limiter` (Decke 0,8, 4 ms Vorschau): Zusammen übersteuern die Stimmen nie.

## Flow

winit-Ereignisse und `Pads::poll` → `InputState` → `Runner` → `App` → `Frame` → `Gfx::render` → `present`.

## Integration

- Genutzt über `run_window` und `open_audio` aus `lib.rs`; Konsument ist `k3c-game`.
- Abhängigkeiten: `winit`, `wgpu`, `pollster`, `gilrs`, `rodio`.
