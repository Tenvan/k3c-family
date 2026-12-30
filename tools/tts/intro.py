import pathlib, re, subprocess, sys, json
root = pathlib.Path(__file__).resolve().parents[2]
h = root / ".work/tts"
film = root / "rust/crates/k3c-game/src/game/film"
lines = []
for f in sorted(film.glob("*.rs")):
    if "test" in f.name: continue
    for m in re.finditer(r'line:\s*\[\s*"([^"]+)"', f.read_text(encoding="utf-8")):
        if " " in m.group(1) and m.group(1) not in lines: lines.append(m.group(1))
out = root / "public/audio/stimme"; out.mkdir(exist_ok=True)
speaker = str(json.load(open(h / "voices/de_DE-thorsten_emotional-medium.onnx.json", encoding="utf-8"))["speaker_id_map"]["amused"])
for n, text in enumerate(lines, 1):
    wav = h / f"intro-{n:02d}.wav"
    subprocess.run([sys.executable, "-m", "piper", "--data-dir", str(h / "voices"), "-m", "de_DE-thorsten_emotional-medium", "-s", speaker,
                    "--length-scale", "1.1", "-f", str(wav)], input=text + "\n", text=True, encoding="utf-8", check=True)
    ogg = out / f"intro-{n:02d}.ogg"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", "loudnorm=I=-16:TP=-2", "-ar", "44100", "-ac", "1", "-c:a", "libvorbis", "-q:a", "4", str(ogg)], check=True)
    secs = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ogg)], capture_output=True, text=True).stdout.strip()
    print(n, secs, ogg.stat().st_size, text)
(out / "README.md").write_text("# Gesprochene Intro-Sätze\n\nErzeugt mit Piper 1.9.2, Stimme `de_DE-thorsten_emotional-medium` (amused), Lizenz der Stimme laut Modellkarte: CC0.\n", encoding="utf-8")
rs = ["//! Die gesprochenen Sätze des Intros (B-1520): Text der Einstellung, Klang-Slot, Datei unter `public/`.", "",
      "pub const VOICE: &[(&str, &str, &str)] = &["]
rs += [f'    ({json.dumps(t, ensure_ascii=False)}, "voice.intro{n:02d}", "audio/stimme/intro-{n:02d}.ogg"),' for n, t in enumerate(lines, 1)]
rs += ["];", "", "/// Slot zum Satz `line`, `None` ohne Aufnahme.", "pub fn slot_of(line: &str) -> Option<&'static str> {", "    VOICE.iter().find(|v| v.0 == line).map(|v| v.1)", "}", ""]
(root / "rust/crates/k3c-game/src/audio/voice.rs").write_text("\n".join(rs), encoding="utf-8", newline="\n")
