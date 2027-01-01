"""Spiel-Symbol (B-1118): die gemalte Krone der Anzeige auf nachtblauem Grund mit warmem Schein.

Aufruf aus der Repo-Wurzel: `python rust/crates/k3c-game/icon/make_icon.py` (braucht Pillow und das gerenderte Blatt
`public/grafik/gemalt/icons/icon-krone`). Schreibt `appicon.png` (256 px) und `icon.ico` neben dieses Skript.
"""
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
SHEET = HERE.parents[3] / "public/grafik/gemalt/icons/icon-krone"
SIZE = 1024
SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]


def crown() -> Image.Image:
    """Erstes Bild des Kronen-Blatts, auf seinen Inhalt beschnitten."""
    anim = json.loads((SHEET / "manifest.json").read_text(encoding="utf-8"))["animationen"]["idle"]
    img = Image.open(SHEET / anim["datei"]).convert("RGBA").crop((0, 0, anim["frameW"], anim["frameH"]))
    return img.crop(img.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())


def ground() -> Image.Image:
    """Abgerundetes Quadrat: Nachthimmel mit Schein hinter der Krone und feinem Goldrand."""
    night = Image.radial_gradient("L").resize((SIZE, SIZE))
    img = Image.composite(Image.new("RGB", (SIZE, SIZE), (7, 15, 20)), Image.new("RGB", (SIZE, SIZE), (32, 52, 82)), night)
    glow = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(glow).ellipse((170, 250, 854, 850), fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(110))
    img = ImageChops.screen(img, Image.composite(Image.new("RGB", img.size, (150, 96, 34)), Image.new("RGB", img.size), glow))
    img = img.convert("RGBA")
    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).rounded_rectangle((8, 8, SIZE - 9, SIZE - 9), radius=200, fill=255)
    ImageDraw.Draw(img).rounded_rectangle((20, 20, SIZE - 21, SIZE - 21), radius=188, outline=(212, 143, 66, 255), width=20)
    img.putalpha(mask)
    return img


def icon(size: int, art: Image.Image, base: Image.Image) -> Image.Image:
    """Eine Größe: klein füllt die Krone mehr Fläche."""
    share = 0.94 if size <= 24 else 0.86
    w = round(size * share)
    h = round(w * art.height / art.width)
    crowned = art.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=80))
    img = base.resize((size, size), Image.LANCZOS)
    img.alpha_composite(crowned, ((size - w) // 2, (size - h) // 2))
    return img


def main() -> None:
    art, base = crown(), ground()
    images = [icon(s, art, base) for s in SIZES]
    images[-1].save(HERE / "appicon.png")
    images[-1].save(HERE / "icon.ico", sizes=[(s, s) for s in SIZES], append_images=images[:-1])
    print("geschrieben:", HERE / "icon.ico")


if __name__ == "__main__":
    main()
