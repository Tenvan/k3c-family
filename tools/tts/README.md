# Gesprochene Intro-Sätze

`sprechen.py` spricht die Sätze aus `intro.json` deutsch und englisch und legt sie nach `public/audio/stimme/`. Das läuft
ganz auf dem eigenen Rechner, ohne Konto und ohne Kosten. Das Spiel selbst braucht davon nichts, es spielt nur die Dateien ab.

- **Stimme:** Märchenerzähler, von 🧑 am 2026-12-30 nach Hörproben gewählt. Die Probe `stimme/maerchenerzaehler.flac` gibt
  den Klang vor, damit er in jedem Satz und jeder Welt gleich ist. Sie entstand mit `Qwen3-TTS-12Hz-1.7B-VoiceDesign` aus dieser Beschreibung:
  „Älterer deutscher Märchenerzähler, etwa 65 Jahre, tiefe, warme, leicht raue Stimme. Spricht akzentfreies Hochdeutsch,
  ruhig und langsam, mit natürlichen Pausen, geheimnisvoll, nah am Mikrofon, wie in einem Hörbuch.“
- **Programm:** Qwen3-TTS (`Qwen3-TTS-12Hz-1.7B-Base`), Apache 2.0.

## Einrichten (einmal je Rechner, rund 6 GB)

Gebraucht werden `uv` und `ffmpeg`. Aus der Repo-Wurzel, alles landet in `.work/tts`:

```bash
export UV_CACHE_DIR="$PWD/.work/tts/uv"
uv venv --python 3.12 .work/tts/venv
export VIRTUAL_ENV="$PWD/.work/tts/venv"
uv pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
uv pip install qwen-tts soundfile
```

Das Sprachmodell (4,5 GB) lädt der erste Lauf selbst.

## Sprechen

```bash
.work/tts/venv/Scripts/python tools/tts/sprechen.py             # alle Sätze
.work/tts/venv/Scripts/python tools/tts/sprechen.py intro-03    # nur dieser
```

Ein Satz braucht ohne Grafikkarte rund eine halbe bis mehrere Minuten. Klingt einer falsch betont, bekommt er in `intro.json`
ein anderes `"seed"` (Standard 7). Neue Texte stehen auch in `game/film/` (`line`) und `audio/voice.rs`, die der Welten (`koenigswald-*`, `nil-*`,
`sengoku-*`, `britannien-*`) in `game/film/tales/` und `audio/voice_tales.rs`. Ob jeder Satz in seine Einstellung passt,
prüfen `voice_tests.rs` und `tale_tests.rs`.
