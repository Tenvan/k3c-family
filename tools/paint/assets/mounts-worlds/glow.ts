// Was am Tier selbst leuchtet (Horn, Glutrisse, Geisterfeuer, Augen): gemalt auf das fertige Bild, damit keine Pinselstriche es verwischen.
import { Bild } from '../../core';
import type { Abb } from '../king/chain';
import { imAusschnitt } from '../king/frames';
import { FAKTOR, FEIN } from '../king/measures';
import { TEILE, type Ausschnitt, type Figurenblatt, type Teil } from '../king/sheet';
import type { Gemalt } from '../king/strokes';

/** Leuchtendes auf dem fertigen Bild; `imBild` rechnet Einheiten in Bildpunkte um, `mass` = Bildpunkte je Einheit. */
export interface Leuchten { farbe: Bild; glut: Bild; imBild: Abb; mass: number; /** Körperteil unter einem Bildpunkt, `null` = frei. */ teil: (u: number, v: number) => Teil | null }

/** Kleinste Deckkraft der Normalen: kein Stoff in Spielerfarbe (king/mask.ts). */
const OHNE_STOFF = 2 / 255;
/** Gesten halten Arm, Schwert und Schild vor den Hals: Was um das Tier herum brennt, bleibt dahinter. */
const VORN = new Set<Teil | null>(['arm', 'geraet', 'brust', 'kopf', 'rock']);
export function hinterReiter(l: Leuchten, malen: (l: Leuchten) => void): void {
  const farbe = l.farbe.kopie(), glut = l.glut.kopie();
  malen(l);
  for (let v = 0; v < farbe.h; v++) for (let u = 0; u < farbe.w; u++) {
    if (!VORN.has(l.teil(u, v))) continue;
    const i = (v * farbe.w + u) * 4;
    l.farbe.d.set(farbe.d.subarray(i, i + 4), i);
    for (let c = i; c < i + 3; c++) l.glut.d[c] = glut.d[c] + 0.35 * (l.glut.d[c] - glut.d[c]);
  }
}

/** Malt das Leuchtende auf das gemalte Tier; `glut` legt die Lichtebene erst an, wenn etwas leuchtet, sie kostet Speicher. Was neben die Figur kommt, bekommt flache Normalen, sonst läge es im Dunkeln. */
export function leuchte(b: Figurenblatt, g: Gemalt, glut: () => Bild, aus: Ausschnitt, malen: (l: Leuchten) => void, maske: boolean): void {
  malen({
    farbe: g.farbe, get glut() { return glut(); }, imBild: imAusschnitt(aus), mass: FAKTOR, teil: (u, v) => {
      const x = Math.floor(u * FEIN), y = Math.floor(v * FEIN);
      return x >= 0 && y >= 0 && x < b.w && y < b.h && b.teile[y * b.w + x] ? TEILE[b.teile[y * b.w + x] - 1] : null;
    },
  });
  for (let i = 3; i < g.farbe.d.length; i += 4) {
    const a = g.farbe.d[i], n = maske ? OHNE_STOFF : a;
    if (a > 0 && g.normal.d[i] < n) g.normal.d.set([n / 2, n / 2, n / 2, n], i - 3);
  }
}
