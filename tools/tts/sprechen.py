"""Spricht die Intro-Sätze aus intro.json mit der gewählten Stimme (Qwen3-TTS, Apache 2.0, lokal, ohne Konto).

Einrichten: siehe README.md. Aufruf aus der Repo-Wurzel:
  .work/tts/venv/Scripts/python tools/tts/sprechen.py [datei …]
Ohne Angabe alle Sätze; je Satz entstehen `<datei>.ogg` (deutsch) und `<datei>-en.ogg` (englisch).
"""

import json
import os
import pathlib
import subprocess
import sys
import types

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
WORK = ROOT / ".work/tts"
OUT = ROOT / "public/audio/stimme"
MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
SEED = 7
SPRACHEN = {"de": ("German", ""), "en": ("English", "-en")}

os.environ.setdefault("HF_HOME", str(WORK / "hf"))
sys.modules["sox"] = types.ModuleType("sox")  # braucht nur der 25-Hz-Teil der Bibliothek

import soundfile as sf  # noqa: E402
import torch  # noqa: E402
from huggingface_hub import snapshot_download  # noqa: E402
from qwen_tts import Qwen3TTSModel  # noqa: E402


def schneiden(wav: pathlib.Path, ogg: pathlib.Path) -> str:
    """Stille an den Rändern weg, Lautheit angleichen; liefert die Länge in Sekunden."""
    rand = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08"
    kette = f"{rand},areverse,{rand},areverse,loudnorm=I=-16:TP=-2"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-af", kette, "-ar", "44100", "-ac", "1",
                    "-c:a", "libvorbis", "-q:a", "4", str(ogg)], check=True)
    return subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(ogg)],
                          capture_output=True, text=True, check=True).stdout.strip()


def main() -> None:
    plan = json.loads((HERE / "intro.json").read_text(encoding="utf-8"))
    wahl = set(sys.argv[1:])
    fehlt = wahl - {s["datei"] for s in plan["saetze"]}
    if fehlt:
        sys.exit(f"unbekannte Sätze: {', '.join(sorted(fehlt))}")
    torch.set_num_threads(int(os.environ.get("FAEDEN", "8")))
    model = Qwen3TTSModel.from_pretrained(snapshot_download(MODEL), device_map="cpu", dtype=torch.float32)
    stimme = model.create_voice_clone_prompt(ref_audio=str(HERE / plan["stimme"]["ton"]), ref_text=plan["stimme"]["text"])
    OUT.mkdir(parents=True, exist_ok=True)
    for satz in plan["saetze"]:
        if wahl and satz["datei"] not in wahl:
            continue
        for kurz, (sprache, endung) in SPRACHEN.items():
            name = satz["datei"] + endung
            torch.manual_seed(satz.get("seed", SEED))
            ton, rate = model.generate_voice_clone(text=satz[kurz], language=sprache, voice_clone_prompt=stimme)
            wav = WORK / f"{name}.wav"
            sf.write(wav, ton[0], rate)
            print(name, schneiden(wav, OUT / f"{name}.ogg"), "s", satz[kurz], flush=True)


if __name__ == "__main__":
    main()
