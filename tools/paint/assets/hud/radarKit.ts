// Gemeinsames der Radar-Zeichen: ein heller Rand um jedes Zeichen und ein Lichtstrich auf dem Wasser darunter. Einheit = Bildpunkt bei 1080p,
// Fußpunkt unten in der Mitte auf der Wasserlinie. Gelesen wird aus drei Metern: große Flächen, ein Merkmal je Zeichen, keine Feinheiten.
import { backe, Bild, Blatt, fbm, glatt, hex, klemme, mix3, weich, type Ebenen, type RGB } from '../../core';
import { belichte } from './common';

export const DICHTE = 2;
export const HELL = hex('#fff0c8');
export const radarblatt = (breit = 72, hoch = 66) => new Blatt(breit, hoch + 12, 8, -breit / 2, -hoch);

type Farbe = (x: number, y: number) => RGB;
export const fleckig = (f: RGB, tief: RGB, hell: RGB, seed: number, g = 6): Farbe => (x, y) => { const n = fbm(x / g + seed, y / g, 3, seed) - 0.5; return mix3(f, n > 0 ? hell : tief, klemme(Math.abs(n) * 1.7)); };
export const FORM = { rund: 2.4, ao: 0.6, aoR: 2.4, glanz: 0.4 };

/** Legt unter das Zeichen einen Rand aus Licht und darum einen dunklen Saum, damit es auf hellem wie auf dunklem Wasser steht. */
function rand(q: Bild, f: RGB): Bild {
  const nah = weich(q, 1.5 * DICHTE), fern = weich(q, 4 * DICHTE), o = new Bild(q.w, q.h);
  for (let i = 0; i < q.d.length; i += 4) {
    const a = q.d[i + 3], x = (i / 4) % q.w, y = Math.floor(i / 4 / q.w), licht = glatt(0.07, 0.2, nah.d[i + 3]) * (0.86 + 0.28 * fbm(x / 7, y / 5, 2, 3)), r = klemme(licht) * (1 - a), s = klemme(fern.d[i + 3] * 1.9) * 0.72 * (1 - a) * (1 - klemme(licht));
    for (let c = 0; c < 3; c++) o.d[i + c] = q.d[i + c] + f[c] * r + [0.02, 0.035, 0.05][c] * s;
    o.d[i + 3] = a + r + s;
  }
  return o;
}

/** Zwei ruhige Lichtstriche auf dem Wasser unter dem Zeichen. */
function spiegel(z: Bild, fx: number, fy: number, breit: number, f: RGB): void {
  for (const [y0, w, k] of [[3.4, 1, 0.8], [7, 0.62, 0.5]]) for (let y = Math.floor(fy + (y0 - 1.6) * DICHTE); y < fy + (y0 + 1.6) * DICHTE; y++) for (let x = 0; x < z.w; x++) {
    if (y < 0 || y >= z.h) continue;
    const u = (x + 0.5 - fx) / (breit * w * DICHTE), v = (y + 0.5 - fy) / DICHTE - y0 - 0.5 * Math.sin(u * 7 + y0), a = k * klemme(1 - u * u) ** 0.8 * klemme(1.15 - Math.abs(v) / (0.95 * (1 - u * u * 0.7) + 0.05)), i = (y * z.w + x) * 4, r = klemme(a) * (1 - z.d[i + 3]);
    if (r <= 0) continue;
    for (let c = 0; c < 3; c++) z.d[i + c] += f[c] * r;
    z.d[i + 3] += r;
  }
}

/** Lässt die Pinselstriche an den Kanten entlanglaufen, damit kleine Zeichen glatt bleiben und nicht ausfransen. */
export function kaemme(b: Blatt): void {
  for (let i = 0; i < b.a.length; i++) if (Math.hypot(b.nx[i], b.ny[i]) > 0.12) b.dir[i] = Math.atan2(b.nx[i], -b.ny[i]);
}

/** Backt ein Zeichen; `f` = Farbe von Rand und Lichtstrich, `breit` = halbe Breite des Strichs. */
export function zeichen(b: Blatt, f: RGB = HELL, breit = 15): Ebenen {
  kaemme(b);
  belichte(b);
  const e = backe(b, DICHTE, [0, 0]), z = rand(e.farbe, f);
  spiegel(z, e.fx, e.fy, breit, f);
  return { farbe: z, fx: e.fx, fy: e.fy };
}
